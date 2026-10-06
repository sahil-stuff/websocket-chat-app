const assert = require('assert');
const userController = require('../../controllers/userController');
const dashboardController = require('../../controllers/dashboardController');
const User = require('../../models/User');
const Friendship = require('../../models/Friendship');

console.log('🧪 Running Phase 1 API Verification Tests...');

async function runApiVerification() {
    try {
        // 1. Test getOnlineUsers controller output structure & security
        let resData = null;
        const mockResDashboard = {
            status(code) {
                this.statusCode = code;
                return this;
            },
            json(payload) {
                resData = payload;
                return this;
            }
        };

        const mockReqDashboard = {};
        
        // Mock User.find to verify mapper execution
        const originalFind = User.find;
        User.find = function() {
            return {
                select: function() {
                    return {
                        limit: async function() {
                            return [
                                {
                                    _id: '60d5ecb8b3b3a123456789aa',
                                    handle: 'online_alice',
                                    name: 'Alice Online',
                                    email: 'alice@secret.com',
                                    phoneNumber: '+111111111',
                                    isOnline: true,
                                    toObject: function() { return this; }
                                }
                            ];
                        }
                    };
                }
            };
        };

        await dashboardController.getOnlineUsers(mockReqDashboard, mockResDashboard);

        assert.strictEqual(mockResDashboard.statusCode, 200);
        assert.strictEqual(resData.success, true);
        assert.strictEqual(resData.count, 1);
        const onlineUser = resData.users[0];
        assert.strictEqual(onlineUser.handle, 'online_alice');
        assert.strictEqual(onlineUser.name, 'Alice Online');

        // CRITICAL SECURITY ASSERTION: Email and Phone MUST be undefined
        assert.strictEqual(onlineUser.email, undefined);
        assert.strictEqual(onlineUser.phoneNumber, undefined);
        assert.strictEqual(onlineUser.password, undefined);
        console.log('  ✅ Test 1 Passed: GET /api/dashboard/online-users returns sanitized PublicUserDTO (zero email leak)');

        // 2. Test getUserProfile without Friend.js crash
        const mockUserDoc = {
            _id: { toString: () => '60d5ecb8b3b3a123456789bb' },
            handle: 'bob_profile',
            name: 'Bob Profile',
            email: 'bob@secret.com',
            password: 'secret_password',
            accountStatus: 'active',
            stats: { profileViews: 0 },
            save: async function() {},
            toObject: function() { return this; }
        };

        User.findById = async () => mockUserDoc;
        User.findByHandle = async () => mockUserDoc;

        // Mock Friendship.findOne to return null (no crash on missing Friend.js)
        Friendship.findOne = async () => null;

        let profileResData = null;
        const mockResUser = {
            status(code) {
                this.statusCode = code;
                return this;
            },
            json(payload) {
                profileResData = payload;
                return this;
            }
        };

        const mockReqUser = {
            params: { identifier: 'bob_profile' },
            user: { id: '60d5ecb8b3b3a123456789cc' }
        };

        await userController.getUserProfile(mockReqUser, mockResUser);

        assert.strictEqual(profileResData.success, true);
        const fetchedUser = profileResData.data.user;
        assert.strictEqual(fetchedUser.handle, 'bob_profile');
        assert.strictEqual(fetchedUser.name, 'Bob Profile');
        
        // CRITICAL SECURITY ASSERTION
        assert.strictEqual(fetchedUser.email, undefined);
        assert.strictEqual(fetchedUser.password, undefined);

        console.log('  ✅ Test 2 Passed: GET /api/users/:identifier executes cleanly without Friend.js crash & returns PublicUserDTO');

        // Restore User.find
        User.find = originalFind;

        console.log('\n🎉 ALL PHASE 1 API VERIFICATION TESTS PASSED SUCCESSFULLY!');
    } catch (err) {
        console.error('❌ Phase 1 API Verification Failed:', err);
        process.exit(1);
    }
}

runApiVerification();
