/**
 * Story Model Tests
 * 
 * Comprehensive test suite for Story model
 * Tests schema validation, instance methods, static methods, and hooks
 */

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Story = require('../../models/Story');
const User = require('../../models/User');

let mongoServer;

beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    await mongoose.connect(mongoUri);
});

afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
});

beforeEach(async () => {
    await Story.deleteMany({});
    await User.deleteMany({});
});

describe('Story Model - Schema Validation', () => {
    let testUser;
    
    beforeEach(async () => {
        testUser = await User.create({
            handle: 'testuser',
            name: 'Test User',
            email: 'test@example.com',
            password: 'Password123!',
            dateOfBirth: new Date('2000-01-01')
        });
    });
    
    test('should create story with required fields', async () => {
        const story = await Story.create({
            user: testUser._id,
            type: 'image',
            mediaUrl: 'https://example.com/image.jpg',
            caption: 'Test story'
        });
        
        expect(story.user).toEqual(testUser._id);
        expect(story.type).toBe('image');
        expect(story.mediaUrl).toBe('https://example.com/image.jpg');
        expect(story.caption).toBe('Test story');
    });
    
    test('should fail without user', async () => {
        await expect(Story.create({
            type: 'image',
            mediaUrl: 'https://example.com/image.jpg'
        })).rejects.toThrow();
    });
    
    test('should fail without type', async () => {
        await expect(Story.create({
            user: testUser._id,
            mediaUrl: 'https://example.com/image.jpg'
        })).rejects.toThrow();
    });
    
    test('should validate type enum', async () => {
        await expect(Story.create({
            user: testUser._id,
            type: 'invalid',
            mediaUrl: 'https://example.com/image.jpg'
        })).rejects.toThrow();
    });
    
    test('should accept valid story types', async () => {
        const types = ['image', 'video', 'text'];
        
        for (const type of types) {
            const story = await Story.create({
                user: testUser._id,
                type,
                mediaUrl: type !== 'text' ? 'https://example.com/media.jpg' : undefined,
                textContent: type === 'text' ? 'Hello World' : undefined
            });
            expect(story.type).toBe(type);
        }
    });
    
    test('should set default values', async () => {
        const story = await Story.create({
            user: testUser._id,
            type: 'image',
            mediaUrl: 'https://example.com/image.jpg'
        });
        
        expect(story.viewsCount).toBe(0);
        expect(story.likesCount).toBe(0);
        expect(story.repliesCount).toBe(0);
        expect(story.sharesCount).toBe(0);
        expect(story.isArchived).toBe(false);
        expect(story.isDeleted).toBe(false);
    });
    
    test('should validate mediaUrl format', async () => {
        await expect(Story.create({
            user: testUser._id,
            type: 'image',
            mediaUrl: 'invalid-url'
        })).rejects.toThrow();
    });
    
    test('should validate caption length', async () => {
        const longCaption = 'a'.repeat(501);
        await expect(Story.create({
            user: testUser._id,
            type: 'image',
            mediaUrl: 'https://example.com/image.jpg',
            caption: longCaption
        })).rejects.toThrow();
    });
});

describe('Story Model - TTL and Expiry', () => {
    let testUser;
    
    beforeEach(async () => {
        testUser = await User.create({
            handle: 'testuser',
            name: 'Test User',
            email: 'test@example.com',
            password: 'Password123!',
            dateOfBirth: new Date('2000-01-01')
        });
    });
    
    test('should set expiry to 24 hours by default', async () => {
        const story = await Story.create({
            user: testUser._id,
            type: 'image',
            mediaUrl: 'https://example.com/image.jpg'
        });
        
        const expectedExpiry = new Date(story.createdAt.getTime() + 24 * 60 * 60 * 1000);
        expect(Math.abs(story.expiresAt - expectedExpiry)).toBeLessThan(1000);
    });
    
    test('should identify expired stories', async () => {
        const story = await Story.create({
            user: testUser._id,
            type: 'image',
            mediaUrl: 'https://example.com/image.jpg',
            expiresAt: new Date(Date.now() - 1000)
        });
        
        expect(story.isExpired).toBe(true);
    });
    
    test('should identify active stories', async () => {
        const story = await Story.create({
            user: testUser._id,
            type: 'image',
            mediaUrl: 'https://example.com/image.jpg'
        });
        
        expect(story.isActive).toBe(true);
    });
    
    test('should calculate time remaining', async () => {
        const story = await Story.create({
            user: testUser._id,
            type: 'image',
            mediaUrl: 'https://example.com/image.jpg'
        });
        
        expect(story.timeRemaining).toBeGreaterThan(0);
        expect(story.timeRemaining).toBeLessThanOrEqual(24 * 60 * 60 * 1000);
    });
});

