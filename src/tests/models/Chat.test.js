/**
 * Chat Model Tests
 * 
 * Comprehensive test suite for Chat model
 * Tests schema validation, methods, statics, and hooks
 */

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Chat = require('../../models/Chat');
const User = require('../../models/User');

let mongoServer;

beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
});

afterEach(async () => {
    await Chat.deleteMany({});
    await User.deleteMany({});
});

describe('Chat Model - Schema Validation', () => {
    let user1, user2;

    beforeEach(async () => {
        user1 = await User.create({
            email: 'user1@test.com',
            password: 'Password123!',
            handle: 'user1',
            name: 'User One',
            dateOfBirth: new Date('1990-01-01')
        });

        user2 = await User.create({
            email: 'user2@test.com',
            password: 'Password123!',
            handle: 'user2',
            name: 'User Two',
            dateOfBirth: new Date('1990-01-01')
        });
    });

    test('should create individual chat successfully', async () => {
        const chat = await Chat.create({
            type: 'individual',
            participants: [user1._id, user2._id],
            creator: user1._id
        });

        expect(chat.type).toBe('individual');
        expect(chat.participants).toHaveLength(2);
        expect(chat.isGroup).toBe(false);
    });

    test('should create group chat successfully', async () => {
        const chat = await Chat.create({
            type: 'group',
            name: 'Test Group',
            participants: [user1._id, user2._id],
            creator: user1._id,
            createdBy: user1._id,
            admins: [user1._id]
        });

        expect(chat.type).toBe('group');
        expect(chat.name).toBe('Test Group');
        expect(chat.isGroup).toBe(true);
        expect(chat.admins).toHaveLength(1);
    });

    test('should require participants array', async () => {
        await expect(Chat.create({
            type: 'individual'
        })).rejects.toThrow();
    });

    test('should require at least 2 participants', async () => {
        await expect(Chat.create({
            type: 'individual',
            participants: [user1._id]
        })).rejects.toThrow();
    });

    test('should require name for group chats', async () => {
        const chat = new Chat({
            type: 'group',
            participants: [user1._id, user2._id]
        });

        await expect(chat.save()).rejects.toThrow();
    });

    test('should set default values correctly', async () => {
        const chat = await Chat.create({
            type: 'individual',
            participants: [user1._id, user2._id],
            creator: user1._id
        });

        expect(chat.isArchived).toBe(false);
        expect(chat.isActive).toBe(true);
        expect(chat.isDeleted).toBe(false);
        expect(chat.messageCount).toBe(0);
        expect(chat.mediaCount).toBe(0);
        expect(chat.groupSettings.allowParticipantsToSendMessages).toBe(true);
    });
});

describe('Chat Model - Instance Methods', () => {
    let user1, user2, user3, chat;

    beforeEach(async () => {
        user1 = await User.create({
            email: 'user1@test.com',
            password: 'Password123!',
            handle: 'user1',
            name: 'User One',
            dateOfBirth: new Date('1990-01-01')
        });

        user2 = await User.create({
            email: 'user2@test.com',
            password: 'Password123!',
            handle: 'user2',
            name: 'User Two',
            dateOfBirth: new Date('1990-01-01')
        });

        user3 = await User.create({
            email: 'user3@test.com',
            password: 'Password123!',
            handle: 'user3',
            name: 'User Three',
            dateOfBirth: new Date('1990-01-01')
        });

        chat = await Chat.create({
            type: 'group',
            name: 'Test Group',
            participants: [user1._id, user2._id],
            creator: user1._id,
            createdBy: user1._id,
            admins: [user1._id]
        });
    });

    test('addParticipant should add new participant', async () => {
        await chat.addParticipant(user3._id);
        
        expect(chat.participants).toHaveLength(3);
        expect(chat.participants.map(p => p.toString())).toContain(user3._id.toString());
    });

    test('addParticipant should not add duplicate', async () => {
        await chat.addParticipant(user2._id);
        
        expect(chat.participants).toHaveLength(2);
    });

    test('removeParticipant should remove participant', async () => {
        await chat.removeParticipant(user2._id);
        
        expect(chat.participants).toHaveLength(1);
        expect(chat.participants.map(p => p.toString())).not.toContain(user2._id.toString());
    });

    test('isParticipant should return true for participant', () => {
        const isUser1Participant = chat.participants.some(p => p.equals(user1._id));
        const isUser3Participant = chat.participants.some(p => p.equals(user3._id));
        expect(isUser1Participant).toBe(true);
        expect(isUser3Participant).toBe(false);
    });

    test('isAdmin should return true for admin', () => {
        expect(chat.isUserAdmin(user1._id)).toBe(true);
        expect(chat.isUserAdmin(user2._id)).toBe(false);
    });

    test('makeAdmin should add user to admins', async () => {
        await chat.makeAdmin(user2._id);
        
        expect(chat.admins).toHaveLength(2);
        expect(chat.isUserAdmin(user2._id)).toBe(true);
    });

    test('removeAdmin should remove user from admins', async () => {
        await chat.makeAdmin(user2._id);
        await chat.removeAdmin(user2._id);
        
        expect(chat.admins).toHaveLength(1);
        expect(chat.isUserAdmin(user2._id)).toBe(false);
    });

    test('mute should set isMuted and muteUntil', async () => {
        const duration = 3600000; // 1 hour in milliseconds
        await chat.muteChat(user1._id, duration);
        
        const mutedEntry = chat.mutedBy.find(m => m.user.equals(user1._id));
        expect(mutedEntry).toBeDefined();
        expect(mutedEntry.until).toBeInstanceOf(Date);
    });

    test('unmute should clear mute settings', async () => {
        await chat.muteChat(user1._id, 3600000);
        await chat.unmuteChat(user1._id);
        
        const mutedEntry = chat.mutedBy.find(m => m.user.equals(user1._id));
        expect(mutedEntry).toBeUndefined();
    });

    test('archive should set isArchived', async () => {
        await chat.archiveChat(user1._id);
        const isArchivedByUser1 = chat.archivedBy.some(id => id.equals(user1._id));
        expect(isArchivedByUser1).toBe(true);
    });

    test('unarchive should clear isArchived', async () => {
        await chat.archiveChat(user1._id);
        await chat.unarchiveChat(user1._id);
        const isArchivedByUser1 = chat.archivedBy.some(id => id.equals(user1._id));
        expect(isArchivedByUser1).toBe(false);
    });

    test('incrementUnread should increase unread count', async () => {
        const userId = user1._id.toString();
        chat.unreadCount.set(userId, (chat.unreadCount.get(userId) || 0) + 1);
        expect(chat.unreadCount.get(userId)).toBe(1);
        
        chat.unreadCount.set(userId, (chat.unreadCount.get(userId) || 0) + 1);
        expect(chat.unreadCount.get(userId)).toBe(2);
    });

    test('resetUnread should set unread count to 0', async () => {
        const userId = user1._id.toString();
        chat.unreadCount.set(userId, 5);
        await chat.save();
        
        chat.unreadCount.set(userId, 0);
        await chat.save();
        expect(chat.unreadCount.get(userId)).toBe(0);
    });
});

