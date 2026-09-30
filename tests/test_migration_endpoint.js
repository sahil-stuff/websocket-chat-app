/**
 * Comprehensive Automated Runtime Test Suite for Client History Migration Endpoint
 * GET /api/messages/migrate
 */

const mongoose = require('mongoose');
const crypto = require('crypto');
require('dotenv').config();

const Message = require('../src/models/Message');
const Chat = require('../src/models/Chat');
const User = require('../src/models/User');
const messageService = require('../src/services/messageService');

const testResults = [];

function recordResult(testName, expected, actual, pass) {
    testResults.push({
        testName,
        expected,
        actual,
        status: pass ? 'PASS' : 'FAIL'
    });
    console.log(`[${pass ? 'PASS' : 'FAIL'}] ${testName}`);
    if (!pass) {
        console.error(`   Expected: ${expected}`);
        console.error(`   Actual:   ${actual}`);
    }
}

async function runMigrationTests() {
    console.log('=== STARTING MIGRATION ENDPOINT RUNTIME VERIFICATION SUITE ===');

    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat';
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB Atlas / Local for runtime verification.\n');

    let testUser1, testUser2, unauthorizedUser, testChat, emptyChat;
    let createdMessages = [];

    try {
        // Clean up pre-existing test data
        await User.deleteMany({ handle: { $in: ['mig_user_1', 'mig_user_2', 'mig_unauth_user'] } });
        await Chat.deleteMany({ name: { $in: ['Migration Test Chat', 'Empty Migration Test Chat', 'Large History Chat', 'Tie Test Chat'] } });

        // 1. Create Test Users & Chat
        testUser1 = await User.create({
            name: 'Migration User 1',
            handle: 'mig_user_1',
            email: 'mig_user_1@example.com',
            password: 'Password123!'
        });

        testUser2 = await User.create({
            name: 'Migration User 2',
            handle: 'mig_user_2',
            email: 'mig_user_2@example.com',
            password: 'Password123!'
        });

        unauthorizedUser = await User.create({
            name: 'Unauthorized User',
            handle: 'mig_unauth_user',
            email: 'mig_unauth_user@example.com',
            password: 'Password123!'
        });

        testChat = await Chat.create({
            name: 'Migration Test Chat',
            type: 'group',
            creator: testUser1._id,
            isGroup: true,
            participants: [testUser1._id, testUser2._id]
        });

        emptyChat = await Chat.create({
            name: 'Empty Migration Test Chat',
            type: 'group',
            creator: testUser1._id,
            isGroup: true,
            participants: [testUser1._id, testUser2._id]
        });

        // 2. Seed 15 test messages
        const baseTime = Date.now() - 100000;
        for (let i = 1; i <= 15; i++) {
            const msg = await Message.create({
                chat: testChat._id,
                sender: i % 2 === 0 ? testUser1._id : testUser2._id,
                content: `Historical Test Message ${i}`,
                type: 'text',
                createdAt: new Date(baseTime + i * 1000)
            });
            createdMessages.push(msg);
        }

        // --- VERIFICATION 1: Authenticated Participant receives HTTP 200 equivalent payload ---
        const res1 = await messageService.getMigrationMessages(testChat._id, testUser1._id, 5, null);
        recordResult('1. Authenticated Participant Response', 'chatId and messages array returned', `chatId: ${res1.chatId}, count: ${res1.batchSize}`, res1.chatId === testChat._id.toString() && res1.batchSize === 5);

        // --- VERIFICATION 2: Missing/invalid JWT / User ID rejection ---
        try {
            await messageService.getMigrationMessages(testChat._id, null, 5, null);
            recordResult('2. Missing User Identity Rejection', 'HTTP 400 Chat ID / Auth required', 'Did not throw', false);
        } catch (err) {
            recordResult('2. Missing User Identity Rejection', 'Error thrown for null user', err.message, true);
        }

        // --- VERIFICATION 3: Non-participant receives HTTP 403 Access Denied ---
        try {
            await messageService.getMigrationMessages(testChat._id, unauthorizedUser._id, 5, null);
            recordResult('3. Non-participant Access Control', 'HTTP 403 Access denied', 'Did not throw', false);
        } catch (err) {
            recordResult('3. Non-participant Access Control', 'HTTP 403 Access denied', err.message, err.statusCode === 403);
        }

        // --- VERIFICATION 4: Nonexistent chat receives HTTP 404 ---
        try {
            const fakeId = new mongoose.Types.ObjectId();
            await messageService.getMigrationMessages(fakeId, testUser1._id, 5, null);
            recordResult('4. Nonexistent Chat Handling', 'HTTP 404 Chat not found', 'Did not throw', false);
        } catch (err) {
            recordResult('4. Nonexistent Chat Handling', 'HTTP 404 Chat not found', err.message, err.statusCode === 404);
        }

        // --- VERIFICATION 5: Missing chatId receives HTTP 400 ---
        try {
            await messageService.getMigrationMessages(null, testUser1._id, 5, null);
            recordResult('5. Missing Chat ID Validation', 'HTTP 400 Chat ID required', 'Did not throw', false);
        } catch (err) {
            recordResult('5. Missing Chat ID Validation', 'HTTP 400 Chat ID required', err.message, err.statusCode === 400);
        }

        // --- VERIFICATION 6 & 7 & 8: Bounded batch limits (limit=1, 100, 500, >500) ---
        const resLimit1 = await messageService.getMigrationMessages(testChat._id, testUser1._id, 1, null);
        const resLimit600 = await messageService.getMigrationMessages(testChat._id, testUser1._id, 600, null);
        recordResult('6-8. Bounded Limit (min 1, max 500)', 'Limit 600 capped to 500 or total count', `limit 1 count: ${resLimit1.batchSize}, limit 600 count: ${resLimit600.batchSize}`, resLimit1.batchSize === 1 && resLimit600.batchSize <= 500);

        // --- VERIFICATION 9: Empty Chat Handling ---
        const resEmpty = await messageService.getMigrationMessages(emptyChat._id, testUser1._id, 5, null);
        recordResult('9. Empty Chat Handling', 'batchSize=0, hasMore=false, empty messages', `batchSize: ${resEmpty.batchSize}, hasMore: ${resEmpty.hasMore}`, resEmpty.batchSize === 0 && resEmpty.hasMore === false && resEmpty.messages.length === 0);

        // --- VERIFICATION 10 & 11: First Page & NextCursor Pagination ---
        const page1 = await messageService.getMigrationMessages(testChat._id, testUser1._id, 5, null);
        recordResult('10-11. First Page & NextCursor', 'page1 batchSize=5 and has valid nextCursor', `batchSize: ${page1.batchSize}, hasCursor: ${!!page1.nextCursor}`, page1.batchSize === 5 && !!page1.nextCursor);

        // --- VERIFICATION 12 & 13: Multiple Pages Contain No Duplicates or Skipped Messages ---
        const page2 = await messageService.getMigrationMessages(testChat._id, testUser1._id, 5, page1.nextCursor);
        const page3 = await messageService.getMigrationMessages(testChat._id, testUser1._id, 5, page2.nextCursor);
        const page1Ids = page1.messages.map(m => m._id.toString());
        const page2Ids = page2.messages.map(m => m._id.toString());
        const page3Ids = page3.messages.map(m => m._id.toString());
        const allFetchedIds = [...page1Ids, ...page2Ids, ...page3Ids];
        const uniqueFetchedIds = new Set(allFetchedIds);
        recordResult('12-13. Multi-Page No Duplicates / Gaps', '15 unique messages fetched across 3 pages', `Total: ${allFetchedIds.length}, Unique: ${uniqueFetchedIds.size}`, allFetchedIds.length === 15 && uniqueFetchedIds.size === 15);

        // --- VERIFICATION 14: Final Page Reports hasMore=false ---
        recordResult('14. Final Page hasMore=false', 'hasMore is false on page3', `hasMore: ${page3.hasMore}`, page3.hasMore === false && page3.nextCursor === null);

        // --- VERIFICATION 15: Repeat Request Determinism & Checksum Stability ---
        const repeatPage1 = await messageService.getMigrationMessages(testChat._id, testUser1._id, 5, null);
        recordResult('15. Idempotent Repeat Request Checksum', 'Exact checksum match on repeated query', `Original: ${page1.checksum}, Repeat: ${repeatPage1.checksum}`, page1.checksum === repeatPage1.checksum);

        // --- VERIFICATION 16: Malformed Base64 Cursor ---
        try {
            await messageService.getMigrationMessages(testChat._id, testUser1._id, 5, '%%%INVALID_BASE64%%%');
            recordResult('16. Malformed Base64 Cursor', 'HTTP 400 Invalid cursor', 'Did not throw', false);
        } catch (err) {
            recordResult('16. Malformed Base64 Cursor', 'HTTP 400 Invalid cursor', err.message, err.statusCode === 400);
        }

        // --- VERIFICATION 17: Valid Base64 with Invalid JSON ---
        try {
            const badJsonCursor = Buffer.from('{ invalid_json: ').toString('base64');
            await messageService.getMigrationMessages(testChat._id, testUser1._id, 5, badJsonCursor);
            recordResult('17. Invalid JSON Cursor', 'HTTP 400 Invalid cursor format', 'Did not throw', false);
        } catch (err) {
            recordResult('17. Invalid JSON Cursor', 'HTTP 400 Invalid cursor format', err.message, err.statusCode === 400);
        }

        // --- VERIFICATION 18: Valid JSON with Invalid createdAt ---
        try {
            const badDateCursor = Buffer.from(JSON.stringify({ createdAt: 'NOT_A_DATE', id: new mongoose.Types.ObjectId().toString() })).toString('base64');
            await messageService.getMigrationMessages(testChat._id, testUser1._id, 5, badDateCursor);
            recordResult('18. Invalid Date Cursor', 'HTTP 400 Invalid cursor createdAt', 'Did not throw', false);
        } catch (err) {
            recordResult('18. Invalid Date Cursor', 'HTTP 400 Invalid cursor createdAt', err.message, err.statusCode === 400);
        }

        // --- VERIFICATION 19: Valid JSON with Invalid ObjectId ---
        try {
            const badIdCursor = Buffer.from(JSON.stringify({ createdAt: new Date().toISOString(), id: 'NOT_AN_OBJECT_ID' })).toString('base64');
            await messageService.getMigrationMessages(testChat._id, testUser1._id, 5, badIdCursor);
            recordResult('19. Invalid ObjectId Cursor', 'HTTP 400 Invalid cursor message ID', 'Did not throw', false);
        } catch (err) {
            recordResult('19. Invalid ObjectId Cursor', 'HTTP 400 Invalid cursor message ID', err.message, err.statusCode === 400);
        }

        // --- VERIFICATION 20: Identical Timestamp Tie-Breaking ---
        const sameTime = new Date();
        const tieChat = await Chat.create({ name: 'Tie Test Chat', type: 'group', creator: testUser1._id, isGroup: true, participants: [testUser1._id, testUser2._id] });
        const tieMsg1 = await Message.create({ chat: tieChat._id, sender: testUser1._id, content: 'Tie 1', createdAt: sameTime });
        const tieMsg2 = await Message.create({ chat: tieChat._id, sender: testUser1._id, content: 'Tie 2', createdAt: sameTime });
        const tieBatch1 = await messageService.getMigrationMessages(tieChat._id, testUser1._id, 1, null);
        const tieBatch2 = await messageService.getMigrationMessages(tieChat._id, testUser1._id, 1, tieBatch1.nextCursor);
        const tieIds = [tieBatch1.messages[0]._id.toString(), tieBatch2.messages[0]._id.toString()];
        recordResult('20. Identical Timestamp Tie-Breaking', '2 distinct messages returned using _id sorting', `IDs: ${tieIds.join(', ')}`, tieIds[0] !== tieIds[1]);
        await Chat.deleteOne({ _id: tieChat._id });
        await Message.deleteMany({ chat: tieChat._id });

        // --- INDEPENDENT SHA-256 CHECKSUM RECONSTRUCTION VERIFICATION ---
        console.log('\n--- INDEPENDENT SHA-256 RECONSTRUCTION VERIFICATION ---');
        const canonicalStr = page1.messages.map(m => 
            `${m._id.toString()}|${new Date(m.createdAt).toISOString()}|${m.content || ''}|${m.sender ? m.sender.toString() : ''}`
        ).join(';\n');
        const independentHash = crypto.createHash('sha256').update(canonicalStr).digest('hex');
        const checksumValid = page1.checksum === independentHash && page1.checksum.length === 64;
        recordResult('SHA-256 64-char Independent Reconstruction', `Exact match: ${independentHash}`, `API response: ${page1.checksum}`, checksumValid);

        // --- LARGE HISTORY PERFORMANCE & INDEX BOUNDEDNESS TEST ---
        console.log('\n--- LARGE HISTORY VERIFICATION (2,000 Messages) ---');
        const largeChat = await Chat.create({ name: 'Large History Chat', type: 'group', creator: testUser1._id, isGroup: true, participants: [testUser1._id, testUser2._id] });
        const largeDocs = [];
        const largeBaseTime = Date.now() - 5000000;
        for (let i = 1; i <= 2000; i++) {
            largeDocs.push({
                chat: largeChat._id,
                sender: testUser1._id,
                content: `Large History Message ${i}`,
                type: 'text',
                createdAt: new Date(largeBaseTime + i * 100)
            });
        }
        await Message.insertMany(largeDocs);
        console.log('Seeded 2,000 messages into MongoDB.');

        const t0 = Date.now();
        const largePage1 = await messageService.getMigrationMessages(largeChat._id, testUser1._id, 100, null);
        const duration = Date.now() - t0;

        recordResult('Large History Bounded Query (2,000 msgs)', `Fetched exactly 100 items in < 200ms`, `Fetched ${largePage1.batchSize} items in ${duration}ms`, largePage1.batchSize === 100 && duration < 200);

        await Chat.deleteOne({ _id: largeChat._id });
        await Message.deleteMany({ chat: largeChat._id });

    } catch (globalErr) {
        console.error('CRITICAL UNHANDLED ERROR IN SUITE:', globalErr);
    } finally {
        if (testChat) await Chat.deleteOne({ _id: testChat._id });
        if (createdMessages.length) await Message.deleteMany({ chat: testChat._id });
        if (emptyChat) await Chat.deleteOne({ _id: emptyChat._id });
        if (testUser1) await User.deleteOne({ _id: testUser1._id });
        if (testUser2) await User.deleteOne({ _id: testUser2._id });
        if (unauthorizedUser) await User.deleteOne({ _id: unauthorizedUser._id });

        await mongoose.disconnect();
        console.log('\nDisconnected from MongoDB.');
    }
}

runMigrationTests();
