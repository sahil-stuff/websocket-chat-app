/**
 * Message Model Tests
 * 
 * Comprehensive test suite for Message model
 * Tests schema validation, methods, statics, and hooks
 */

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Message = require('../../models/Message');
const User = require('../../models/User');
const Chat = require('../../models/Chat');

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
    await Message.deleteMany({});
    await Chat.deleteMany({});
    await User.deleteMany({});
});

describe('Message Model - Schema Validation', () => {
    let user, chat;

    beforeEach(async () => {
        user = await User.create({
            email: 'user@test.com',
            password: 'Password123!',
            handle: 'testuser',
            name: 'Test User',
            dateOfBirth: new Date('1990-01-01')
        });

        const user2 = await User.create({
            email: 'user2@test.com',
            password: 'Password123!',
            handle: 'testuser2',
            name: 'Test User 2',
            dateOfBirth: new Date('1990-01-01')
        });

        chat = await Chat.create({
            type: 'individual',
            participants: [user._id, user2._id],
            creator: user._id
        });
    });

    test('should create text message successfully', async () => {
        const message = await Message.create({
            chat: chat._id,
            sender: user._id,
            type: 'text',
            content: 'Hello, world!'
        });

        expect(message.content).toBe('Hello, world!');
        expect(message.type).toBe('text');
        expect(message.isDeleted).toBe(false);
    });

    test('should create image message successfully', async () => {
        const message = await Message.create({
            chat: chat._id,
            sender: user._id,
            type: 'image',
            mediaUrl: 'https://example.com/image.jpg',
            mediaType: 'image/jpeg',
            fileSize: 1024000
        });

        expect(message.type).toBe('image');
        expect(message.mediaUrl).toBe('https://example.com/image.jpg');
        expect(message.mediaType).toBe('image/jpeg');
    });

    test('should require chat and sender', async () => {
        await expect(Message.create({
            type: 'text',
            content: 'Test'
        })).rejects.toThrow();
    });

    test('should validate message type', async () => {
        await expect(Message.create({
            chat: chat._id,
            sender: user._id,
            type: 'invalid',
            content: 'Test'
        })).rejects.toThrow();
    });

    test('should set default values correctly', async () => {
        const message = await Message.create({
            chat: chat._id,
            sender: user._id,
            type: 'text',
            content: 'Test'
        });

        expect(message.status).toBe('sent');
        expect(message.isDeleted).toBe(false);
        expect(message.isPinned).toBe(false);
        expect(message.isStarred).toHaveLength(0);
        expect(message.readBy).toHaveLength(0);
        expect(message.reactions).toHaveLength(0);
    });
});

describe('Message Model - Instance Methods', () => {
    let user, user2, chat, message;

    beforeEach(async () => {
        user = await User.create({
            email: 'user@test.com',
            password: 'Password123!',
            handle: 'testuser',
            name: 'Test User',
            dateOfBirth: new Date('1990-01-01')
        });

        user2 = await User.create({
            email: 'user2@test.com',
            password: 'Password123!',
            handle: 'testuser2',
            name: 'Test User 2',
            dateOfBirth: new Date('1990-01-01')
        });

        chat = await Chat.create({
            type: 'individual',
            participants: [user._id, user2._id],
            creator: user._id
        });

        message = await Message.create({
            chat: chat._id,
            sender: user._id,
            type: 'text',
            content: 'Hello!'
        });
    });

    test('markAsRead should add user to readBy', async () => {
        await message.markAsRead(user2._id);
        
        expect(message.readBy).toHaveLength(1);
        expect(message.readBy[0].user.toString()).toBe(user2._id.toString());
        expect(message.readBy[0].timestamp).toBeInstanceOf(Date);
    });

    test('markAsRead should not add duplicate', async () => {
        await message.markAsRead(user2._id);
        await message.markAsRead(user2._id);
        
        expect(message.readBy).toHaveLength(1);
    });

    test('isReadBy should return true if user has read', async () => {
        await message.markAsRead(user2._id);
        expect(message.isReadBy(user2._id)).toBe(true);
        expect(message.isReadBy(user._id)).toBe(false);
    });

    test('addReaction should add emoji reaction', async () => {
        await message.addReaction(user2._id, '👍');
        
        expect(message.reactions).toHaveLength(1);
        expect(message.reactions[0].emoji).toBe('👍');
        expect(message.reactions[0].user.toString()).toBe(user2._id.toString());
    });

    test('removeReaction should remove user reaction', async () => {
        await message.addReaction(user2._id, '👍');
        await message.removeReaction(user2._id);
        
        expect(message.reactions).toHaveLength(0);
    });

    test('edit should update content and mark as edited', async () => {
        await message.edit('Updated content');
        
        expect(message.content).toBe('Updated content');
        expect(message.isEdited).toBe(true);
        expect(message.editedAt).toBeInstanceOf(Date);
    });

    test('softDelete should mark as deleted', async () => {
        await message.softDelete();
        
        expect(message.isDeleted).toBe(true);
        expect(message.deletedAt).toBeInstanceOf(Date);
    });

    test('pin should set isPinned', async () => {
        await message.pin(user._id);
        expect(message.isPinned).toBe(true);
        expect(message.pinnedAt).toBeInstanceOf(Date);
    });

    test('unpin should clear isPinned', async () => {
        await message.pin(user._id);
        await message.unpin();
        expect(message.isPinned).toBe(false);
        expect(message.pinnedAt).toBeNull();
    });

    test('star should add to starred', async () => {
        await message.star(user2._id);
        expect(message.isStarred).toHaveLength(1);
        expect(message.isStarred[0].toString()).toBe(user2._id.toString());
    });
});

