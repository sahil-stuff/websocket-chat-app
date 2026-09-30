/**
 * Phase 5A Backend Idempotency & Concurrency Verification Test Suite
 */

const mongoose = require('mongoose');
const Message = require('../src/models/Message');
const Chat = require('../src/models/Chat');
const User = require('../src/models/User');
const MessageDeliveryQueue = require('../src/models/MessageDeliveryQueue');
const messageService = require('../src/services/messageService');

async function runIdempotencyTests() {
  console.log('--- Starting Phase 5A Backend Idempotency Test Suite ---');
  let testCount = 0;
  let passedCount = 0;

  function assert(condition, message) {
    testCount++;
    if (condition) {
      passedCount++;
      console.log(`  ✅ Test ${testCount}: ${message}`);
    } else {
      console.error(`  ❌ Test ${testCount} FAILED: ${message}`);
      throw new Error(`Assertion failed: ${message}`);
    }
  }

  // Connect to MongoDB
  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat_app';
  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB for testing.');

  try {
    // Clean initial test state
    await Message.deleteMany({ content: { $regex: 'Phase5A' } });
    await Chat.deleteMany({ description: 'Phase5A Test Chat' });

    // Setup Test Users
    const userA = await User.create({
      name: 'Phase5A Sender A',
      handle: 'usera_' + Date.now(),
      email: `usera_${Date.now()}@test.com`,
      password: 'password123'
    });

    const userB = await User.create({
      name: 'Phase5A Sender B',
      handle: 'userb_' + Date.now(),
      email: `userb_${Date.now()}@test.com`,
      password: 'password123'
    });

    const chat = await Chat.create({
      type: 'individual',
      creator: userA._id,
      description: 'Phase5A Test Chat',
      participants: [userA._id, userB._id]
    });

    const clientMsgId1 = 'client-uuid-0001-' + Date.now();

    // 1. First message with new clientMessageId
    const msg1 = await messageService.sendMessage(chat._id.toString(), userA._id.toString(), {
      content: 'Phase5A Hello World 1',
      clientMessageId: clientMsgId1
    });

    assert(msg1 && msg1.clientMessageId === clientMsgId1, 'First message creates record with clientMessageId');
    assert(msg1.content === 'Phase5A Hello World 1', 'First message content matches');

    const totalInDb1 = await Message.countDocuments({ chat: chat._id, clientMessageId: clientMsgId1 });
    assert(totalInDb1 === 1, 'Database contains exactly 1 message after initial send');

    const queues1 = await MessageDeliveryQueue.countDocuments({ messageId: msg1._id.toString() });
    assert(queues1 === 1, 'Transient MessageDeliveryQueue has 1 record for recipient');

    // 2. Sequential duplicate request with same clientMessageId
    const msg1Duplicate = await messageService.sendMessage(chat._id.toString(), userA._id.toString(), {
      content: 'Phase5A Hello World 1',
      clientMessageId: clientMsgId1
    });

    assert(msg1Duplicate._id.toString() === msg1._id.toString(), 'Duplicate send returns original Mongo _id');
    const totalInDb2 = await Message.countDocuments({ chat: chat._id, clientMessageId: clientMsgId1 });
    assert(totalInDb2 === 1, 'Database total remains 1 (no duplicate row created)');

    const queues2 = await MessageDeliveryQueue.countDocuments({ messageId: msg1._id.toString() });
    assert(queues2 === 1, 'MessageDeliveryQueue total remains 1 (no duplicate delivery queue created)');

    // 3. Multiple repeated requests (3x)
    for (let i = 0; i < 3; i++) {
      const repeated = await messageService.sendMessage(chat._id.toString(), userA._id.toString(), {
        content: 'Phase5A Hello World 1',
        clientMessageId: clientMsgId1
      });
      assert(repeated._id.toString() === msg1._id.toString(), `Repeated send ${i + 1} returns original message`);
    }
    assert((await Message.countDocuments({ chat: chat._id, clientMessageId: clientMsgId1 })) === 1, 'Database count stays 1 after repeated calls');

    // 4. Different clientMessageId creates new message
    const clientMsgId2 = 'client-uuid-0002-' + Date.now();
    const msg2 = await messageService.sendMessage(chat._id.toString(), userA._id.toString(), {
      content: 'Phase5A Hello World 2',
      clientMessageId: clientMsgId2
    });

    assert(msg2._id.toString() !== msg1._id.toString(), 'New clientMessageId creates different Mongo _id');
    assert((await Message.countDocuments({ chat: chat._id })) === 2, 'Database total increased to 2 messages for chat');

    // 5. Cross-User Isolation (User B uses same clientMsgId1 as User A)
    const msgUserB = await messageService.sendMessage(chat._id.toString(), userB._id.toString(), {
      content: 'Phase5A User B Message with same client ID',
      clientMessageId: clientMsgId1
    });

    assert(msgUserB._id.toString() !== msg1._id.toString(), 'User B with same clientMessageId creates distinct message');
    assert(msgUserB.sender._id.toString() === userB._id.toString() || msgUserB.sender.toString() === userB._id.toString(), 'User B message belongs to User B');
    assert((await Message.countDocuments({ chat: chat._id })) === 3, 'Database total increased to 3 messages for chat');

    // 6. Legacy message without clientMessageId
    const legacyMsg = await messageService.sendMessage(chat._id.toString(), userA._id.toString(), {
      content: 'Phase5A Legacy Message without client ID'
    });

    assert(legacyMsg && legacyMsg._id, 'Legacy message without clientMessageId succeeds');
    assert(legacyMsg.clientMessageId === null || legacyMsg.clientMessageId === undefined, 'Legacy message has null clientMessageId');

    // 7. Concurrent / Simultaneous duplicate requests (Race condition handling)
    const concurrentClientMsgId = 'concurrent-uuid-' + Date.now();
    const results = await Promise.all([
      messageService.sendMessage(chat._id.toString(), userA._id.toString(), {
        content: 'Phase5A Concurrent Test',
        clientMessageId: concurrentClientMsgId
      }),
      messageService.sendMessage(chat._id.toString(), userA._id.toString(), {
        content: 'Phase5A Concurrent Test',
        clientMessageId: concurrentClientMsgId
      }),
      messageService.sendMessage(chat._id.toString(), userA._id.toString(), {
        content: 'Phase5A Concurrent Test',
        clientMessageId: concurrentClientMsgId
      })
    ]);

    assert(results.length === 3, 'All 3 concurrent sends completed');
    const firstId = results[0]._id.toString();
    assert(results.every(r => r._id.toString() === firstId), 'All 3 concurrent sends resolved to exact same Mongo _id');

    const concurrentCountInDb = await Message.countDocuments({ chat: chat._id, clientMessageId: concurrentClientMsgId });
    assert(concurrentCountInDb === 1, 'Database contains exactly 1 document for concurrent clientMessageId');

    console.log(`\n🎉 ALL 7 PHASE 5A TEST SUITE ASSERTIONS PASSED! (${passedCount}/${testCount})\n`);

  } finally {
    // Clean up created test models
    await Message.deleteMany({ content: { $regex: 'Phase5A' } });
    await Chat.deleteMany({ description: 'Phase5A Test Chat' });
    await User.deleteMany({ email: { $regex: 'usera_|userb_' } });
    await mongoose.disconnect();
  }
}

runIdempotencyTests().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
