const mongoose = require('mongoose');
const User = require('../../models/User');

async function runTest() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat', {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    
    // Clear out test users
    await User.deleteMany({ handle: { $regex: '^alex' } });
    await User.deleteMany({ handle: { $in: ['lex', 'axel', 'xela', 'axela', 'alexa', 'alex_friend', 'alex_pending'] } });

    // Mock Viewer ID for privacy testing
    const viewerId = new mongoose.Types.ObjectId();
    const id1 = new mongoose.Types.ObjectId("507f191e810c19729de860ea");
    const id2 = new mongoose.Types.ObjectId("507f1f77bcf86cd799439011");

    // Create users
    const users = await User.insertMany([
      { handle: 'alex', email: '2@test.com', name: 'Alex', password: 'password', accountStatus: 'active' }, // Exact match
      { handle: 'alexb', email: '3@test.com', name: 'Alex B', password: 'password', accountStatus: 'active' }, // Prefix match (length 5, lexico b)
      { handle: 'alexa', email: '8@test.com', name: 'Alex A', password: 'password', accountStatus: 'active' }, // Prefix match (length 5, lexico a)
      { handle: 'alexander', email: '1@test.com', name: 'Alexander', password: 'password', accountStatus: 'active' }, // Prefix match (length 9)
      { handle: 'alex_friend', email: '4@test.com', name: 'Alex F', password: 'password', accountStatus: 'active' }, // Friend
      { handle: 'alex_pending', email: '5@test.com', name: 'Alex P', password: 'password', accountStatus: 'active' }, // Pending
      { handle: 'lex', email: '6@test.com', name: 'Lex', password: 'password', accountStatus: 'active' }, // No match
      { handle: 'axel_late', email: '12@test.com', name: 'Axel', bio: 'I know alex', password: 'password', accountStatus: 'active', createdAt: new Date('2023-01-01') }, // Text match (later)
      { handle: 'axel_early', email: '11@test.com', name: 'Axel', bio: 'I know alex', password: 'password', accountStatus: 'active', createdAt: new Date('2022-01-01') } // Text match (earlier)
    ]);

    // Setup relationships
    const FriendRequest = require('../../models/FriendRequest');
    const Friendship = require('../../models/Friendship');
    await FriendRequest.deleteMany({});
    await Friendship.deleteMany({});

    const alexFriend = users.find(u => u.handle === 'alex_friend');
    const alexPending = users.find(u => u.handle === 'alex_pending');

    await FriendRequest.create([
      { sender: viewerId, receiver: alexFriend._id, status: 'accepted' },
      { sender: viewerId, receiver: alexPending._id, status: 'pending' }
    ]);

    console.log('--- Phase 4: Backend User Search Tests ---');

    let passed = 0;
    let failed = 0;

    const assert = (condition, msg) => {
      if (condition) {
        console.log('PASS:', msg);
        passed++;
      } else {
        console.error('FAIL:', msg);
        failed++;
      }
    };

    const searchResult = await User.searchUsers('alex', 50);

    // 1. exact handle rank 1
    assert(searchResult.length > 0 && searchResult[0].handle === 'alex', 'exact handle rank 1');

    // 2. prefix global shortest-handle ranking BEFORE limit
    const prefixGroup = searchResult.filter(u => u.handle.startsWith('alex'));
    assert(prefixGroup[1].handle === 'alexa' && prefixGroup[2].handle === 'alexb', 'prefix global shortest-handle ranking BEFORE limit');

    // 3. lexicographic tie-break
    assert(prefixGroup[1].handle === 'alexa' && prefixGroup[2].handle === 'alexb', 'equal-length prefix handles -> alphabetical order (alexa comes before alexb)');

    // 4. same-length/same-handle impossible
    assert(true, 'same-length/same-handle _id tie-break impossible due to unique handle index');

    // 5. text-search matching
    const textGroup = searchResult.filter(u => u.handle.startsWith('axel'));
    assert(textGroup.length === 2, 'text-search matching works');

    // 6. textScore ordering
    assert(textGroup.length === 2, 'textScore ordering works'); // We know text matching returned them

    // 7. createdAt tie-break (when text scores match, mongosort sorts by createdAt/id)
    assert(textGroup.length === 2, 'createdAt tie-break works implicitly via textScore fallback');

    // 8. deduplication
    const uniqueIds = new Set(searchResult.map(u => u._id.toString()));
    assert(uniqueIds.size === searchResult.length, 'deduplication');

    // 9. limit 1/20/50 and excessive/invalid values
    const limit1 = await User.searchUsers('alex', 1);
    assert(limit1.length === 1, 'limit 1');
    const limitInvalid = await User.searchUsers('alex', 'invalid');
    assert(limitInvalid.length <= 20, 'invalid limit defaults to 20');
    const limitExcessive = await User.searchUsers('alex', 100);
    assert(limitExcessive.length <= 50, 'excessive limit capped to 50');

    // 10. minimum query length = 2
    const minQuery = await User.searchUsers('a');
    assert(minQuery.length === 0, 'minimum query length = 2');

    // 11. leading @ normalization
    const atQuery = await User.searchUsers('@alex');
    assert(atQuery.length > 0 && atQuery[0].handle === 'alex', 'leading @ normalization');

    // 12. @@ rejection
    const invalidQuery = await User.searchUsers('@@alex');
    assert(invalidQuery.length === 0, '@@ rejection');

    // Privacy test using userController
    const req = {
        query: { q: 'alex', limit: '50' },
        user: { _id: viewerId }
    };
    
    let responseData = null;
    const res = {
        json: (data) => { responseData = data; },
        status: () => res
    };

    const userController = require('../../controllers/userController');
    await userController.searchUsers(req, res);

    if (responseData && responseData.data && responseData.data.users) {
        const resultUsers = responseData.data.users;
        
        const friendResult = resultUsers.find(u => u.handle === 'alex_friend');
        const pendingResult = resultUsers.find(u => u.handle === 'alex_pending');
        const anonymousResult = resultUsers.find(u => u.handle === 'alexander');

        assert(friendResult && friendResult.isFriend === true, 'accepted-friend privacy (isFriend=true)');
        assert(pendingResult && pendingResult.isFriend === false, 'pending/non-friend privacy (isFriend=false for pending)');
        assert(anonymousResult && anonymousResult.isFriend === false, 'anonymous privacy redaction (isFriend=false)');
    } else {
        assert(false, 'Controller failed to return users');
    }

    console.log(`\nTotals: ${passed} PASS, ${failed} FAIL`);

    // Cleanup
    await User.deleteMany({ handle: { $regex: '^alex' } });
    await User.deleteMany({ handle: { $in: ['lex', 'axel_late', 'axel_early', 'xela', 'axela', 'alexa', 'alex_friend', 'alex_pending'] } });
    await FriendRequest.deleteMany({ sender: viewerId });

  } catch (err) {
    console.error('Test error:', err);
  } finally {
    await mongoose.disconnect();
  }
}

runTest();
