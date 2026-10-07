const assert = require('assert');
const groupController = require('../../controllers/groupController');
const communityController = require('../../controllers/communityController');
const groupService = require('../../services/groupService');
const Community = require('../../models/Community');
const Friendship = require('../../models/Friendship');
const User = require('../../models/User');

console.log('🧪 Running Phase 6 Group & Community Discovery API Tests\n');

async function runTests() {
    try {
        console.log('Test 1: Group Discovery API DTO Sanitization');

        // Mock groupService.discoverGroups
        groupService.discoverGroups = async () => {
            return {
                groups: [
                    {
                        _id: 'g1',
                        name: 'Group 1',
                        owner: {
                            _id: 'owner1',
                            email: 'private@test.com',
                            handle: 'ownerHandle',
                            name: 'Owner Name'
                        }
                    }
                ],
                pagination: { page: 1, limit: 10 }
            };
        };

        // Mock Friendship
        Friendship.find = async () => [];

        const req = { user: { id: 'user1' }, query: {}, params: { id: 'c1' } };
        let resData = null;
        const res = {
            json: (data) => { resData = data; },
            status: () => res
        };

        await groupController.discoverGroups(req, res);

        assert.strictEqual(resData.success, true, 'API should return success');
        const g = resData.data.groups[0];
        assert.ok(!g.owner.email, 'Owner email should be stripped from payload');
        assert.strictEqual(g.owner.handle, 'ownerHandle', 'Owner handle should be preserved in payload');

        console.log('✅ Test 1 Passed\n');

        console.log('Test 2: Community Channel Privacy Filtering');
        
        const mockCommunity = {
            _id: 'c1',
            name: 'Community 1',
            owner: { _id: 'owner1', name: 'Owner' },
            members: [{ _id: 'user2', name: 'User 2' }],
            channels: [
                { _id: 'ch1', name: 'public', isPrivate: false },
                { _id: 'ch2', name: 'private', isPrivate: true, allowedRoles: [] }
            ],
            admins: ['owner1'], // Current user ('user1') is not an admin
            lean: function() { return this; },
            populate: function() { return this; }
        };

        Community.findById = () => mockCommunity;

        let nextError = null;
        const next = (err) => { nextError = err; };

        await communityController.getCommunity(req, res, next);
        
        assert.strictEqual(nextError, null, 'next() should not be called with error');
        assert.strictEqual(resData.success, true, 'API should return success');
        const c = resData.community;
        
        assert.strictEqual(c.channels.length, 1, 'Private channel should be excluded');
        assert.strictEqual(c.channels[0].name, 'public', 'Public channel should remain');

        console.log('✅ Test 2 Passed\n');

    } catch (error) {
        console.error('❌ Test Failed:', error);
        process.exit(1);
    }
}

runTests();
