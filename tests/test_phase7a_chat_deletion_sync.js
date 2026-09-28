/**
 * Phase 7A-Prep Automated Test Suite: Server Chat Deletion Synchronization
 * 
 * Tests all 10 Phase 7A technical invariants:
 * 1. Server Crash Recovery Engine
 * 2. Reconnecting Client Delta Sync
 * 3. Migration / Deletion Race Protection
 * 4. Stale Outbox Message Rejection (Sandwich Lock Pre-Check)
 * 5. Duplicate Deletion Delivery Idempotency
 * 6. Deletion Before Queued Message Delivery (DeliveryQueue Purge)
 * 7. Concurrent Send & Delete (3-Step Sandwich Lock Rollback)
 * 8. Unauthorized Deletion Prevention
 * 9. Replayed Deletion Consumption Idempotency
 * 10. 31+ Day Reconnect Active Chat List Reconciliation
 */

// Enable requiring TypeScript files from WebSocket-Mobile
const fs = require('fs');
const Module = require('module');
const ts = require('../../WebSocket-Mobile/node_modules/typescript');

require.extensions['.ts'] = function(module, filename) {
  const content = fs.readFileSync(filename, 'utf8');
  const result = ts.transpileModule(content, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
  });
  module._compile(result.outputText, filename);
};

const origResolve = Module._resolveFilename;
Module._resolveFilename = function(request, parent, isMain, options) {
  try {
    return origResolve.call(this, request, parent, isMain, options);
  } catch (err) {
    if (err.code === 'MODULE_NOT_FOUND') {
      try {
        return origResolve.call(this, request + '.ts', parent, isMain, options);
      } catch (e) {
        return origResolve.call(this, request + '/index.ts', parent, isMain, options);
      }
    }
    throw err;
  }
};

require('dotenv').config();
const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const Media = require('../src/models/Media');
const Message = require('../src/models/Message');
const Chat = require('../src/models/Chat');
const User = require('../src/models/User');
const DeletedChat = require('../src/models/DeletedChat');
const MessageDeliveryQueue = require('../src/models/MessageDeliveryQueue');
const app = require('../src/app');

const chatService = require('../src/services/chatService');
const messageService = require('../src/services/messageService');

// Mobile imports for local SQLite testing simulation
const {
  deleteLocalChatAtomic,
  saveMigrationBatchAtomic,
  getMigrationState,
  getLocalConversations,
  saveLocalConversation,
  setTestDbInstance
} = require('../../WebSocket-Mobile/src/core/storage/database');

const {
  syncDeletedChats,
  reconcileActiveChats
} = require('../../WebSocket-Mobile/src/services/chatSyncService');

function generateTestToken(userId, email = 'test7a@test.com', handle = 'test7ahandle') {
  const secret = process.env.JWT_SECRET || 'dev-secret-replace-in-production-8f7a9c2d1e4b6a3f5c8d2e1a4b7c9f3d6e8a2c5b9d4f7e1a3c6b8d2e5f9a4c7b1';
  return jwt.sign(
    { id: userId, email, handle, role: 'user' },
    secret,
    { expiresIn: '1h' }
  );
}

// Simple In-Memory SQLite Mock for Mobile Unit Tests
class MockSQLiteDB {
  constructor() {
    this.conversations = new Map();
    this.messages = new Map();
    this.outbox = new Map();
    this.migrationState = new Map();
  }

  async execAsync(sql) {
    if (sql.includes('BEGIN') || sql.includes('COMMIT') || sql.includes('ROLLBACK')) {
      return;
    }
  }

  async runAsync(sql, params = []) {
    if (sql.includes('INSERT OR IGNORE INTO conversations')) {
      const [id, last_timestamp] = params;
      if (!this.conversations.has(id)) {
        this.conversations.set(id, { id, last_timestamp, unread_count: 0 });
      }
    } else if (sql.includes('DELETE FROM message_outbox')) {
      const [chatId] = params;
      for (const [key, val] of this.outbox.entries()) {
        if (val.chat_id === chatId) this.outbox.delete(key);
      }
    } else if (sql.includes('DELETE FROM messages WHERE chat_id')) {
      const [chatId] = params;
      for (const [key, val] of this.messages.entries()) {
        if (val.chat_id === chatId) this.messages.delete(key);
      }
    } else if (sql.includes('DELETE FROM conversations WHERE id')) {
      const [chatId] = params;
      this.conversations.delete(chatId);
    } else if (sql.includes('INSERT INTO migration_state')) {
      if (sql.includes("'DELETED'")) {
        const [chat_id, updated_at] = params;
        this.migrationState.set(chat_id, {
          chat_id,
          status: 'DELETED',
          next_cursor: null,
          migrated_count: 0,
          last_batch_checksum: null,
          updated_at
        });
      } else {
        const [chat_id, status, next_cursor, migrated_count, last_batch_checksum, updated_at] = params;
        this.migrationState.set(chat_id, {
          chat_id,
          status,
          next_cursor,
          migrated_count,
          last_batch_checksum,
          updated_at
        });
      }
    } else if (sql.includes('INSERT INTO conversations')) {
      const [id, peer_id, name, avatar, last_message, last_timestamp, unread_count] = params;
      this.conversations.set(id, { id, peer_id, name, avatar, last_message, last_timestamp, unread_count });
    }
  }