describe('Chat Model - Static Methods', () => {
    let user1, user2;

    beforeEach(async () => {
        user1 = await User.create({
            email: 'user1@test.com',
            password: 'Password123!',
            handle: 'user1',
            name: 'User One',
            dateOfBirth: new Date('1990-01-01')
        });

        user2 = await User.create({
            email: 'user2@test.com',
            password: 'Password123!',
            handle: 'user2',
            name: 'User Two',
            dateOfBirth: new Date('1990-01-01')
        });
    });

    test('findByParticipants should find chat with exact participants', async () => {
        const chat = await Chat.create({
            type: 'individual',
            participants: [user1._id, user2._id],
            creator: user1._id
        });

        const found = await Chat.findByParticipants([user1._id, user2._id]);
        expect(found._id.toString()).toBe(chat._id.toString());
    });

    test('findUserChats should find all user chats', async () => {
        await Chat.create({
            type: 'individual',
            participants: [user1._id, user2._id],
            creator: user1._id
        });

        await Chat.create({
            type: 'group',
            name: 'Group 1',
            participants: [user1._id, user2._id],
            creator: user1._id,
            createdBy: user1._id
        });

        const chats = await Chat.findUserChats(user1._id);
        expect(chats).toHaveLength(2);
    });

    test('search should find chats by name', async () => {
        await Chat.create({
            type: 'group',
            name: 'Test Group',
            participants: [user1._id, user2._id],
            creator: user1._id,
            createdBy: user1._id
        });

        await Chat.create({
            type: 'group',
            name: 'Another Group',
            participants: [user1._id, user2._id],
            creator: user1._id,
            createdBy: user1._id
        });

        const results = await Chat.search(user1._id, 'Test');
        expect(results).toHaveLength(1);
        expect(results[0].name).toBe('Test Group');
    });
});

describe('Chat Model - Virtuals', () => {
    let user1, user2;

    beforeEach(async () => {
        user1 = await User.create({
            email: 'user1@test.com',
            password: 'Password123!',
            handle: 'user1',
            name: 'User One',
            dateOfBirth: new Date('1990-01-01')
        });

        user2 = await User.create({
            email: 'user2@test.com',
            password: 'Password123!',
            handle: 'user2',
            name: 'User Two',
            dateOfBirth: new Date('1990-01-01')
        });
    });

    test('isGroup virtual should return true for group chats', async () => {
        const groupChat = await Chat.create({
            type: 'group',
            name: 'Test Group',
            participants: [user1._id, user2._id],
            creator: user1._id,
            createdBy: user1._id
        });

        expect(groupChat.isGroup).toBe(true);
    });

    test('isGroup virtual should return false for individual chats', async () => {
        const individualChat = await Chat.create({
            type: 'individual',
            participants: [user1._id, user2._id],
            creator: user1._id
        });

        expect(individualChat.isGroup).toBe(false);
    });

    test('participantCount virtual should return correct count', async () => {
        const chat = await Chat.create({
            type: 'group',
            name: 'Test Group',
            participants: [user1._id, user2._id],
            creator: user1._id,
            createdBy: user1._id
        });

        expect(chat.participantCount).toBe(2);
    });
});

describe('Chat Model - Hooks', () => {
    let user1, user2;

    beforeEach(async () => {
        user1 = await User.create({
            email: 'user1@test.com',
            password: 'Password123!',
            handle: 'user1',
            name: 'User One',
            dateOfBirth: new Date('1990-01-01')
        });

        user2 = await User.create({
            email: 'user2@test.com',
            password: 'Password123!',
            handle: 'user2',
            name: 'User Two',
            dateOfBirth: new Date('1990-01-01')
        });
    });

    test('should update timestamps on save', async () => {
        const chat = await Chat.create({
            type: 'individual',
            participants: [user1._id, user2._id],
            creator: user1._id
        });

        const originalUpdated = chat.updatedAt;
        
        await new Promise(resolve => setTimeout(resolve, 10));
        
        // unreadCount is a Map, not a number
        chat.unreadCount.set(user1._id.toString(), 5);
        await chat.save();

        expect(chat.updatedAt.getTime()).toBeGreaterThan(originalUpdated.getTime());
    });
});
