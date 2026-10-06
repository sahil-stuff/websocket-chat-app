const assert = require('assert');
const userController = require('../../controllers/userController');
const dashboardController = require('../../controllers/dashboardController');
const User = require('../../models/User');
const Friendship = require('../../models/Friendship');
const FriendRequest = require('../../models/FriendRequest');

console.log('🧪 Running Phase 1 API Verification & Privacy/Friendship Regression Tests...');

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

        // Restore User.find
        User.find = originalFind;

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

        // Mock Friendship and FriendRequest to return null
        Friendship.findOne = async () => null;
        FriendRequest.findOne = async () => null;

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

        // 3. FRIENDSHIP & PRIVACY REGRESSION SUITE
        console.log('\n🔒 Running Specific Friendship & Privacy Status Regression Tests...');

        const privateUserDoc = {
            _id: { toString: () => '60d5ecb8b3b3a123456789dd' },
            handle: 'private_user',
            name: 'Private Account',
            bio: 'Top secret bio content',
            accountStatus: 'active',
            privacySettings: { profileVisibility: 'private' },
            save: async function() {},
            toObject: function() { return this; }
        };
        User.findByHandle = async () => privateUserDoc;

        // 3A. Test Pending Friend Request (MUST NOT grant isFriend = true or unredact bio)
        Friendship.findOne = async () => null;
        FriendRequest.findOne = async (query) => {
            if (query.$or && query.$or.some(q => q.status === 'accepted')) {
                return null; // Pending request, not accepted!
            }
            return { status: 'pending' };
        };

        let pendingResData = null;
        const mockResPending = { status(c) { this.statusCode = c; return this; }, json(p) { pendingResData = p; return this; } };
        const mockReqPending = { params: { identifier: 'private_user' }, user: { id: '60d5ecb8b3b3a123456789ee' } };

        await userController.getUserProfile(mockReqPending, mockResPending);
        const pendingUserRes = pendingResData.data.user;

        assert.strictEqual(pendingUserRes.isFriend, false);
        assert.strictEqual(pendingUserRes.isPrivateAccount, true);
        assert.strictEqual(pendingUserRes.bio, 'This account is private.');
        console.log('  ✅ Regression Test 3A Passed: Pending request yields isFriend === false and redacts private bio');

        // 3B. Test Accepted Friendship (MUST grant isFriend = true and reveal bio)
        Friendship.findOne = async () => ({ user1: '60d5ecb8b3b3a123456789ee', user2: '60d5ecb8b3b3a123456789dd' });

        let acceptedResData = null;
        const mockResAccepted = { status(c) { this.statusCode = c; return this; }, json(p) { acceptedResData = p; return this; } };
        const mockReqAccepted = { params: { identifier: 'private_user' }, user: { id: '60d5ecb8b3b3a123456789ee' } };

        await userController.getUserProfile(mockReqAccepted, mockResAccepted);
        const acceptedUserRes = acceptedResData.data.user;

        assert.strictEqual(acceptedUserRes.isFriend, true);
        assert.strictEqual(acceptedUserRes.isPrivateAccount, true);
        assert.strictEqual(acceptedUserRes.bio, 'Top secret bio content');
        console.log('  ✅ Regression Test 3B Passed: Accepted friendship yields isFriend === true and unredacts bio');

        // 3C. Test Self View (MUST grant isFriend = true and reveal bio even for private account)
        Friendship.findOne = async () => null;
        FriendRequest.findOne = async () => null;

        let selfResData = null;
        const mockResSelf = { status(c) { this.statusCode = c; return this; }, json(p) { selfResData = p; return this; } };
        const mockReqSelf = { params: { identifier: 'private_user' }, user: { id: '60d5ecb8b3b3a123456789dd' } }; // Self ID

        await userController.getUserProfile(mockReqSelf, mockResSelf);
        const selfUserRes = selfResData.data.user;

        assert.strictEqual(selfUserRes.isFriend, true);
        assert.strictEqual(selfUserRes.isPrivateAccount, true);
        assert.strictEqual(selfUserRes.bio, 'Top secret bio content');
        console.log('  ✅ Regression Test 3C Passed: Self view yields isFriend === true and unredacts bio for own private profile');

        console.log('\n🎉 ALL PHASE 1 API & PRIVACY REGRESSION TESTS PASSED SUCCESSFULLY!');
    } catch (err) {
        console.error('❌ Phase 1 API Verification Failed:', err);
        process.exit(1);
    }
}

runApiVerification();
