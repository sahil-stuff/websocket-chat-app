const mongoose = require('mongoose');
const http = require('http');
const jwt = require('jsonwebtoken');
const app = require('../../app');
const User = require('../../models/User');
const UserOnboarding = require('../../models/UserOnboarding');
require('dotenv').config();

console.log('🧪 Running Phase 5 Discovery & Onboarding API Integration Tests\n');

async function runTests() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Connected to MongoDB\n');

        // Create a test user
        const testUser = new User({
            username: 'testuser_api',
            name: 'Test User API',
            handle: 'testuser_api',
            email: 'testuser_api@example.com',
            password: 'Password123!',
            displayName: 'Test User',
            dateOfBirth: new Date('1990-01-01'),
            gender: 'other',
            country: 'US',
            agreedToTerms: true,
            accountStatus: 'active'
        });
        await testUser.save();

        const token = jwt.sign({ id: testUser._id }, process.env.JWT_SECRET, { expiresIn: '1h' });
        const authHeader = `Bearer ${token}`;

        // Spin up temporary server
        const server = http.createServer(app);
        await new Promise(resolve => server.listen(0, resolve));
        const port = server.address().port;
        const baseUrl = `http://localhost:${port}`;

        console.log('Test 1: Unauthenticated access rejected');
        let response = await fetch(`${baseUrl}/api/v1/onboarding/status`);
        if (response.status !== 401) throw new Error(`Expected 401, got ${response.status}`);
        
        response = await fetch(`${baseUrl}/api/v1/friends/suggestions`);
        if (response.status !== 401) throw new Error(`Expected 401, got ${response.status}`);
        console.log('✅ Unauthenticated access rejected');

        console.log('Test 2: Get initial onboarding status (should be false)');
        response = await fetch(`${baseUrl}/api/v1/onboarding/status`, {
            headers: { 'Authorization': authHeader }
        });
        if (response.status !== 200) throw new Error(`Expected 200, got ${response.status}`);
        let body = await response.json();
        if (body.data.isOnboarded !== false) throw new Error('Expected isOnboarded: false');
        console.log('✅ Initial status false');

        console.log('Test 3: Complete onboarding (first time)');
        response = await fetch(`${baseUrl}/api/v1/onboarding/complete`, {
            method: 'PATCH',
            headers: { 'Authorization': authHeader }
        });
        if (response.status !== 200) throw new Error(`Expected 200, got ${response.status}`);
        body = await response.json();
        if (body.data.isOnboarded !== true) throw new Error('Expected isOnboarded: true');
        console.log('✅ Completed onboarding');

        console.log('Test 4: Complete onboarding again (idempotent)');
        response = await fetch(`${baseUrl}/api/v1/onboarding/complete`, {
            method: 'PATCH',
            headers: { 'Authorization': authHeader }
        });
        if (response.status !== 200) throw new Error(`Expected 200, got ${response.status}`);
        console.log('✅ Idempotent completion success');

        console.log('Test 5: Get updated onboarding status (should be true)');
        response = await fetch(`${baseUrl}/api/v1/onboarding/status`, {
            headers: { 'Authorization': authHeader }
        });
        if (response.status !== 200) throw new Error(`Expected 200, got ${response.status}`);
        body = await response.json();
        if (body.data.isOnboarded !== true) throw new Error('Expected isOnboarded: true');
        console.log('✅ Updated status true');

        console.log('Test 6: Get suggestions');
        response = await fetch(`${baseUrl}/api/v1/friends/suggestions`, {
            headers: { 'Authorization': authHeader }
        });
        if (response.status !== 200) throw new Error(`Expected 200, got ${response.status}`);
        body = await response.json();
        if (!Array.isArray(body.data.suggestions)) throw new Error('Expected array of suggestions');
        console.log(`✅ Suggestions returned ${body.data.suggestions.length} items`);

        // Cleanup
        await UserOnboarding.deleteMany({ user: testUser._id });
        await User.deleteOne({ _id: testUser._id });
        
        server.close();

        console.log('\n🎉 All API Integration Tests Passed!');
        process.exit(0);
    } catch (error) {
        console.error('\n❌ Test failed:', error);
        process.exit(1);
    }
}

runTests();