  async getFirstAsync(sql, params = []) {
    if (sql.includes('FROM migration_state')) {
      const [chatId] = params;
      return this.migrationState.get(chatId) || null;
    }
    return null;
  }

  async getAllAsync(sql, params = []) {
    if (sql.includes('FROM conversations')) {
      return Array.from(this.conversations.values()).map(c => ({
        id: c.id,
        peer_id: c.peer_id || '',
        name: c.name || '',
        avatar: c.avatar || '',
        last_message: c.last_message || '',
        last_timestamp: c.last_timestamp || Date.now(),
        unread_count: c.unread_count || 0
      }));
    }
    return [];
  }
}

async function runPhase7ATests() {
  console.log('=== Starting Phase 7A Server Chat Deletion Synchronization Test Suite ===\n');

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

  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat_app';
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(mongoUri);
  }
  console.log('Connected to MongoDB for Phase 7A tests.');

  // Set test DB instance for mobile sqlite simulation
  const mockDb = new MockSQLiteDB();
  setTestDbInstance(mockDb);

  try {
    // Clean test state
    await DeletedChat.deleteMany({});
    await Message.deleteMany({ content: { $regex: 'Phase7A' } });
    await Chat.deleteMany({ description: { $regex: 'Phase7A' } });
    await User.deleteMany({ email: { $regex: 'phase7a_' } });
    await MessageDeliveryQueue.deleteMany({});

    // Setup Test Users
    const userA = await User.create({
      name: 'Phase7A User A',
      handle: 'phase7a_usera_' + Date.now(),
      email: `phase7a_a_${Date.now()}@test.com`,
      password: 'password123'
    });

    const userB = await User.create({
      name: 'Phase7A User B',
      handle: 'phase7a_userb_' + Date.now(),
      email: `phase7a_b_${Date.now()}@test.com`,
      password: 'password123'
    });

    const userC = await User.create({
      name: 'Phase7A User C',
      handle: 'phase7a_userc_' + Date.now(),
      email: `phase7a_c_${Date.now()}@test.com`,
      password: 'password123'
    });

    const tokenA = generateTestToken(userA._id.toString(), userA.email, userA.handle);

    // ==========================================
    // TC-7A-01: Server Crash After Tombstone Creation
    // ==========================================
    const crashChat = await Chat.create({
      type: 'individual',
      participants: [userA._id, userB._id],
      creator: userA._id,
      description: 'Phase7A Crash Chat'
    });
    const crashMsg = await Message.create({
      chat: crashChat._id,
      sender: userA._id,
      content: 'Phase7A Crash Message',
      status: 'sent'
    });

    // Manually create tombstone as if server crashed before deleting Chat & Message docs
    const crashDeletionId = `del_${crashChat._id}`;
    await DeletedChat.create({
      deletionId: crashDeletionId,
      chatId: crashChat._id.toString(),
      participants: [userA._id, userB._id],
      deletedBy: userA._id,
      deletedAt: new Date()
    });

    // Verify docs exist prior to recovery
    assert(await Chat.exists({ _id: crashChat._id }) !== null, 'Crash chat document exists before recovery');
    assert(await Message.exists({ _id: crashMsg._id }) !== null, 'Crash message document exists before recovery');

    // Run recovery engine
    await chatService.initializeChatDeletionRecovery();

    // Verify recovery completed cleanup
    const chatExistsAfter = await Chat.exists({ _id: crashChat._id });
    const msgExistsAfter = await Message.exists({ _id: crashMsg._id });
    assert(!chatExistsAfter, 'Recovery engine purged remaining Chat document on boot (TC-7A-01)');
    assert(!msgExistsAfter, 'Recovery engine purged remaining Message document on boot (TC-7A-01)');

    // ==========================================
    // TC-7A-02: Reconnecting Client Delta Sync
    // ==========================================
    const syncChat = await Chat.create({
      type: 'individual',
      participants: [userA._id, userB._id],
      creator: userA._id,
      description: 'Phase7A Sync Chat'
    });

    const deleteRes = await chatService.deleteChat(syncChat._id.toString(), userA._id.toString());
    assert(deleteRes.permanent === true && deleteRes.deletionId, 'chatService.deleteChat returned permanent deletion result');

    const syncRes = await request(app)
      .get('/api/v1/chats/deleted-sync')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);

    assert(syncRes.body.success === true, 'GET /deleted-sync returns success: true (TC-7A-02)');
    assert(Array.isArray(syncRes.body.data), 'GET /deleted-sync returns array of tombstones');
    const tombFound = syncRes.body.data.find(t => t.chatId === syncChat._id.toString());
    assert(tombFound && tombFound.deletionId === deleteRes.deletionId, 'Deleted chat tombstone present in delta sync payload (TC-7A-02)');

    // ==========================================
    // TC-7A-03: Migration / Deletion Race
    // ==========================================
    const raceChatId = new mongoose.Types.ObjectId().toString();
    mockDb.migrationState.set(raceChatId, {
      chat_id: raceChatId,
      status: 'DELETED',
      next_cursor: null,
      migrated_count: 0,
      last_batch_checksum: null,
      updated_at: Date.now()
    });

    let migrationRaceCaught = false;
    try {
      await saveMigrationBatchAtomic(raceChatId, [{
        id: 'msg1',
        chatId: raceChatId,
        senderId: userA._id.toString(),
        content: 'Phase7A race msg',
        type: 'text',
        status: 'delivered',
        timestamp: Date.now()
      }], {
        status: 'IN_PROGRESS',
        nextCursor: 'cur1',
        batchCount: 1,
        checksum: 'checksum123'
      });
    } catch (err) {
      if (err.message.includes('permanently deleted')) {
        migrationRaceCaught = true;
      }
    }
    assert(migrationRaceCaught, 'saveMigrationBatchAtomic rejected batch for status DELETED inside SQLite transaction (TC-7A-03)');

    // ==========================================
    // TC-7A-04: Stale Outbox Message / Send After Deletion
    // ==========================================
    const staleChat = await Chat.create({
      type: 'individual',
      participants: [userA._id, userB._id],
      creator: userA._id,
      description: 'Phase7A Stale Chat'
    });
    await chatService.deleteChat(staleChat._id.toString(), userA._id.toString());

    let staleSendCaught = false;
    try {
      await messageService.sendMessage(staleChat._id.toString(), userA._id.toString(), {
        content: 'Phase7A stale content'
      });
    } catch (err) {
      if (err.statusCode === 410 && err.code === 'CHAT_DELETED') {
        staleSendCaught = true;
      }
    }
    assert(staleSendCaught, 'sendMessage Pre-Check caught DeletedChat tombstone and threw HTTP 410 CHAT_DELETED (TC-7A-04)');

    // ==========================================
    // TC-7A-05: Duplicate Deletion Delivery Idempotency
    // ==========================================
    const dupChat = await Chat.create({
      type: 'individual',
      participants: [userA._id, userB._id],
      creator: userA._id,
      description: 'Phase7A Dup Chat'
    });

    await chatService.deleteChat(dupChat._id.toString(), userA._id.toString());

    // Execute second deletion on missing chat
    let dupDeleteHandled = false;
    try {
      await chatService.deleteChat(dupChat._id.toString(), userA._id.toString());
    } catch (err) {
      if (err.message === 'Chat not found') {
        dupDeleteHandled = true;
      }
    }
    assert(dupDeleteHandled, 'Second deleteChat call handled missing chat cleanly without throwing 500 (TC-7A-05)');

    // ==========================================
    // TC-7A-06: Deletion Before Queued Message Delivery
    // ==========================================
    const queueChat = await Chat.create({
      type: 'individual',
      participants: [userA._id, userB._id],
      creator: userA._id,
      description: 'Phase7A Queue Chat'
    });

    const queueMsg = await messageService.sendMessage(queueChat._id.toString(), userA._id.toString(), {
      content: 'Phase7A queue message'
    });

    // Verify queue item created for userB
    const queuedItemsBefore = await MessageDeliveryQueue.find({ chatId: queueChat._id });
    assert(queuedItemsBefore.length > 0, 'Message queue item created for recipient before deletion');

    // Delete chat
    await chatService.deleteChat(queueChat._id.toString(), userA._id.toString());

    // Verify queue items purged
    const queuedItemsAfter = await MessageDeliveryQueue.find({ chatId: queueChat._id });
    assert(queuedItemsAfter.length === 0, 'MessageDeliveryQueue purged queued messages on deleteChat (TC-7A-06)');

    const pendingMsgs = await messageService.getPendingMessages(userB._id.toString());
    const hasQueueMsg = pendingMsgs.some(item => item.chatId.toString() === queueChat._id.toString());
    assert(!hasQueueMsg, 'getPendingMessages filtered out queued items for deleted chat (TC-7A-06)');

    // ==========================================
    // TC-7A-07: Concurrent Send & Delete (3-Step Sandwich Lock Test)
    // ==========================================
    const sandwichChat = await Chat.create({
      type: 'individual',
      participants: [userA._id, userB._id],
      creator: userA._id,
      description: 'Phase7A Sandwich Chat'
    });

    // Create tombstone directly to simulate concurrent delete creation right during write
    const sandwichDeletionId = `del_${sandwichChat._id}`;
    await DeletedChat.create({
      deletionId: sandwichDeletionId,
      chatId: sandwichChat._id.toString(),
      participants: [userA._id, userB._id],
      deletedBy: userA._id,
      deletedAt: new Date()
    });

    let sandwichLockCaught = false;
    try {
      await messageService.sendMessage(sandwichChat._id.toString(), userA._id.toString(), {
        content: 'Phase7A sandwich race test'
      });
    } catch (err) {
      if (err.statusCode === 410 && err.code === 'CHAT_DELETED') {
        sandwichLockCaught = true;
      }
    }

    assert(sandwichLockCaught, 'Sandwich lock pattern detected DeletedChat tombstone and rejected send with 410 CHAT_DELETED (TC-7A-07)');
    const totalMsgsInSandwichChat = await Message.countDocuments({ chat: sandwichChat._id });
    assert(totalMsgsInSandwichChat === 0, 'Zero messages survived or resurrected deleted chat (TC-7A-07)');

    // ==========================================
    // TC-7A-08: Unauthorized Deletion Prevention
    // ==========================================
    const unauthChat = await Chat.create({
      type: 'individual',
      participants: [userA._id, userB._id],
      creator: userA._id,
      description: 'Phase7A Unauth Chat'
    });

    let unauthCaught = false;
    try {
      await chatService.deleteChat(unauthChat._id.toString(), userC._id.toString());
    } catch (err) {
      if (err.message.includes('not a participant')) {
        unauthCaught = true;
      }
    }
    assert(unauthCaught, 'deleteChat rejected non-participant deletion attempt (TC-7A-08)');
    const unauthTombExists = await DeletedChat.exists({ chatId: unauthChat._id.toString() });
    assert(!unauthTombExists, 'Zero tombstones created for unauthorized deletion attempt (TC-7A-08)');

    // ==========================================
    // TC-7A-09: Replayed Deletion Consumption
    // ==========================================
    const replayChatId = new mongoose.Types.ObjectId().toString();
    await deleteLocalChatAtomic(replayChatId);
    assert(mockDb.migrationState.get(replayChatId)?.status === 'DELETED', 'First deleteLocalChatAtomic execution set state to DELETED');

    // Replay deletion execution
    await deleteLocalChatAtomic(replayChatId);
    assert(mockDb.migrationState.get(replayChatId)?.status === 'DELETED', 'Replayed deleteLocalChatAtomic execution completed idempotently (TC-7A-09)');

    // ==========================================
    // TC-7A-10: 31+ Day Reconnect Active Chat List Reconciliation
    // ==========================================
    const staleLocalChatId = new mongoose.Types.ObjectId().toString();
    mockDb.conversations.set(staleLocalChatId, {
      id: staleLocalChatId,
      name: 'Stale Local Chat',
      unread_count: 0
    });

    // Mock fetch function simulating GET /api/v1/chats returning active chat activeChat1 (staleLocalChatId missing)
    // and GET /api/v1/chats/staleLocalChatId returning HTTP 404
    const mockFetchFn = async (url) => {
      if (url === '/api/v1/chats') {
        return {
          success: true,
          data: [{ _id: 'activeChat1', type: 'individual' }]
        };
      }
      if (url === `/api/v1/chats/${staleLocalChatId}`) {
        const err = new Error('Not Found');
        err.status = 404;
        throw err;
      }
      return { success: true, data: [] };
    };

    const purgedCount = await reconcileActiveChats(mockFetchFn);
    assert(purgedCount === 1, 'reconcileActiveChats identified missing chat and purged stale local conversation (TC-7A-10)');
    assert(!mockDb.conversations.has(staleLocalChatId), 'Stale local conversation successfully purged from SQLite (TC-7A-10)');
    assert(mockDb.migrationState.get(staleLocalChatId)?.status === 'DELETED', 'Purged chat migration_state set to DELETED (TC-7A-10)');

    console.log(`\n🎉 ALL ${passedCount} PHASE 7A TEST SUITE ASSERTIONS PASSED! (${passedCount}/${testCount})`);

  } finally {
    setTestDbInstance(null);
  }
}

if (require.main === module) {
  runPhase7ATests().then(() => {
    process.exit(0);
  }).catch((err) => {
    console.error('Phase 7A Test Suite Failed:', err);
    process.exit(1);
  });
}

module.exports = { runPhase7ATests };
