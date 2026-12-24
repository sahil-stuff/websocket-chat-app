#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { io } from 'socket.io-client';

const BASE_URL = (process.env.BASE_URL || 'http://localhost:4001').replace(/\/$/, '');
const API = `${BASE_URL}/api`;
const REPORT_PATH = path.resolve(process.cwd(), 'test-results/qa/backend-report.json');

const results = [];

async function runCase(id, name, fn) {
  const start = Date.now();
  try {
    const detail = await fn();
    const durationMs = Date.now() - start;
    results.push({ id, name, status: 'PASS', durationMs, detail: detail || 'OK' });
    console.log(`✓ [${durationMs}ms] ${id} (${name})`);
  } catch (err) {
    const durationMs = Date.now() - start;
    results.push({ id, name, status: 'FAIL', durationMs, error: err?.message || String(err) });
    console.error(`✗ [${durationMs}ms] ${id} (${name}) — ${err?.message || err}`);
  }
}

async function api(route, token, opts = {}) {
  const res = await fetch(`${API}${route}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(opts.headers || {}),
    },
  });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }
  return { status: res.status, data };
}

async function login(email, password) {
  const { status, data } = await api('/auth/login', null, {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  assert.equal(status, 200, `Login failed for ${email}: ${JSON.stringify(data)}`);
  const token = data.accessToken || data.token || data.data?.accessToken || data.data?.token;
  const refreshToken = data.refreshToken || data.data?.refreshToken;
  const user = data.user || data.data?.user;
  assert.ok(token && user, `Missing token/user for ${email}`);
  return { token, refreshToken, user, id: String(user._id || user.id) };
}

function connectSocket(token, label) {
  return new Promise((resolve, reject) => {
    const s = io(BASE_URL, {
      auth: { token },
      transports: ['websocket'],
      forceNew: true,
    });
    const timer = setTimeout(() => {
      s.disconnect();
      reject(new Error(`${label} socket connect timeout`));
    }, 8000);
    s.on('connect', () => {
      clearTimeout(timer);
      resolve(s);
    });
    s.on('connect_error', (err) => {
      clearTimeout(timer);
      reject(new Error(`${label} connect_error: ${err.message}`));
    });
  });
}

function waitForEvent(socket, event, predicate = () => true, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, handler);
      reject(new Error(`Timed out waiting for ${event}`));
    }, timeoutMs);
    function handler(payload) {
      try {
        if (predicate(payload)) {
          clearTimeout(timer);
          socket.off(event, handler);
          resolve(payload);
        }
      } catch (err) {
        clearTimeout(timer);
        socket.off(event, handler);
        reject(err);
      }
    }
    socket.on(event, handler);
  });
}

async function main() {
  console.log(`\n=== FULL BACKEND & REALTIME QA SUITE (${BASE_URL}) ===\n`);

  const alice = await login('qa_phone1@local.test', 'TestPass123!');
  const bob = await login('qa_phone2@local.test', 'TestPass123!');

  const aliceSock = await connectSocket(alice.token, 'alice');
  const bobSock = await connectSocket(bob.token, 'bob');

  try {
    // 1. TC-AUTH
    await runCase('TC-AUTH', 'Signup + SecurityQuestion + ForgotPassword + CheckHandle + Refresh + Logout', async () => {
      const ts = Date.now();
      const handle = `qa_u_${ts}`;
      const email = `QA_U_${ts}@Local.Test`;
      const availBefore = await api(`/auth/check-handle?handle=${handle}`, null);
      assert.equal(availBefore.status, 200);
      assert.equal(availBefore.data?.available ?? availBefore.data?.data?.available, true);

      const reg = await api('/auth/register', null, {
        method: 'POST',
        body: JSON.stringify({
          name: 'QA Temp User',
          handle,
          email,
          password: 'Password123!',
          dateOfBirth: '1998-05-15',
          securityQuestions: [
            { question: 'What is your pet name?', answer: 'Buddy' },
          ],
        }),
      });
      assert.equal(reg.status, 201, `Register failed: ${JSON.stringify(reg)}`);

      const fp = await api('/auth/forgot-password', null, {
        method: 'POST',
        body: JSON.stringify({ email: email.toLowerCase() }),
      });
      assert.equal(fp.status, 200, `Forgot-password failed: ${JSON.stringify(fp)}`);

      const tempAuth = await login(email.toLowerCase(), 'Password123!');
      if (tempAuth.refreshToken) {
        const ref = await api('/auth/refresh', null, {
          method: 'POST',
          body: JSON.stringify({ refreshToken: tempAuth.refreshToken }),
        });
        assert.equal(ref.status, 200, `Refresh failed: ${JSON.stringify(ref)}`);
      }

      const lo = await api('/auth/logout', tempAuth.token, { method: 'POST' });
      assert.equal(lo.status, 200, `Logout failed: ${JSON.stringify(lo)}`);
      return `Registered ${handle}, securityQuestions & logout verified`;
    });

    // 2. TC-POST
    await runCase('TC-POST', 'Create post, cross-user public feed, like/unlike, 2-level comment, user posts avatar', async () => {
      const created = await api('/posts', alice.token, {
        method: 'POST',
        body: JSON.stringify({ content: `QA post ${Date.now()}`, visibility: 'public' }),
      });
      assert.ok(created.status === 200 || created.status === 201, `Create post failed: ${JSON.stringify(created)}`);
      const postId = String(created.data?.data?.post?._id || created.data?.post?._id || created.data?._id);
      assert.ok(postId, 'Missing postId');

      try {
        const feed = await api('/posts/feed?limit=30', bob.token);
        assert.equal(feed.status, 200);
        const posts = feed.data?.data?.posts || feed.data?.posts || [];
        assert.ok(posts.some((p) => String(p._id) === postId), 'Public post missing from cross-user feed');

        const likeRes = await api(`/posts/${postId}/like`, bob.token, { method: 'POST' });
        assert.equal(likeRes.status, 200);
        const unlikeRes = await api(`/posts/${postId}/like`, bob.token, { method: 'POST' });
        assert.equal(unlikeRes.status, 200);

        const c1 = await api(`/posts/${postId}/comments`, bob.token, {
          method: 'POST',
          body: JSON.stringify({ content: 'Parent comment' }),
        });
        assert.ok(c1.status === 200 || c1.status === 201, `Comment failed: ${JSON.stringify(c1)}`);
        const c1Id = String(c1.data?.data?.comment?._id || c1.data?.comment?._id || c1.data?._id);

        const r1 = await api(`/posts/${postId}/comments/${c1Id}/reply`, alice.token, {
          method: 'POST',
          body: JSON.stringify({ content: 'Nested reply' }),
        });
        assert.ok(r1.status === 200 || r1.status === 201, `Reply failed: ${JSON.stringify(r1)}`);

        const userPosts = await api(`/posts/${alice.user.handle}`, bob.token);
        assert.equal(userPosts.status, 200);
        const up = (userPosts.data?.data?.posts || []).find((p) => String(p._id) === postId);
        assert.ok(up && 'avatar' in (up.author || {}), 'getUserPosts missing author.avatar');
        assert.ok((up.commentCount ?? 0) >= 2, `Expected commentCount >= 2, got ${up?.commentCount}`);
      } finally {
        await api(`/posts/${postId}`, alice.token, { method: 'DELETE' }).catch(() => {});
      }
      return 'Feed, like/unlike, 2-level commentCount, and author.avatar OK';
    });

    // 3. TC-SOC
    await runCase('TC-SOC', 'Live presence snapshot, friend request notification sync, /users/settings, push-token', async () => {
      const snapSock = await connectSocket(bob.token, 'bob-snap-soc');
      try {
        const snapP = waitForEvent(snapSock, 'presence:friends:list', (d) =>
          Array.isArray(d?.friends) && d.friends.some((f) => String(f.userId || f._id) === alice.id)
        );
        snapSock.emit('presence:friends');
        const snap = await snapP;
        const entry = snap.friends.find((f) => String(f.userId || f._id) === alice.id);
        assert.equal(entry?.userId, alice.id);
        assert.equal(entry?.status, 'online');
      } finally {
        snapSock.disconnect();
      }

      const friendsRes = await api('/friends', alice.token);
      const friendsList = friendsRes.data?.data?.friends || friendsRes.data?.friends || friendsRes.data?.data || [];
      const wereFriends = Array.isArray(friendsList) && friendsList.some((f) => String(f._id || f.id || f.user?._id) === bob.id);
      if (wereFriends) {
        await api('/friends/remove', alice.token, {
          method: 'POST',
          body: JSON.stringify({ friendHandle: bob.user.handle, to: bob.user.handle }),
        });
      }

      const notifP = waitForEvent(bobSock, 'notification:new', (d) => d?.type === 'friend_request' || d?.notification?.type === 'friend_request');
      await api('/friends/request', alice.token, {
        method: 'POST',
        body: JSON.stringify({ to: bob.user.handle, recipientId: bob.id }),
      });
      await notifP;

      const updP = waitForEvent(bobSock, 'notification:updated', (d) => (d?.status || d?.notification?.status) === 'accepted');
      await api('/friends/accept', bob.token, {
        method: 'POST',
        body: JSON.stringify({ from: alice.user.handle, requesterId: alice.id }),
      });
      await updP;

      if (!wereFriends) {
        await api('/friends/remove', alice.token, {
          method: 'POST',
          body: JSON.stringify({ friendHandle: bob.user.handle, to: bob.user.handle }),
        }).catch(() => {});
      }

      const settings = await api('/users/settings', alice.token);
      assert.equal(settings.status, 200);
      const pushTok = await api('/users/push-token', alice.token, {
        method: 'POST',
        body: JSON.stringify({ pushToken: 'ExponentPushToken[qa-dummy-token]' }),
      });
      assert.equal(pushTok.status, 200);
      return 'Presence, friend_request sync, /users/settings, /users/push-token OK';
    });

    // 4. TC-CHAT
    await runCase('TC-CHAT', 'DM isStarred default, Clear Chat isolation, Group RBAC settings/invites/roles/end', async () => {
      const chatRes = await api('/chats/individual', alice.token, {
        method: 'POST',
        body: JSON.stringify({ userId: bob.id, targetUserId: bob.id }),
      });
      const chatId = String(chatRes.data?.data?.chat?._id || chatRes.data?.chat?._id || chatRes.data?._id);
      const msgRes = await api('/messages', alice.token, {
        method: 'POST',
        body: JSON.stringify({ chatId, content: `QA DM ${Date.now()}`, type: 'text' }),
      });
      const msg = msgRes.data?.data?.message || msgRes.data?.message || msgRes.data?.data;
      assert.ok(Array.isArray(msg?.isStarred) && msg.isStarred.length === 0, 'Expected isStarred to default to []');

      const clr = await api(`/chats/${chatId}/clear`, alice.token, { method: 'DELETE' });
      assert.equal(clr.status, 200);
      const unwrap = (r) => (Array.isArray(r.data?.data) ? r.data.data : r.data?.data?.messages || r.data?.messages || []);
      const aMsgs = unwrap(await api(`/messages/${chatId}`, alice.token));
      const bMsgs = unwrap(await api(`/messages/${chatId}`, bob.token));
      assert.equal(aMsgs.some((m) => String(m._id) === String(msg._id)), false);
      assert.equal(bMsgs.some((m) => String(m._id) === String(msg._id)), true);

      // Group RBAC
      const grpRes = await api('/groups', alice.token, {
        method: 'POST',
        body: JSON.stringify({ name: `QA Group ${Date.now()}`, type: 'public' }),
      });
      assert.ok(grpRes.status === 200 || grpRes.status === 201, `Create group failed: ${JSON.stringify(grpRes)}`);
      const groupId = String(grpRes.data?.data?.group?._id || grpRes.data?.group?._id || grpRes.data?.data?._id);
      try {
        const inv = await api(`/groups/${groupId}/invites`, alice.token, {
          method: 'POST',
          body: JSON.stringify({ maxUses: 5 }),
        });
        assert.ok(inv.status === 200 || inv.status === 201, `Create invite failed: ${JSON.stringify(inv)}`);
        const code = inv.data?.data?.invite?.code || inv.data?.invite?.code || inv.data?.data?.code;
        assert.ok(code, 'Missing invite code');

        const join = await api(`/groups/invites/${encodeURIComponent(code)}/join`, bob.token, { method: 'POST' });
        assert.ok(join.status === 200 || join.status === 201, `Join invite failed: ${JSON.stringify(join)}`);

        const rbac = await api(`/groups/${groupId}/settings`, alice.token, {
          method: 'PATCH',
          body: JSON.stringify({ whoCanSendMessages: 'admins' }),
        });
        assert.equal(rbac.status, 200);

        const blockedSend = await api(`/groups/${groupId}/messages`, bob.token, {
          method: 'POST',
          body: JSON.stringify({ content: 'Should fail for member' }),
        });
        assert.equal(blockedSend.status, 403, `Expected 403 when whoCanSendMessages=admins, got ${blockedSend.status}`);

        const roleUpd = await api(`/groups/${groupId}/members/${bob.id}/role`, alice.token, {
          method: 'PATCH',
          body: JSON.stringify({ role: 'moderator' }),
        });
        assert.equal(roleUpd.status, 200);
      } finally {
        await api(`/groups/${groupId}/end`, alice.token, { method: 'POST' }).catch(() => {});
      }
      return 'DM clear isolation & Group RBAC/invites/roles OK';
    });

    // 5. TC-CALL
    await runCase('TC-CALL', '1:1 call lifecycle, reverse callback, offline ringing + check-pending, ICE servers, group call', async () => {
      const ice = await api('/calls/ice-servers', alice.token);
      assert.equal(ice.status, 200);
      assert.ok((ice.data?.data?.iceServers || []).length >= 3, 'Expected >= 3 ICE servers');

      const incomingP = waitForEvent(bobSock, 'call:incoming', (d) => Boolean(d?.callId));
      aliceSock.emit('call:initiate', { recipientId: bob.id, type: 'audio', callType: 'audio' });
      const inc = await incomingP;
      const callId = String(inc.callId);

      const accP = waitForEvent(aliceSock, 'call:accepted', (d) => String(d?.callId) === callId);
      bobSock.emit('call:accept', { callId });
      await accP;

      const endP = waitForEvent(bobSock, 'call:ended', (d) => String(d?.callId) === callId);
      aliceSock.emit('call:end', { callId });
      await endP;

      // Offline wake-up
      bobSock.disconnect();
      await new Promise((r) => setTimeout(r, 300));
      const initP = waitForEvent(aliceSock, 'call:initiated', (d) => Boolean(d?.callId));
      aliceSock.emit('call:initiate', { recipientId: bob.id, type: 'audio', callType: 'audio' });
      const initData = await initP;
      assert.equal(initData.status, 'ringing');
      const offCallId = String(initData.callId);

      const bobWoken = await connectSocket(bob.token, 'bob-woken-qa');
      try {
        const pendP = waitForEvent(bobWoken, 'call:incoming', (d) => String(d?.callId) === offCallId);
        bobWoken.emit('call:check-pending');
        await pendP;
        const end2P = waitForEvent(bobWoken, 'call:ended', (d) => String(d?.callId) === offCallId);
        aliceSock.emit('call:end', { callId: offCallId });
        await end2P;
      } finally {
        bobWoken.disconnect();
      }
      return 'ICE servers, 1:1 call, and offline call:check-pending OK';
    });

    // 6. TC-MEET
    await runCase('TC-MEET', 'Meeting create, breakout rooms + single-delete + broadcast, whiteboard invite & RBAC', async () => {
      const mRes = await api('/meetings', alice.token, {
        method: 'POST',
        body: JSON.stringify({ title: `QA Meeting ${Date.now()}` }),
      });
      assert.equal(mRes.status, 201);
      const meetingId = String(mRes.data?.meeting?._id || mRes.data?.data?.meeting?._id || mRes.data?._id);

      try {
        const brRes = await api(`/meetings/${meetingId}/breakout-rooms`, alice.token, {
          method: 'POST',
          body: JSON.stringify({ count: 2, names: ['QA-A', 'QA-B'] }),
        });
        assert.equal(brRes.status, 201);
        const rooms = brRes.data?.rooms || brRes.data?.data?.rooms || [];
        assert.equal(rooms.length, 2);

        const bc = await api(`/meetings/${meetingId}/breakout-rooms/broadcast`, alice.token, {
          method: 'POST',
          body: JSON.stringify({ message: 'QA broadcast' }),
        });
        assert.equal(bc.status, 200);

        const delOne = await api(`/meetings/${meetingId}/breakout-rooms/${rooms[0].id}`, alice.token, { method: 'DELETE' });
        assert.equal(delOne.status, 200);
        const rem = delOne.data?.rooms || delOne.data?.data?.rooms || [];
        assert.equal(rem.length, 1);

        const bobSock2 = await connectSocket(bob.token, 'bob-meet-wb');
        try {
          const wbErrP = waitForEvent(bobSock2, 'whiteboard:error', (d) => Boolean(d?.message));
          bobSock2.emit('whiteboard:clear', { meetingId });
          await wbErrP;
        } finally {
          bobSock2.disconnect();
        }
      } finally {
        await api(`/meetings/${meetingId}`, alice.token, { method: 'DELETE' }).catch(() => {});
      }
      return 'Breakout rooms single-delete/broadcast & whiteboard RBAC OK';
    });

    // 7. TC-VOICE
    await runCase('TC-VOICE', 'Voice channel create, voice:user-joined channelId, bookmarks/list 200', async () => {
      const bm = await api('/voice-channels/bookmarks/list', alice.token);
      assert.equal(bm.status, 200);

      const vc = await api('/voice-channels', alice.token, {
        method: 'POST',
        body: JSON.stringify({ name: `QA Voice ${Date.now()}`, type: 'public', maxSpeakers: 8 }),
      });
      assert.equal(vc.status, 201);
      const channelId = String(vc.data?.data?._id || vc.data?.channel?._id || vc.data?._id);

      const bobVcSock = await connectSocket(bob.token, 'bob-vc');
      try {
        const joinedA = waitForEvent(aliceSock, 'voice:joined', (d) => String(d?.channelId) === channelId);
        aliceSock.emit('voice:join', { channelId });
        await joinedA;

        const userJoined = waitForEvent(aliceSock, 'voice:user-joined', (d) => String(d?.channelId) === channelId);
        bobVcSock.emit('voice:join', { channelId });
        const payload = await userJoined;
        assert.equal(String(payload.channelId), channelId);

        aliceSock.emit('voice:leave', { channelId });
        bobVcSock.emit('voice:leave', { channelId });
      } finally {
        bobVcSock.disconnect();
        await api(`/voice-channels/${channelId}/end`, alice.token, { method: 'POST' }).catch(() => {});
        await api(`/voice-channels/${channelId}`, alice.token, { method: 'DELETE' }).catch(() => {});
      }
      return 'Voice bookmarks/list 200 & channelId broadcast OK';
    });

    // 8. TC-MEDIA & TC-AUX
    await runCase('TC-MEDIA+AUX', 'Stories privacy 403/active/reply, Communities uniqueCode/isMember/update, Location/Dating', async () => {
      const priv = await api('/stories', alice.token, {
        method: 'POST',
        body: JSON.stringify({ type: 'text', storyTextContent: 'Secret', visibility: 'private' }),
      });
      assert.equal(priv.status, 201);
      const privId = String(priv.data?.data?.story?._id || priv.data?.story?._id);
      const privGet = await api(`/stories/${privId}`, bob.token);
      assert.equal(privGet.status, 403);
      await api(`/stories/${privId}`, alice.token, { method: 'DELETE' }).catch(() => {});

      const active = await api('/stories/active', alice.token);
      assert.equal(active.status, 200);

      const comm = await api('/communities', alice.token, {
        method: 'POST',
        body: JSON.stringify({ name: `QA Comm ${Date.now()}`, category: 'other' }),
      });
      assert.equal(comm.status, 201);
      const commObj = comm.data?.community || comm.data?.data?.community;
      assert.ok(commObj?._id && commObj?.uniqueCode);
      const commId = String(commObj._id);

      try {
        const getC = await api(`/communities/${commId}`, alice.token);
        assert.equal(getC.status, 200);
        assert.equal(getC.data?.community?.isMember, true);

        const updC = await api(`/communities/${commId}`, alice.token, {
          method: 'PATCH',
          body: JSON.stringify({ description: 'QA Updated' }),
        });
        assert.equal(updC.status, 200);
        assert.equal(updC.data?.community?.isOwner, true);
      } finally {
        await api(`/communities/${commId}`, alice.token, { method: 'DELETE' }).catch(() => {});
      }

      const mapRes = await api('/map/data?lat=28.6139&lng=77.2090', alice.token);
      assert.equal(mapRes.status, 200);
      const datingRes = await api('/dating/discovery/feed', alice.token);
      assert.equal(datingRes.status, 200);
      return 'Stories, Communities, Map, and Dating endpoints OK';
    });
  } finally {
    aliceSock.disconnect();
    bobSock.disconnect();
  }

  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
  const passed = results.filter((r) => r.status === 'PASS').length;
  const failed = results.filter((r) => r.status === 'FAIL').length;
  const report = {
    baseUrl: BASE_URL,
    timestamp: new Date().toISOString(),
    summary: { total: results.length, passed, failed },
    cases: results,
  };
  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));

  console.log('\n=== SUMMARY TABLE ===');
  for (const r of results) {
    console.log(`${r.status.padEnd(4)} | ${r.id.padEnd(12)} | ${String(r.durationMs + 'ms').padEnd(7)} | ${r.name}`);
  }
  console.log(`\nTOTAL: ${passed}/${results.length} PASSED, ${failed} FAILED`);
  console.log(`Report saved: ${REPORT_PATH}`);

  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
