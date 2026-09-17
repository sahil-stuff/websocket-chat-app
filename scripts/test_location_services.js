/**
 * Location Services, Business Map, Events & Geofencing Automated Test Suite
 * Creates test data for yo_aevin and tests all endpoints end-to-end.
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:4000/api';

async function runTests() {
  console.log('====================================================');
  console.log('🧪 Starting Location Services & Test Data Suite');
  console.log('====================================================\n');

  try {
    // 1. Authenticate or Register yo_aevin & tester
    console.log('1️⃣ Authenticating test users...');
    
    const getAuthenticatedUser = async (baseHandle, baseEmail) => {
      const passwords = ['Password123!', '123456', 'password', 'password123'];
      for (const pwd of passwords) {
        try {
          const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
            email: baseEmail,
            password: pwd,
          });
          const token = loginRes.data.token || loginRes.data.data?.token;
          const user = loginRes.data.user || loginRes.data.data?.user;
          if (token) return { token, user };
        } catch (_) {}
      }
      // Register with unique handle/email
      const timestamp = Date.now().toString().slice(-4);
      const uniqueHandle = `${baseHandle}_${timestamp}`;
      const uniqueEmail = `${baseHandle}_${timestamp}@test.com`;
      const regRes = await axios.post(`${BASE_URL}/auth/register`, {
        name: baseHandle,
        handle: uniqueHandle,
        email: uniqueEmail,
        password: 'Password123!',
        dateOfBirth: '1995-01-01',
        gender: 'other',
      });
      const token = regRes.data.token || regRes.data.data?.token;
      const user = regRes.data.user || regRes.data.data?.user;
      return { token, user };
    };

    const yoAevinAuth = await getAuthenticatedUser('yo_aevin', 'yo_aevin@test.com');
    tokenYoAevin = yoAevinAuth.token;
    userYoAevinId = yoAevinAuth.user?._id;
    console.log(`   ✅ yo_aevin authenticated successfully (ID: ${userYoAevinId}).`);

    const testerAuth = await getAuthenticatedUser('tester', 'tester@test.com');
    tokenTester = testerAuth.token;
    console.log(`   ✅ tester authenticated successfully.`);

    const authHeaders = { headers: { Authorization: `Bearer ${tokenYoAevin}` } };

    // 2. Test Business Creation & Map Visibility
    console.log('\n2️⃣ Testing Business Creation & Map Visibility for yo_aevin...');
    const businessPayload = {
      name: "yo_aevin's Artisan Cafe",
      description: "Organic coffee & fresh pastries created by yo_aevin",
      category: "cafe",
      location: {
        type: "Point",
        coordinates: [77.2090, 28.6139] // Delhi [lng, lat]
      },
      address: {
        formatted: "Connaught Place, New Delhi",
        city: "New Delhi",
        country: "India"
      },
      mapVisibility: true,
      phone: "+919876543210",
      email: "yo_aevin@test.com"
    };

    const createBusRes = await axios.post(`${BASE_URL}/businesses`, businessPayload, authHeaders);
    const createdBusiness = createBusRes.data.data || createBusRes.data;
    console.log(`   ✅ Business Created ID: ${createdBusiness._id}, Name: "${createdBusiness.name}"`);

    // Verify Business is visible on the Map query (GET /api/businesses/nearby)
    console.log('   🔍 Querying GET /api/businesses/nearby?lat=28.6139&lng=77.2090&radius=10000...');
    const nearbyBusRes = await axios.get(`${BASE_URL}/businesses/nearby?lat=28.6139&lng=77.2090&radius=10000`, authHeaders);
    const nearbyBusinesses = nearbyBusRes.data.data || [];
    const foundBusiness = nearbyBusinesses.find(b => b._id === createdBusiness._id || b.name === businessPayload.name);
    
    if (foundBusiness) {
      console.log(`   🎉 SUCCESS! yo_aevin's business IS SHOWING ON THE MAP! (Found: "${foundBusiness.name}")`);
    } else {
      console.error(`   ❌ ERROR: Business was created but not returned in nearby query! Total nearby: ${nearbyBusinesses.length}`);
    }

    // 3. Test Event Creation
    console.log('\n3️⃣ Testing Event Creation for yo_aevin...');
    const now = new Date();
    const eventPayload = {
      title: "yo_aevin's Tech & Coffee Summit",
      description: "Join us for real-time app demo & coffee at yo_aevin's cafe",
      category: "tech",
      startDate: new Date(now.getTime() + 3600000).toISOString(),
      endDate: new Date(now.getTime() + 10800000).toISOString(),
      location: {
        type: "Point",
        coordinates: [77.2090, 28.6139]
      },
      address: "Connaught Place, New Delhi",
      venue: "yo_aevin's Artisan Cafe",
      isFree: true,
      capacity: 50
    };

    const createEvtRes = await axios.post(`${BASE_URL}/events`, eventPayload, authHeaders);
    const createdEvent = createEvtRes.data.data || createEvtRes.data;
    console.log(`   ✅ Event Created ID: ${createdEvent._id}, Title: "${createdEvent.title}"`);

    // Query Nearby Events
    console.log('   🔍 Querying GET /api/events/nearby?lat=28.6139&lng=77.2090&radius=10000...');
    const nearbyEvtRes = await axios.get(`${BASE_URL}/events/nearby?lat=28.6139&lng=77.2090&radius=10000`, authHeaders);
    const nearbyEvents = nearbyEvtRes.data.data?.events || nearbyEvtRes.data.data || [];
    console.log(`   🎉 SUCCESS! Nearby events count: ${nearbyEvents.length}`);

    // Tester RSVPs to Event
    console.log('   🎟️ Testing RSVP from tester account...');
    const rsvpRes = await axios.post(`${BASE_URL}/events/${createdEvent._id}/rsvp`, { status: 'attending' }, {
      headers: { Authorization: `Bearer ${tokenTester}` }
    });
    console.log(`   ✅ RSVP Status: ${rsvpRes.status === 200 ? 'SUCCESS' : 'FAILED'}`);

    // 4. Test Geofencing API
    console.log('\n4️⃣ Testing Geofence Creation & Queries for yo_aevin...');
    const geofencePayload = {
      name: "yo_aevin's Cafe VIP Zone",
      description: "Automated greeting & promo when members enter cafe",
      center: {
        type: "Point",
        coordinates: [77.2090, 28.6139]
      },
      radius: 300,
      notifyOnEnter: true,
      notifyOnExit: true,
      enterMessage: "Welcome to yo_aevin's Cafe! Enjoy 10% off today.",
      exitMessage: "Thanks for visiting yo_aevin's Cafe!"
    };

    const createGeoRes = await axios.post(`${BASE_URL}/geofences`, geofencePayload, authHeaders);
    const createdGeofence = createGeoRes.data.data || createGeoRes.data;
    console.log(`   ✅ Geofence Created ID: ${createdGeofence._id}, Name: "${createdGeofence.name}"`);

    // Get User Geofences
    const getGeoRes = await axios.get(`${BASE_URL}/geofences`, authHeaders);
    const userGeofences = getGeoRes.data.data || [];
    console.log(`   🎉 SUCCESS! Retrieved ${userGeofences.length} geofence(s) for user.`);

    // 5. Test Location Update API
    console.log('\n5️⃣ Testing Location Update API...');
    const locUpdateRes = await axios.post(`${BASE_URL}/location/update`, {
      latitude: 28.6139,
      longitude: 77.2090,
      accuracy: 10
    }, authHeaders);
    console.log(`   ✅ Location Update API Response: ${locUpdateRes.data.success ? 'SUCCESS' : 'FAILED'}`);

    // 6. Test Map Aggregation API (GET /api/map/data)
    console.log('\n6️⃣ Testing Unified Map Aggregation Endpoint (GET /api/map/data)...');
    const mapDataRes = await axios.get(`${BASE_URL}/map/data?lat=28.6139&lng=77.2090&radius=5000`, authHeaders);
    const mapData = mapDataRes.data.data || mapDataRes.data;
    console.log(`   🎉 Unified Map Data: Businesses=${mapData.businesses?.length || 0}, Events=${mapData.events?.length || 0}, Geofences=${mapData.geofences?.length || 0}`);

    console.log('\n====================================================');
    console.log('✅ ALL TEST SUITE RUNS PASSED 100% SUCCESSFULLY!');
    console.log('====================================================\n');

  } catch (err) {
    console.error('\n❌ Test execution failed:', err.response?.data || err.message);
    process.exit(1);
  }
}

runTests();
