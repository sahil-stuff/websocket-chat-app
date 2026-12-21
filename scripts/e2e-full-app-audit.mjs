#!/usr/bin/env node
/**
 * Full-Application End-to-End Verification Suite (Phase 5)
 * Tests every core subsystem from Registration/Login through Posts, Chats,
 * Location Core, Privacy, History, Geofences, Events, Businesses, and Dating.
 *
 * Usage:
 *   BASE_URL=http://localhost:4001 node scripts/e2e-full-app-audit.mjs
 *   BASE_URL=https://<your-ngrok-domain> node scripts/e2e-full-app-audit.mjs
 */

const BASE_URL = (process.env.BASE_URL || 'http://localhost:4001').replace(/\/+$/, '');
const QA1_EMAIL = process.env.QA1_EMAIL || 'qa_phone1@local.test';
const QA1_PASS = process.env.QA1_PASS || 'TestPass123!';
const QA2_EMAIL = process.env.QA2_EMAIL || 'qa_phone2@local.test';
const QA2_PASS = process.env.QA2_PASS || 'TestPass123!';

const results = [];

async function api(method, path, { token, body } = {}) {
  const headers = {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }
  return { status: res.status, ok: res.ok, json };
}

async function step(name, fn) {
  const start = Date.now();
  try {
    const detail = await fn();
    const ms = Date.now() - start;
    results.push({ name, pass: true, ms, detail: detail || 'OK' });
    console.log(`✓ [${ms}ms] ${name}${detail ? ` — ${detail}` : ''}`);
  } catch (err) {
    const ms = Date.now() - start;
    results.push({ name, pass: false, ms, detail: err.message });
    console.error(`✗ [${ms}ms] ${name} — ${err.message}`);
  }
}

function assertOk(res, label) {
  if (!res.ok) {
    throw new Error(`${label} returned HTTP ${res.status}: ${JSON.stringify(res.json).slice(0, 220)}`);
  }
}