describe('Story Model - Instance Methods', () => {
    let testUser, otherUser, story;
    
    beforeEach(async () => {
        testUser = await User.create({
            handle: 'testuser',
            name: 'Test User',
            email: 'test@example.com',
            password: 'Password123!',
            dateOfBirth: new Date('2000-01-01')
        });
        
        otherUser = await User.create({
            handle: 'otheruser',
            name: 'Other User',
            email: 'other@example.com',
            password: 'Password123!',
            dateOfBirth: new Date('2000-01-01')
        });
        
        story = await Story.create({
            user: testUser._id,
            type: 'image',
            mediaUrl: 'https://example.com/image.jpg',
            caption: 'Test story'
        });
    });
    
    test('addView should increment view count', async () => {
        await story.addView(otherUser._id);
        expect(story.viewsCount).toBe(1);
        expect(story.views).toHaveLength(1);
        expect(story.views[0].user).toEqual(otherUser._id);
    });
    
    test('addView should not add duplicate views', async () => {
        await story.addView(otherUser._id);
        await story.addView(otherUser._id);
        expect(story.viewsCount).toBe(1);
    });
    
    test('addLike should increment like count', async () => {
        await story.addLike(otherUser._id);
        expect(story.likesCount).toBe(1);
        expect(story.likes).toContainEqual(otherUser._id);
    });
    
    test('removeLike should decrement like count', async () => {
        await story.addLike(otherUser._id);
        await story.removeLike(otherUser._id);
        expect(story.likesCount).toBe(0);
        expect(story.likes).toHaveLength(0);
    });
    
    test('addReply should increment reply count', async () => {
        await story.addReply(otherUser._id, 'Nice story!');
        expect(story.repliesCount).toBe(1);
        expect(story.replies).toHaveLength(1);
        expect(story.replies[0].user).toEqual(otherUser._id);
        expect(story.replies[0].text).toBe('Nice story!');
    });
    
    test('share should increment share count', async () => {
        await story.share(otherUser._id);
        expect(story.sharesCount).toBe(1);
    });
    
    test('archive should set isArchived to true', async () => {
        await story.archive();
        expect(story.isArchived).toBe(true);
        expect(story.archivedAt).toBeDefined();
    });
    
    test('unarchive should set isArchived to false', async () => {
        await story.archive();
        await story.unarchive();
        expect(story.isArchived).toBe(false);
    });
    
    test('delete should set isDeleted to true', async () => {
        await story.delete();
        expect(story.isDeleted).toBe(true);
        expect(story.deletedAt).toBeDefined();
    });
});

describe('Story Model - Privacy Methods', () => {
    let testUser, friend, blockedUser, story;
    
    beforeEach(async () => {
        testUser = await User.create({
            handle: 'testuser',
            name: 'Test User',
            email: 'test@example.com',
            password: 'Password123!',
            dateOfBirth: new Date('2000-01-01')
        });
        
        friend = await User.create({
            handle: 'friend',
            name: 'Friend User',
            email: 'friend@example.com',
            password: 'Password123!',
            dateOfBirth: new Date('2000-01-01')
        });
        
        blockedUser = await User.create({
            handle: 'blocked',
            name: 'Blocked User',
            email: 'blocked@example.com',
            password: 'Password123!',
            dateOfBirth: new Date('2000-01-01')
        });
        
        // Make friend a follower
        testUser.followers.push(friend._id);
        await testUser.save();
        
        story = await Story.create({
            user: testUser._id,
            type: 'image',
            mediaUrl: 'https://example.com/image.jpg',
            visibility: 'friends'
        });
    });
    
    test('isVisibleTo should return true for story owner', async () => {
        const visible = await story.isVisibleTo(testUser._id);
        expect(visible).toBe(true);
    });
    
    test('isVisibleTo should return true for friends when visibility is friends', async () => {
        const visible = await story.isVisibleTo(friend._id);
        expect(visible).toBe(true);
    });
    
    test('isVisibleTo should return false for non-friends when visibility is friends', async () => {
        const visible = await story.isVisibleTo(blockedUser._id);
        expect(visible).toBe(false);
    });
    
    test('isVisibleTo should respect hiddenFrom list', async () => {
        story.hiddenFrom.push(friend._id);
        await story.save();
        
        const visible = await story.isVisibleTo(friend._id);
        expect(visible).toBe(false);
    });
    
    test('isVisibleTo should respect allowedViewers for specific visibility', async () => {
        story.visibility = 'custom';
        story.allowedViewers.push(friend._id);
        await story.save();
        
        const visibleToFriend = await story.isVisibleTo(friend._id);
        const visibleToOther = await story.isVisibleTo(blockedUser._id);
        
        expect(visibleToFriend).toBe(true);
        expect(visibleToOther).toBe(false);
    });
});