describe('Message Model - Static Methods', () => {
    let user, user2, chat;

    beforeEach(async () => {
        user = await User.create({
            email: 'user@test.com',
            password: 'Password123!',
            handle: 'testuser',
            name: 'Test User',
            dateOfBirth: new Date('1990-01-01')
        });

        user2 = await User.create({
            email: 'user2@test.com',
            password: 'Password123!',
            handle: 'testuser2',
            name: 'Test User 2',
            dateOfBirth: new Date('1990-01-01')
        });

        chat = await Chat.create({
            type: 'individual',
            participants: [user._id, user2._id],
            creator: user._id
        });
    });

    test('findChatMessages should return messages for chat', async () => {
        await Message.create({
            chat: chat._id,
            sender: user._id,
            type: 'text',
            content: 'Message 1'
        });

        await Message.create({
            chat: chat._id,
            sender: user2._id,
            type: 'text',
            content: 'Message 2'
        });

        const messages = await Message.findChatMessages(chat._id);
        expect(messages).toHaveLength(2);
    });

    test('search should find messages by content', async () => {
        await Message.create({
            chat: chat._id,
            sender: user._id,
            type: 'text',
            content: 'Hello world'
        });

        await Message.create({
            chat: chat._id,
            sender: user2._id,
            type: 'text',
            content: 'Goodbye world'
        });

        const results = await Message.search(chat._id, 'hello');
        expect(results).toHaveLength(1);
        expect(results[0].content).toBe('Hello world');
    });

    test('getUnreadCount should return unread count for user', async () => {
        await Message.create({
            chat: chat._id,
            sender: user._id,
            type: 'text',
            content: 'Message 1'
        });

        const message2 = await Message.create({
            chat: chat._id,
            sender: user._id,
            type: 'text',
            content: 'Message 2'
        });

        await message2.markAsRead(user2._id);

        const count = await Message.getUnreadCount(chat._id, user2._id);
        expect(count).toBe(1);
    });

    test('markChatAsRead should mark all messages as read', async () => {
        await Message.create({
            chat: chat._id,
            sender: user._id,
            type: 'text',
            content: 'Message 1'
        });

        await Message.create({
            chat: chat._id,
            sender: user._id,
            type: 'text',
            content: 'Message 2'
        });

        await Message.markChatAsRead(chat._id, user2._id);

        const unreadCount = await Message.getUnreadCount(chat._id, user2._id);
        expect(unreadCount).toBe(0);
    });
});

describe('Message Model - Virtuals', () => {
    let user, user2, chat;

    beforeEach(async () => {
        user = await User.create({
            email: 'user@test.com',
            password: 'Password123!',
            handle: 'testuser',
            name: 'Test User',
            dateOfBirth: new Date('1990-01-01')
        });

        user2 = await User.create({
            email: 'user2@test.com',
            password: 'Password123!',
            handle: 'testuser2',
            name: 'Test User 2',
            dateOfBirth: new Date('1990-01-01')
        });

        chat = await Chat.create({
            type: 'individual',
            participants: [user._id, user2._id],
            creator: user._id
        });
    });

    test('reactionCount virtual should return total reactions', async () => {
        const message = await Message.create({
            chat: chat._id,
            sender: user._id,
            type: 'text',
            content: 'Test'
        });

        await message.addReaction(user._id, '👍');
        await message.addReaction(user2._id, '❤️');

        expect(message.reactionCount).toBe(2);
    });

    test('readCount virtual should return read count', async () => {
        const message = await Message.create({
            chat: chat._id,
            sender: user._id,
            type: 'text',
            content: 'Test'
        });

        await message.markAsRead(user2._id);

        expect(message.readCount).toBe(1);
    });
});