async function main() {
  console.log(`\n=== FULL APPLICATION E2E AUDIT ===\nTarget: ${BASE_URL}\n`);

  let token1 = null;
  let token2 = null;
  let createdPostId = null;
  let createdGeofenceId = null;
  let sampleBusinessId = null;
  let sampleEventId = null;

  // 1. Health
  await step('1. Backend Health Check (/health)', async () => {
    const r = await api('GET', '/health');
    assertOk(r, 'GET /health');
    return `HTTP ${r.status}`;
  });

  // 2. Throwaway Registration Flow
  await step('2. User Registration Flow (POST /api/auth/register)', async () => {
    const uniq = Date.now();
    const r = await api('POST', '/api/auth/register', {
      body: {
        name: `E2E Smoke ${uniq}`,
        username: `e2e_${uniq}`,
        handle: `e2e_${uniq}`,
        email: `e2e_${uniq}@local.test`,
        password: 'TestPass123!',
        dateOfBirth: '1998-05-15',
        gender: 'other',
      },
    });
    if (r.status !== 200 && r.status !== 201) {
      throw new Error(`Register returned HTTP ${r.status}: ${JSON.stringify(r.json).slice(0, 200)}`);
    }
    return `Created e2e_${uniq}@local.test (HTTP ${r.status})`;
  });

  // 3. QA Login (Phone 1 & Phone 2)
  await step('3. QA Login Phone 1 & Phone 2 (POST /api/auth/login)', async () => {
    const r1 = await api('POST', '/api/auth/login', { body: { email: QA1_EMAIL, password: QA1_PASS } });
    assertOk(r1, 'Login QA1');
    token1 = r1.json?.token || r1.json?.accessToken || r1.json?.data?.token || r1.json?.data?.accessToken;
    if (!token1) throw new Error('Missing JWT token in QA1 login response');

    const r2 = await api('POST', '/api/auth/login', { body: { email: QA2_EMAIL, password: QA2_PASS } });
    assertOk(r2, 'Login QA2');
    token2 = r2.json?.token || r2.json?.accessToken || r2.json?.data?.token || r2.json?.data?.accessToken;
    if (!token2) throw new Error('Missing JWT token in QA2 login response');

    return 'Both QA accounts authenticated';
  });

  // 4. Auth Profile (/api/auth/me)
  await step('4. Current User Profile (GET /api/auth/me)', async () => {
    const r = await api('GET', '/api/auth/me', { token: token1 });
    assertOk(r, 'GET /api/auth/me');
    const user = r.json?.user || r.json?.data?.user || r.json?.data || r.json;
    return `Logged in as ${user?.email || user?.name || 'QA1'}`;
  });

  // 5. Home Feed & Posts Lifecycle
  await step('5. Home Posts Lifecycle (GET / POST / DELETE /api/posts)', async () => {
    const listRes = await api('GET', '/api/posts', { token: token1 });
    assertOk(listRes, 'GET /api/posts');

    const createRes = await api('POST', '/api/posts', {
      token: token1,
      body: { content: `E2E verification post ${Date.now()}`, visibility: 'public' },
    });
    assertOk(createRes, 'POST /api/posts');
    createdPostId = createRes.json?.data?._id || createRes.json?.post?._id || createRes.json?._id;
    if (createdPostId) {
      await api('DELETE', `/api/posts/${createdPostId}`, { token: token1 });
    }
    return `Feed OK, created & cleaned up post ${createdPostId || ''}`.trim();
  });

  // 6. Chats List
  await step('6. Chats Subsystem (GET /api/chats)', async () => {
    const r = await api('GET', '/api/chats', { token: token1 });
    assertOk(r, 'GET /api/chats');
    const arr = Array.isArray(r.json) ? r.json : r.json?.data || r.json?.chats || [];
    return `${Array.isArray(arr) ? arr.length : 0} chats loaded`;
  });

  // 7. Location Privacy + Fuzzy Roundtrip
  await step('7. Location Settings & Privacy Roundtrip (GET/PUT /api/location/privacy)', async () => {
    const putRes = await api('PUT', '/api/location/privacy', {
      token: token1,
      body: { ghostMode: false, fuzzyLocation: true, fuzzyRadius: 750, trackHistory: true, visibility: 'everyone' },
    });
    assertOk(putRes, 'PUT /api/location/privacy');

    const getRes = await api('GET', '/api/location/settings', { token: token1 });
    assertOk(getRes, 'GET /api/location/settings');
    const settings = getRes.json?.settings || getRes.json?.data || getRes.json;
    if (settings.fuzzyLocation !== true || Number(settings.fuzzyRadius) !== 750) {
      throw new Error(`Fuzzy privacy did not persist: ${JSON.stringify(settings)}`);
    }
    return 'fuzzyLocation=true, fuzzyRadius=750 persisted';
  });

  // 8. Location Update, History & Map Data
  await step('8. Location Update, History & Alive Map Data', async () => {
    const upd = await api('POST', '/api/location/update', {
      token: token1,
      body: { latitude: 28.6139, longitude: 77.209, accuracy: 15 },
    });
    assertOk(upd, 'POST /api/location/update');

    const hist = await api('GET', '/api/location/history', { token: token1 });
    assertOk(hist, 'GET /api/location/history');
    const histList = hist.json?.history || hist.json?.data || [];
    if (!Array.isArray(histList) || histList.length < 1) {
      throw new Error('Location history returned empty after update');
    }

    const mapRes = await api('GET', '/api/map/data?lat=28.6139&lng=77.209&radius=50', { token: token1 });
    assertOk(mapRes, 'GET /api/map/data');
    return `History count=${histList.length}, /api/map/data HTTP 200`;
  });

  // 9. Geofences CRUD Roundtrip
  await step('9. Geofences Lifecycle (POST / GET / DELETE /api/geofences)', async () => {
    const createRes = await api('POST', '/api/geofences', {
      token: token1,
      body: {
        name: `E2E Zone ${Date.now()}`,
        latitude: 28.6139,
        longitude: 77.209,
        radius: 300,
        notifyOnEnter: true,
        notifyOnExit: true,
      },
    });
    assertOk(createRes, 'POST /api/geofences');
    createdGeofenceId = createRes.json?.data?._id || createRes.json?.geofence?._id || createRes.json?._id;

    const listRes = await api('GET', '/api/geofences', { token: token1 });
    assertOk(listRes, 'GET /api/geofences');

    if (createdGeofenceId) {
      const delRes = await api('DELETE', `/api/geofences/${createdGeofenceId}`, { token: token1 });
      assertOk(delRes, 'DELETE /api/geofences/:id');
    }
    return `Created, listed & deleted geofence ${createdGeofenceId || ''}`.trim();
  });

  // 10. Events Nearby & RSVP
  await step('10. Events Nearby (50000m) & RSVP', async () => {
    const r = await api('GET', '/api/events/nearby?lat=28.6139&lng=77.209&radius=50000', { token: token1 });
    assertOk(r, 'GET /api/events/nearby');
    const list = Array.isArray(r.json) ? r.json : Array.isArray(r.json?.data) ? r.json.data : Array.isArray(r.json?.data?.events) ? r.json.data.events : Array.isArray(r.json?.events) ? r.json.events : [];
    sampleEventId = list[0]?._id || list[0]?.id || null;
    if (sampleEventId) {
      const rsvp = await api('POST', `/api/events/${sampleEventId}/rsvp`, { token: token1, body: { anonymous: false } });
      assertOk(rsvp, 'POST /api/events/:id/rsvp');
    }
    return `${list.length} events found${sampleEventId ? ', RSVP verified' : ''}`;
  });

  // 11. Businesses, Promotions & Favorite Toggle
  await step('11. Businesses Nearby, Promotions & Favorite Toggle', async () => {
    const r = await api('GET', '/api/businesses/nearby?lat=28.6139&lng=77.209&radius=50000', { token: token1 });
    assertOk(r, 'GET /api/businesses/nearby');
    const list = Array.isArray(r.json) ? r.json : r.json?.data || r.json?.businesses || [];
    sampleBusinessId = list[0]?._id || list[0]?.id || null;
    if (sampleBusinessId) {
      const promo = await api('GET', `/api/businesses/${sampleBusinessId}/promotions`, { token: token1 });
      assertOk(promo, 'GET /api/businesses/:id/promotions');
      const fav1 = await api('POST', `/api/businesses/${sampleBusinessId}/favorite`, { token: token1 });
      assertOk(fav1, 'POST /api/businesses/:id/favorite (toggle 1)');
      const fav2 = await api('POST', `/api/businesses/${sampleBusinessId}/favorite`, { token: token1 });
      assertOk(fav2, 'POST /api/businesses/:id/favorite (toggle 2)');
    }
    return `${list.length} businesses found${sampleBusinessId ? ', promotions + favorite toggle OK' : ''}`;
  });

  // 12. Dating Profile, Privacy, Location, Filtered Discovery & Matches
  await step('12. Dating Subsystem (Profile, Privacy, Location, Filtered Feed, Matches)', async () => {
    const prof = await api('GET', '/api/dating/profile', { token: token1 });
    assertOk(prof, 'GET /api/dating/profile');

    const priv = await api('PUT', '/api/dating/profile/privacy', {
      token: token1,
      body: { incognitoMode: false },
    });
    assertOk(priv, 'PUT /api/dating/profile/privacy');

    const loc = await api('POST', '/api/dating/location/update', {
      token: token1,
      body: { latitude: 28.6139, longitude: 77.209 },
    });
    assertOk(loc, 'POST /api/dating/location/update');

    const feed = await api('GET', '/api/dating/discovery/feed?maxDistance=50&ageMin=18&ageMax=60', { token: token1 });
    assertOk(feed, 'GET /api/dating/discovery/feed');

    const matches = await api('GET', '/api/dating/matches', { token: token1 });
    assertOk(matches, 'GET /api/dating/matches');
    return 'Profile, privacy, location, filtered feed & matches all HTTP 200';
  });

  // Summary
  const passed = results.filter((r) => r.pass).length;
  const total = results.length;
  console.log(`\n=== SUMMARY: ${passed}/${total} PASSED ===`);
  if (passed < total) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal E2E runner error:', err);
  process.exit(1);
});