describe('Story Model - Static Methods', () => {
    let testUser, otherUser;
    
    beforeEach(async () => {
        testUser = await User.create({
            handle: 'testuser',
            name: 'Test User',
            email: 'test@example.com',
            password: 'Password123!',
            dateOfBirth: new Date('2000-01-01')
        });
        
        otherUser = await User.create({
            handle: 'otheruser',
            name: 'Other User',
            email: 'other@example.com',
            password: 'Password123!',
            dateOfBirth: new Date('2000-01-01')
        });
        
        // Create test stories
        await Story.create([
            {
                user: testUser._id,
                type: 'image',
                mediaUrl: 'https://example.com/image1.jpg'
            },
            {
                user: testUser._id,
                type: 'video',
                mediaUrl: 'https://example.com/video1.mp4'
            },
            {
                user: otherUser._id,
                type: 'image',
                mediaUrl: 'https://example.com/image2.jpg'
            }
        ]);
    });
    
    test('getActiveStories should return non-expired stories', async () => {
        const stories = await Story.getActiveStories();
        expect(stories).toHaveLength(3);
    });
    
    test('getUserStories should return stories for specific user', async () => {
        const stories = await Story.getUserStories(testUser._id);
        expect(stories).toHaveLength(2);
    });
    
    test('cleanupExpiredStories should delete expired stories', async () => {
        // Create expired story
        await Story.create({
            user: testUser._id,
            type: 'image',
            mediaUrl: 'https://example.com/expired.jpg',
            expiresAt: new Date(Date.now() - 1000)
        });
        
        const result = await Story.cleanupExpiredStories();
        expect(result.deletedCount).toBe(1);
    });
    
    test('getStoryStats should return correct statistics', async () => {
        const story = await Story.findOne({ user: testUser._id });
        await story.addView(otherUser._id);
        await story.addLike(otherUser._id);
        
        const stats = await Story.getStoryStats(story._id);
        expect(stats.views).toBe(1);
        expect(stats.likes).toBe(1);
    });
});

describe('Story Model - Engagement Rate', () => {
    let testUser, story;
    
    beforeEach(async () => {
        testUser = await User.create({
            handle: 'testuser',
            name: 'Test User',
            email: 'test@example.com',
            password: 'Password123!',
            dateOfBirth: new Date('2000-01-01')
        });
        
        story = await Story.create({
            user: testUser._id,
            type: 'image',
            mediaUrl: 'https://example.com/image.jpg'
        });
    });
    
    test('should calculate engagement rate correctly', async () => {
        const viewers = [];
        for (let i = 0; i < 5; i++) {
            const user = await User.create({
                handle: `user${i}`,
                name: `User ${i}`,
                email: `user${i}@example.com`,
                password: 'Password123!',
                dateOfBirth: new Date('2000-01-01')
            });
            viewers.push(user);
            await story.addView(user._id);
        }
        
        // Add likes from 2 viewers
        await story.addLike(viewers[0]._id);
        await story.addLike(viewers[1]._id);
        
        expect(story.engagementRate).toBe(40); // 2 likes out of 5 views = 40%
    });
    
    test('should return 0 engagement rate with no views', async () => {
        expect(story.engagementRate).toBe(0);
    });
});

describe('Story Model - Hooks', () => {
    let testUser;
    
    beforeEach(async () => {
        testUser = await User.create({
            handle: 'testuser',
            name: 'Test User',
            email: 'test@example.com',
            password: 'Password123!',
            dateOfBirth: new Date('2000-01-01')
        });
    });
    
    test('should increment user story count on save', async () => {
        await Story.create({
            user: testUser._id,
            type: 'image',
            mediaUrl: 'https://example.com/image.jpg'
        });
        
        const updatedUser = await User.findById(testUser._id);
        expect(updatedUser.activeStoriesCount).toBe(1);
        expect(updatedUser.totalStoriesCreated).toBe(1);
    });
});
