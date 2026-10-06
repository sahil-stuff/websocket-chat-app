const assert = require('assert');
const userController = require('../../controllers/userController');
const dashboardController = require('../../controllers/dashboardController');
const authController = require('../../controllers/authController');
const User = require('../../models/User');
const Friendship = require('../../models/Friendship');
const FriendRequest = require('../../models/FriendRequest');

console.log('🧪 Running Backend Regression Tests (User & Auth Controllers)...');

async function runRegressionSuite() {
    try {
        // Mock DB models for isolated unit/regression testing
        Friendship.findOne = async () => null;
        FriendRequest.findOne = async () => null;

        // 1. Auth Registration Validation Regression Test
        let regRes = null;
        const mockResAuth = {
            status(code) { this.statusCode = code; return this; },
            json(payload) { regRes = payload; return this; }
        };
        const mockReqAuthMissing = { body: { email: 'invalid' } };
        await authController.register(mockReqAuthMissing, mockResAuth);
        assert.strictEqual(mockResAuth.statusCode, 400);
        assert.strictEqual(regRes.success, false);
        console.log('  ✅ Auth Regression Test 1: Register validation rejects missing fields');

        // 2. User Profile Fetch By Handle Regression Test
        const mockUser = {
            _id: { toString: () => '60d5ecb8b3b3a123456789aa' },
            handle: 'test_handle',
            name: 'Test Name',
            email: 'test@example.com',
            password: 'hashed_password',
            accountStatus: 'active',
            privacySettings: { profileVisibility: 'public' },
            stats: { profileViews: 5 },
            save: async function() {},
            toObject: function() { return this; }
        };

        User.findByHandle = async (h) => h === 'test_handle' ? mockUser : null;
        User.findById = async (id) => id === '60d5ecb8b3b3a123456789aa' ? mockUser : null;

        let profileRes = null;
        const mockResProfile = {
            status(code) { this.statusCode = code; return this; },
            json(payload) { profileRes = payload; return this; }
        };
        const mockReqProfile = { params: { identifier: 'test_handle' }, user: { id: '60d5ecb8b3b3a123456789bb' } };

        await userController.getUserProfile(mockReqProfile, mockResProfile);
        assert.strictEqual(profileRes.success, true);
        assert.strictEqual(profileRes.data.user.handle, 'test_handle');
        assert.strictEqual(profileRes.data.user.name, 'Test Name');
        assert.strictEqual(profileRes.data.user.email, undefined); // Sanitized
        console.log('  ✅ User Regression Test 2: getUserProfile fetches public profile cleanly');

        // 3. User Not Found Regression Test
        let notFoundRes = null;
        const mockResNotFound = {
            status(code) { this.statusCode = code; return this; },
            json(payload) { notFoundRes = payload; return this; }
        };
        const mockReqNotFound = { params: { identifier: 'nonexistent' }, user: { id: '60d5ecb8b3b3a123456789bb' } };
        await userController.getUserProfile(mockReqNotFound, mockResNotFound);
        assert.strictEqual(mockResNotFound.statusCode, 404);
        assert.strictEqual(notFoundRes.success, false);
        console.log('  ✅ User Regression Test 3: getUserProfile returns 404 for nonexistent user');

        // 4. Online Users Dashboard Regression Test
        User.find = function() {
            return {
                select: function() {
                    return {
                        limit: async function() {
                            return [mockUser];
                        }
                    };
                }
            };
        };

        let dashRes = null;
        const mockResDash = {
            status(code) { this.statusCode = code; return this; },
            json(payload) { dashRes = payload; return this; }
        };
        await dashboardController.getOnlineUsers({}, mockResDash);
        assert.strictEqual(mockResDash.statusCode, 200);
        assert.strictEqual(dashRes.success, true);
        assert.strictEqual(dashRes.users[0].handle, 'test_handle');
        assert.strictEqual(dashRes.users[0].email, undefined); // Sanitized
        console.log('  ✅ Dashboard Regression Test 4: getOnlineUsers returns 200 OK with sanitized user list');

        console.log('\n🎉 ALL BACKEND REGRESSION TESTS PASSED SUCCESSFULLY!');
    } catch (err) {
        console.error('❌ Backend Regression Test Failed:', err);
        process.exit(1);
    }
}

runRegressionSuite();
