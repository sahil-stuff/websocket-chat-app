#!/usr/bin/env node
import assert from 'node:assert/strict';
import { io } from 'socket.io-client';

const BASE_URL = (process.env.BASE_URL || 'http://localhost:4001').replace(/\/$/, '');
const API = `${BASE_URL}/api`;

async function api(path, token, opts = {}) {
  const res = await fetch(`${API}${path}`, {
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
  const user = data.user || data.data?.user;
  assert.ok(token && user, `Missing token/user for ${email}`);
  return { token, user, id: String(user._id || user.id) };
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
  console.log(`=== 2-CLIENT REALTIME E2E TEST (${BASE_URL}) ===`);

  const alice = await login('qa_phone1@local.test', 'TestPass123!');
  const bob = await login('qa_phone2@local.test', 'TestPass123!');

  const aliceSock = await connectSocket(alice.token, 'alice');
  const bobSock = await connectSocket(bob.token, 'bob');

  try {
    // 1. 1:1 Call lifecycle (initiate -> accept -> initiator end -> reverse callback)
    {
      const incomingP = waitForEvent(bobSock, 'call:incoming', (d) => String(d?.callerId || d?.caller?._id || '') === alice.id || Boolean(d?.callId));
      aliceSock.emit('call:initiate', { recipientId: bob.id, type: 'audio', callType: 'audio' });
      const incoming = await incomingP;
      const callId = String(incoming.callId || incoming._id || '');
      assert.ok(callId, `Expected callId in call:incoming: ${JSON.stringify(incoming)}`);

      const acceptedP = waitForEvent(aliceSock, 'call:accepted', (d) => String(d?.callId || '') === callId);
      bobSock.emit('call:accept', { callId });
      await acceptedP;

      const endedP = waitForEvent(bobSock, 'call:ended', (d) => String(d?.callId || '') === callId);
      aliceSock.emit('call:end', { callId });
      await endedP;

      // Reverse callback immediately after hangup (must NOT hit false busy/glare)
      const reverseIncomingP = waitForEvent(aliceSock, 'call:incoming', (d) => Boolean(d?.callId));
      bobSock.emit('call:initiate', { recipientId: alice.id, type: 'audio', callType: 'audio' });
      const reverseIncoming = await reverseIncomingP;
      const reverseCallId = String(reverseIncoming.callId || reverseIncoming._id || '');
      assert.ok(reverseCallId, 'Expected reverse callId');

      const reverseEndP = waitForEvent(bobSock, 'call:ended', (d) => String(d?.callId || '') === reverseCallId);
      aliceSock.emit('call:end', { callId: reverseCallId });
      await reverseEndP;
      console.log('✓ 1. 1:1 Call lifecycle (initiate, accept, end, reverse callback) passed');
    }

    // 2. Clear Chat isolation
    {
      const chatRes = await api('/chats/individual', alice.token, {
        method: 'POST',
        body: JSON.stringify({ userId: bob.id, targetUserId: bob.id }),
      });
      assert.ok(chatRes.status === 200 || chatRes.status === 201, `Chat create failed: ${JSON.stringify(chatRes)}`);
      const chatId = String(chatRes.data?.data?.chat?._id || chatRes.data?.chat?._id || chatRes.data?._id || chatRes.data?.data?._id);
      assert.ok(chatId, 'Missing chatId');

      const uniqueText = `wave6_clear_${Date.now()}`;
      const msgRes = await api('/messages', alice.token, {
        method: 'POST',
        body: JSON.stringify({ chatId, content: uniqueText, type: 'text' }),
      });
      assert.ok(msgRes.status === 200 || msgRes.status === 201, `Send message failed: ${JSON.stringify(msgRes)}`);
      const msgId = String(msgRes.data?.data?.message?._id || msgRes.data?.message?._id || msgRes.data?._id || msgRes.data?.data?._id);

      const clrRes = await api(`/chats/${chatId}/clear`, alice.token, { method: 'DELETE' });
      assert.equal(clrRes.status, 200, `Clear chat failed: ${JSON.stringify(clrRes)}`);

      const unwrapMsgs = (r) => (Array.isArray(r.data?.data) ? r.data.data : r.data?.data?.messages || r.data?.messages || []);
      const aliceMsgs = unwrapMsgs(await api(`/messages/${chatId}`, alice.token));
      const bobMsgs = unwrapMsgs(await api(`/messages/${chatId}`, bob.token));

      assert.equal(aliceMsgs.some((m) => String(m._id) === msgId), false, 'Cleared message still visible to alice');
      assert.equal(bobMsgs.some((m) => String(m._id) === msgId), true, 'Cleared message missing for bob');
      console.log('✓ 2. Clear Chat isolation passed');
    }

    // 3. Friend request notification persistence
    {
      const friendsRes = await api('/friends', alice.token);
      const friendsList = friendsRes.data?.data?.friends || friendsRes.data?.friends || friendsRes.data?.data || [];
      const wereFriends = Array.isArray(friendsList) && friendsList.some((f) => String(f._id || f.id || f.user?._id || f.user?.id) === bob.id);

      if (wereFriends) {
        await api('/friends/remove', alice.token, {
          method: 'POST',
          body: JSON.stringify({ friendHandle: bob.user.handle, to: bob.user.handle }),
        });
      }

      const notifP = waitForEvent(bobSock, 'notification:new', (d) => d?.type === 'friend_request' || d?.notification?.type === 'friend_request');
      const reqRes = await api('/friends/request', alice.token, {
        method: 'POST',
        body: JSON.stringify({ to: bob.user.handle, recipientId: bob.id }),
      });
      assert.ok(reqRes.status === 200 || reqRes.status === 201, `Friend request failed: ${JSON.stringify(reqRes)}`);
      await notifP;

      const updP = waitForEvent(bobSock, 'notification:updated', (d) => (d?.status || d?.notification?.status) === 'accepted');
      const accRes = await api('/friends/accept', bob.token, {
        method: 'POST',
        body: JSON.stringify({ from: alice.user.handle, requesterId: alice.id }),
      });
      assert.ok(accRes.status === 200 || accRes.status === 201, `Friend accept failed: ${JSON.stringify(accRes)}`);
      await updP;

      const notifsRes = await api('/notifications', bob.token);
      const notifs = notifsRes.data?.data?.notifications || notifsRes.data?.notifications || [];
      const frNotif = notifs.find((n) => n.type === 'friend_request' && (n.status === 'accepted' || n.actionData?.status === 'accepted'));
      assert.ok(frNotif, 'Expected persisted accepted status on friend_request notification');

      if (!wereFriends) {
        await api('/friends/remove', alice.token, {
          method: 'POST',
          body: JSON.stringify({ friendHandle: bob.user.handle, to: bob.user.handle }),
        }).catch(() => {});
      }
      console.log('✓ 3. Friend request notification persistence passed');
    }

    // 4. Voice room channelId on voice:user-joined
    {
      const vcRes = await api('/voice-channels', alice.token, {
        method: 'POST',
        body: JSON.stringify({ name: `Wave6 Voice ${Date.now()}`, type: 'public', maxSpeakers: 8 }),
      });
      assert.equal(vcRes.status, 201, `Create voice channel failed: ${JSON.stringify(vcRes)}`);
      const channelId = String(vcRes.data?.data?._id || vcRes.data?.channel?._id || vcRes.data?._id);
      assert.ok(channelId, 'Missing channelId');

      try {
        const aliceJoinedP = waitForEvent(aliceSock, 'voice:joined', (d) => String(d?.channelId || '') === channelId);
        aliceSock.emit('voice:join', { channelId });
        await aliceJoinedP;

        const userJoinedP = waitForEvent(aliceSock, 'voice:user-joined', (d) => String(d?.channelId || '') === channelId);
        bobSock.emit('voice:join', { channelId });
        const joinedPayload = await userJoinedP;
        assert.equal(String(joinedPayload.channelId), channelId, 'voice:user-joined missing channelId');

        aliceSock.emit('voice:leave', { channelId });
        bobSock.emit('voice:leave', { channelId });
      } finally {
        await api(`/voice-channels/${channelId}/end`, alice.token, { method: 'POST' }).catch(() => {});
        await api(`/voice-channels/${channelId}`, alice.token, { method: 'DELETE' }).catch(() => {});
      }
      console.log('✓ 4. Voice room channelId on voice:user-joined passed');
    }

    // 5. Whiteboard RBAC + single-room breakout delete
    {
      const mRes = await api('/meetings', alice.token, {
        method: 'POST',
        body: JSON.stringify({ title: `Wave6 Meeting ${Date.now()}` }),
      });
      assert.equal(mRes.status, 201, `Create meeting failed: ${JSON.stringify(mRes)}`);
      const meetingId = String(mRes.data?.meeting?._id || mRes.data?.data?.meeting?._id || mRes.data?._id);
      assert.ok(meetingId, 'Missing meetingId');

      try {
        const brRes = await api(`/meetings/${meetingId}/breakout-rooms`, alice.token, {
          method: 'POST',
          body: JSON.stringify({ count: 2, names: ['Room A', 'Room B'] }),
        });
        assert.equal(brRes.status, 201, `Create breakout failed: ${JSON.stringify(brRes)}`);
        const rooms = brRes.data?.rooms || brRes.data?.data?.rooms || [];
        assert.equal(rooms.length, 2, 'Expected 2 breakout rooms');

        const delOneRes = await api(`/meetings/${meetingId}/breakout-rooms/${rooms[0].id}`, alice.token, { method: 'DELETE' });
        assert.equal(delOneRes.status, 200, `Single breakout delete failed: ${JSON.stringify(delOneRes)}`);
        const remaining = delOneRes.data?.rooms || delOneRes.data?.data?.rooms || [];
        assert.equal(remaining.length, 1, `Expected 1 remaining room, got ${remaining.length}`);
        assert.equal(String(remaining[0].id), String(rooms[1].id), 'Wrong room remained');

        const wbErrP = waitForEvent(bobSock, 'whiteboard:error', (d) => Boolean(d?.message));
        bobSock.emit('whiteboard:clear', { meetingId });
        await wbErrP;
      } finally {
        await api(`/meetings/${meetingId}`, alice.token, { method: 'DELETE' }).catch(() => {});
      }
      console.log('✓ 5. Whiteboard RBAC + single-room breakout delete passed');
    }

    // 6. Presence snapshot: Alice already connected, Bob connects fresh -> Bob sees Alice in presence:friends:list
    {
      const bobSnapSock = await connectSocket(bob.token, 'bob-presence-snap');
      try {
        const snapP = waitForEvent(bobSnapSock, 'presence:friends:list', (d) =>
          Array.isArray(d?.friends) && d.friends.some((f) => String(f.userId || f._id || f.id) === alice.id)
        );
        bobSnapSock.emit('presence:friends');
        const snap = await snapP;
        const aliceEntry = snap.friends.find((f) => String(f.userId || f._id || f.id) === alice.id);
        assert.ok(aliceEntry, 'Alice missing from presence snapshot');
        assert.equal(aliceEntry.userId, alice.id, `Expected userId=${alice.id}, got ${aliceEntry.userId}`);
        assert.equal(aliceEntry.status, 'online', `Expected status=online, got ${aliceEntry.status}`);
      } finally {
        bobSnapSock.disconnect();
      }
      console.log('✓ 6. Presence snapshot (Bob sees Alice online) passed');
    }

    // 7. Offline call wake-up: Bob disconnects -> Alice initiates -> stays ringing -> Bob reconnects & receives call:incoming -> accepts
    {
      bobSock.disconnect();
      await new Promise((r) => setTimeout(r, 400));

      const initiatedP = waitForEvent(aliceSock, 'call:initiated', (d) => Boolean(d?.callId));
      aliceSock.emit('call:initiate', { recipientId: bob.id, type: 'audio', callType: 'audio' });
      const initiated = await initiatedP;
      assert.equal(initiated.status, 'ringing', `Expected ringing for offline receiver, got ${initiated.status}`);
      const offlineCallId = String(initiated.callId);

      const bobReconnSock = await connectSocket(bob.token, 'bob-woken');
      try {
        const pendingIncomingP = waitForEvent(bobReconnSock, 'call:incoming', (d) => String(d?.callId || '') === offlineCallId);
        bobReconnSock.emit('call:check-pending');
        await pendingIncomingP;

        const acceptedP = waitForEvent(aliceSock, 'call:accepted', (d) => String(d?.callId || '') === offlineCallId);
        bobReconnSock.emit('call:accept', { callId: offlineCallId });
        await acceptedP;

        const endedP = waitForEvent(bobReconnSock, 'call:ended', (d) => String(d?.callId || '') === offlineCallId);
        aliceSock.emit('call:end', { callId: offlineCallId });
        await endedP;
      } finally {
        bobReconnSock.disconnect();
      }
      console.log('✓ 7. Offline call wake-up (ringing -> reconnect -> call:incoming -> accept) passed');
    }

    console.log('ALL REALTIME ASSERTIONS PASSED');
  } finally {
    aliceSock.disconnect();
    bobSock.disconnect();
  }
}

main().catch((err) => {
  console.error('REALTIME TEST FAILED:', err);
  process.exit(1);
});

