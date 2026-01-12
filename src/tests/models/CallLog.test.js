/**
 * CallLog Model Tests
 */

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const CallLog = require('../../models/CallLog');
const User = require('../../models/User');

let mongoServer;

describe('CallLog Model', () => {
    let testUser1, testUser2;

    beforeAll(async () => {
        mongoServer = await MongoMemoryServer.create();
        await mongoose.connect(mongoServer.getUri());
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    beforeEach(async () => {
        testUser1 = await User.create({
            name: 'User One',
            email: 'user1@calllog.com',
            password: 'Password123!',
            handle: 'user1call',
            dateOfBirth: '1990-01-01'
        });

        testUser2 = await User.create({
            name: 'User Two',
            email: 'user2@calllog.com',
            password: 'Password123!',
            handle: 'user2call',
            dateOfBirth: '1991-01-01'
        });
    });

    afterEach(async () => {
        await CallLog.deleteMany({});
        await User.deleteMany({});
    });

    describe('CallLog creation', () => {
        it('should create a call log', async () => {
            const callLog = await CallLog.create({
                type: 'voice',
                caller: testUser1._id,
                receiver: testUser2._id,
                status: 'ended',
                endReason: 'completed'
            });

            expect(callLog).toBeDefined();
            expect(callLog.caller.toString()).toBe(testUser1._id.toString());
            expect(callLog.receiver.toString()).toBe(testUser2._id.toString());
        });

        it('should support audio call type', async () => {
            const callLog = await CallLog.create({
                caller: testUser1._id,
                recipient: testUser2._id,
                callType: 'audio',
                status: 'completed'
            });

            expect(callLog.callType).toBe('audio');
        });

        it('should support different call statuses', async () => {
            const statuses = ['completed', 'missed', 'rejected', 'failed'];
            
            for (const status of statuses) {
                const callLog = await CallLog.create({
                    caller: testUser1._id,
                    recipient: testUser2._id,
                    callType: 'video',
                    status
                });
                
                expect(callLog.status).toBe(status);
            }
        });

        it('should have timestamps', async () => {
            const callLog = await CallLog.create({
                caller: testUser1._id,
                recipient: testUser2._id,
                callType: 'video',
                status: 'completed'
            });

            expect(callLog.createdAt).toBeDefined();
            expect(callLog.updatedAt).toBeDefined();
        });
    });

    describe('CallLog query methods', () => {
        it('should find call logs by user', async () => {
            await CallLog.create({
                caller: testUser1._id,
                recipient: testUser2._id,
                callType: 'video',
                status: 'completed'
            });

            const logs = await CallLog.find({ 
                $or: [{ caller: testUser1._id }, { recipient: testUser1._id }] 
            });

            expect(logs.length).toBeGreaterThan(0);
        });
    });
});
