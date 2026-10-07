const assert = require('assert');
const groupService = require('../../services/groupService');
const User = require('../../models/User');
const Group = require('../../models/Group');
const GroupMember = require('../../models/GroupMember');

console.log('🧪 Running Phase 6 Group Discovery Logic Tests\n');

async function runTests() {
    try {
        console.log('Test 1: Bounded Discovery and Block/Mute Application');

        // Mock User
        const mockUser = {
            _id: 'userA',
            blockedUsers: ['blockedOwner'],
            mutedUsers: ['mutedOwner'],
            accountStatus: 'active',
            select: function() { return this; }
        };

        const mockInactiveUser = {
            _id: 'inactiveOwner',
            accountStatus: 'suspended'
        };

        User.findById = (id) => {
            return {
                select: async () => {
                    if (id === 'userA') return mockUser;
                    return null;
                }
            };
        };

        User.find = (query) => {
            return {
                select: async () => {
                    if (query.$or) {
                        return [
                            { _id: 'inactiveOwner', accountStatus: 'suspended' }
                        ];
                    }
                    if (query.accountStatus && query.accountStatus.$ne === 'active') {
                        return [ { _id: 'inactiveOwner' } ];
                    }
                    return [];
                },
                lean: async () => []
            };
        };

        GroupMember.find = () => {
            return { select: async () => [] };
        };

        // Mock Group Aggregation
        let executedPipeline = null;
        Group.aggregate = async (pipeline) => {
            executedPipeline = pipeline;
            return [
                { _id: 'g1', name: 'Active Group', owner: { handle: 'activeOwner' } },
                { _id: 'g2', name: 'Muted Group', owner: { handle: 'mutedOwner' } }
            ];
        };

        Group.countDocuments = async () => 2;

        const result = await groupService.discoverGroups({}, { limit: 10, page: 1 }, 'userA');

        assert.strictEqual(result.groups.length, 2, 'Should return 2 groups');
        
        // Assert pipeline has the correct $nin
        const matchQuery = executedPipeline.find(p => Object.keys(p)[0] === '$match' && p.$match.owner);
        assert.ok(matchQuery.$match.owner.$nin.includes('inactiveOwner'), 'Should exclude inactive owners');
        assert.ok(matchQuery.$match.owner.$nin.includes('blockedOwner'), 'Should exclude blocked owners');

        // Assert pipeline has isMutedOwner field and sorts by it
        const addFields = executedPipeline.find(p => Object.keys(p)[0] === '$addFields');
        assert.ok(addFields.$addFields.isMutedOwner, 'Should compute isMutedOwner');
        
        const sortStage = executedPipeline.find(p => Object.keys(p)[0] === '$sort');
        assert.strictEqual(sortStage.$sort.isMutedOwner, 1, 'Should sort unmuted (0) first, muted (1) last');

        console.log('✅ Test 1 Passed\n');

    } catch (error) {
        console.error('❌ Test Failed:', error);
        process.exit(1);
    }
}

runTests();
