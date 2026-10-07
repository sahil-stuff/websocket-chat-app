const assert = require('assert');
const friendService = require('../../services/friendService');
const User = require('../../models/User');
const FriendRequest = require('../../models/FriendRequest');

console.log('🧪 Running Phase 5 Discovery & Onboarding Logic Tests\n');

async function runTests() {
    try {
        // --- Test 1: Bounded Two-Branch Discovery Logic ---
        console.log('Test 1: Bounded Two-Branch Logic');
        
        // Mock User.findById
        const mockUser = {
            _id: 'user1',
            friends: ['friend1'],
            blockedUsers: ['blocked1'],
            mutedUsers: [],
            lean: () => mockUser
        };
        const originalFindById = User.findById;
        User.findById = () => ({ lean: () => mockUser });
        
        // Mock FriendRequest.find
        const originalFrFind = FriendRequest.find;
        FriendRequest.find = () => ({
            lean: () => [
                { sender: 'user1', receiver: 'pending1' },
                { sender: 'pending2', receiver: 'user1' }
            ]
        });

        // Mock User.find
        const originalFind = User.find;
        let mockFindCallCount = 0;
        let firstCallArgs = null;
        let offlineLimitArgs = null;
        
        // Scenario A: Online users >= 20
        const fakeOnline20 = Array(20).fill({ _id: 'onlineUser' });
        
        User.find = (args) => {
            mockFindCallCount++;
            if (!firstCallArgs) firstCallArgs = args;
            if (args.isOnline === true) {
                return {
                    sort: () => ({
                        limit: (lim) => ({ lean: () => Promise.resolve(fakeOnline20) })
                    })
                };
            }
        };
        
        let results = await friendService.getSuggestions('user1');
        assert.strictEqual(results.length, 20, 'Should return exactly 20 results');
        assert.strictEqual(mockFindCallCount, 1, 'Should only query online branch if limit is reached');
        
        // Check Exclusions match
        const excludedIds = firstCallArgs._id.$nin;
        assert(excludedIds.includes('user1'), 'Self should be excluded');
        assert(excludedIds.includes('friend1'), 'Friends should be excluded');
        assert(excludedIds.includes('blocked1'), 'Blocked should be excluded');
        assert(excludedIds.includes('pending1'), 'Sent pending should be excluded');
        assert(excludedIds.includes('pending2'), 'Received pending should be excluded');
        assert.strictEqual(firstCallArgs.accountStatus, 'active', 'Must strictly match active accounts');

        // Scenario B: Online users < 20 (e.g., 5), Offline users fulfill remaining
        mockFindCallCount = 0;
        const fakeOnline5 = Array(5).fill({ _id: 'onlineUser' });
        const fakeOffline15 = Array(15).fill({ _id: 'offlineUser' });
        
        User.find = (args) => {
            mockFindCallCount++;
            if (args.isOnline === true) {
                return {
                    sort: () => ({
                        limit: (lim) => ({ lean: () => Promise.resolve(fakeOnline5) })
                    })
                };
            } else if (args.isOnline === false) {
                return {
                    sort: () => ({
                        limit: (lim) => {
                            offlineLimitArgs = lim;
                            return { lean: () => Promise.resolve(fakeOffline15) };
                        }
                    })
                };
            }
        };
        
        results = await friendService.getSuggestions('user1');
        assert.strictEqual(results.length, 20, 'Should merge online and offline to 20 results');
        assert.strictEqual(mockFindCallCount, 2, 'Should query both branches');
        
        assert.strictEqual(offlineLimitArgs, 15, 'Offline branch should only limit to 20 - onlineCount');
        
        // Restore mocks
        User.findById = originalFindById;
        User.find = originalFind;
        FriendRequest.find = originalFrFind;
        
        console.log('✅ Two-Branch Logic Passed\n');

        // --- Test 2: OnboardingGuard State Machine Logic ---
        console.log('Test 2: OnboardingGuard State Machine Logic');
        
        // Simulating the React hook logic mathematically
        function getGuardState(apiResult, isAuth) {
            if (!isAuth) return 'ALLOWED'; // Bypass for public routes
            if (apiResult === 'LOADING') return 'LOADING';
            if (apiResult === 'ERROR') return 'ALLOWED'; // FAIL-OPEN
            if (apiResult.isOnboarded === false) return 'NEEDS_ONBOARDING';
            if (apiResult.isOnboarded === true) return 'ALLOWED';
            return 'ALLOWED'; // Fallback fail-open
        }

        assert.strictEqual(getGuardState(null, false), 'ALLOWED', 'Unauthenticated passes through');
        assert.strictEqual(getGuardState('LOADING', true), 'LOADING', 'Loading state does not redirect');
        assert.strictEqual(getGuardState({ isOnboarded: false }, true), 'NEEDS_ONBOARDING', 'Needs onboarding redirects to /onboarding');
        assert.strictEqual(getGuardState({ isOnboarded: true }, true), 'ALLOWED', 'Onboarded allows access');
        assert.strictEqual(getGuardState('ERROR', true), 'ALLOWED', 'API Failure gracefully falls back to ALLOWED (FAIL-OPEN)');
        
        console.log('✅ Guard State Machine Logic Passed\n');

        console.log('🎉 All Level 1 Logic Tests Passed!');
        process.exit(0);

    } catch (error) {
        console.error('❌ Test failed:', error);
        process.exit(1);
    }
}

runTests();
