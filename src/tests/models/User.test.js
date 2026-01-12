/**
 * User Model Unit Tests
 * 
 * Comprehensive test suite for User model covering:
 * - Schema validation
 * - Instance methods
 * - Static methods
 * - Hooks and middleware
 * - Virtual properties
 * - Edge cases
 * 
 * @module tests/models/User.test
 */

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const User = require('../../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

let mongoServer;

// Setup: Create in-memory MongoDB instance
beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    await mongoose.connect(mongoUri);
});

// Teardown: Close connections and stop MongoDB
afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
});

// Clear database between tests
afterEach(async () => {
    await User.deleteMany({});
});

describe('User Model - Schema Validation', () => {
    describe('Required Fields', () => {
        test('should require handle', async () => {
            const user = new User({
                email: 'test@example.com',
                password: 'password123',
                name: 'Test User'
            });
            
            await expect(user.save()).rejects.toThrow(/handle.*required/i);
        });
        
        test('should require email', async () => {
            const user = new User({
                handle: 'testuser',
                password: 'password123',
                name: 'Test User'
            });
            
            await expect(user.save()).rejects.toThrow(/email.*required/i);
        });
        
        test('should require password', async () => {
            const user = new User({
                handle: 'testuser',
                email: 'test@example.com',
                name: 'Test User'
            });
            
            await expect(user.save()).rejects.toThrow(/password.*required/i);
        });
        
        test('should require name', async () => {
            const user = new User({
                handle: 'testuser',
                email: 'test@example.com',
                password: 'password123'
            });
            
            await expect(user.save()).rejects.toThrow(/name.*required/i);
        });
    });
    
    describe('Handle Validation', () => {
        test('should accept valid handle', async () => {
            const user = new User({
                handle: 'valid_user123',
                email: 'test@example.com',
                password: 'password123',
                name: 'Test User'
            });
            
            await expect(user.save()).resolves.toBeDefined();
        });
        
        test('should convert handle to lowercase', async () => {
            const user = new User({
                handle: 'TestUser123',
                email: 'test@example.com',
                password: 'password123',
                name: 'Test User'
            });
            
            await user.save();
            expect(user.handle).toBe('testuser123');
        });
        
        test('should reject handle with spaces', async () => {
            const user = new User({
                handle: 'test user',
                email: 'test@example.com',
                password: 'password123',
                name: 'Test User'
            });
            
            await expect(user.save()).rejects.toThrow(/handle.*lowercase letters/i);
        });
        
        test('should reject handle with special characters', async () => {
            const user = new User({
                handle: 'test@user',
                email: 'test@example.com',
                password: 'password123',
                name: 'Test User'
            });
            
            await expect(user.save()).rejects.toThrow(/handle.*lowercase letters/i);
        });
        
        test('should reject handle shorter than 3 characters', async () => {
            const user = new User({
                handle: 'ab',
                email: 'test@example.com',
                password: 'password123',
                name: 'Test User'
            });
            
            await expect(user.save()).rejects.toThrow(/Handle must be at least 3 characters/i);
        });
        
        test('should reject handle longer than 30 characters', async () => {
            const user = new User({
                handle: 'a'.repeat(31),
                email: 'test@example.com',
                password: 'password123',
                name: 'Test User'
            });
            
            await expect(user.save()).rejects.toThrow(/Handle cannot exceed 30 characters/i);
        });
        
        test('should enforce unique handle', async () => {
            await User.create({
                handle: 'testuser',
                email: 'test1@example.com',
                password: 'password123',
                name: 'Test User 1'
            });
            
            const duplicate = new User({
                handle: 'testuser',
                email: 'test2@example.com',
                password: 'password123',
                name: 'Test User 2'
            });
            
            await expect(duplicate.save()).rejects.toThrow(/duplicate key/i);
        });
    });
    
    describe('Email Validation', () => {
        test('should accept valid email', async () => {
            const user = new User({
                handle: 'testuser',
                email: 'valid.email+tag@example.co.uk',
                password: 'password123',
                name: 'Test User'
            });
            
            await expect(user.save()).resolves.toBeDefined();
        });
        
        test('should convert email to lowercase', async () => {
            const user = new User({
                handle: 'testuser',
                email: 'Test@Example.COM',
                password: 'password123',
                name: 'Test User'
            });
            
            await user.save();
            expect(user.email).toBe('test@example.com');
        });
        
        test('should reject invalid email format', async () => {
            const user = new User({
                handle: 'testuser',
                email: 'invalid-email',
                password: 'password123',
                name: 'Test User'
            });
            
            await expect(user.save()).rejects.toThrow(/valid email/i);
        });
        
        test('should enforce unique email', async () => {
            await User.create({
                handle: 'testuser1',
                email: 'test@example.com',
                password: 'password123',
                name: 'Test User 1'
            });
            
            const duplicate = new User({
                handle: 'testuser2',
                email: 'test@example.com',
                password: 'password123',
                name: 'Test User 2'
            });
            
            await expect(duplicate.save()).rejects.toThrow(/duplicate key/i);
        });
    });
    
    describe('Password Validation', () => {
        test('should hash password before saving', async () => {
            const plainPassword = 'password123';
            const user = new User({
                handle: 'testuser',
                email: 'test@example.com',
                password: plainPassword,
                name: 'Test User'
            });
            
            await user.save();
            
            // Fetch user with password field
            const savedUser = await User.findById(user._id).select('+password');
            expect(savedUser.password).not.toBe(plainPassword);
            expect(savedUser.password).toMatch(/^\$2[aby]\$/); // bcrypt hash pattern
        });
        
        test('should reject password shorter than 8 characters', async () => {
            const user = new User({
                handle: 'testuser',
                email: 'test@example.com',
                password: 'short',
                name: 'Test User'
            });
            
            await expect(user.save()).rejects.toThrow(/Password must be at least 8 characters/i);
        });
        
        test('should not rehash password if not modified', async () => {
            const user = await User.create({
                handle: 'testuser',
                email: 'test@example.com',
                password: 'password123',
                name: 'Test User'
            });
            
            const originalHash = (await User.findById(user._id).select('+password')).password;
            
            user.name = 'Updated Name';
            await user.save();
            
            const updatedHash = (await User.findById(user._id).select('+password')).password;
            expect(updatedHash).toBe(originalHash);
        });
    });
    
    describe('Profile Field Validation', () => {
        test('should accept valid name', async () => {
            const user = new User({
                handle: 'testuser',
                email: 'test@example.com',
                password: 'password123',
                name: 'John Doe'
            });
            
            await expect(user.save()).resolves.toBeDefined();
        });
        
        test('should trim name whitespace', async () => {
            const user = new User({
                handle: 'testuser',
                email: 'test@example.com',
                password: 'password123',
                name: '  John Doe  '
            });
            
            await user.save();
            expect(user.name).toBe('John Doe');
        });
        
        test('should reject bio longer than 500 characters', async () => {
            const user = new User({
                handle: 'testuser',
                email: 'test@example.com',
                password: 'password123',
                name: 'Test User',
                bio: 'a'.repeat(501)
            });
            
            await expect(user.save()).rejects.toThrow(/Bio cannot exceed 500 characters/i);
        });
        
        test('should accept valid avatar URL', async () => {
            const user = new User({
                handle: 'testuser',
                email: 'test@example.com',
                password: 'password123',
                name: 'Test User',
                avatar: 'https://example.com/avatar.jpg'
            });
            
            await expect(user.save()).resolves.toBeDefined();
        });
        
        test('should reject invalid avatar URL', async () => {
            const user = new User({
                handle: 'testuser',
                email: 'test@example.com',
                password: 'password123',
                name: 'Test User',
                avatar: 'not-a-url'
            });
            
            await expect(user.save()).rejects.toThrow(/Avatar must be a valid URL/i);
        });
        
        test('should validate age requirement (13+)', async () => {
            const tooYoung = new Date();
            tooYoung.setFullYear(tooYoung.getFullYear() - 10); // 10 years old
            
            const user = new User({
                handle: 'testuser',
                email: 'test@example.com',
                password: 'password123',
                name: 'Test User',
                dateOfBirth: tooYoung
            });
            
            await expect(user.save()).rejects.toThrow(/must be at least 13 years old/i);
        });
        
        test('should accept valid age', async () => {
            const validAge = new Date();
            validAge.setFullYear(validAge.getFullYear() - 20); // 20 years old
            
            const user = new User({
                handle: 'testuser',
                email: 'test@example.com',
                password: 'password123',
                name: 'Test User',
                dateOfBirth: validAge
            });
            
            await expect(user.save()).resolves.toBeDefined();
        });
        
        test('should limit interests to 20 items', async () => {
            const user = new User({
                handle: 'testuser',
                email: 'test@example.com',
                password: 'password123',
                name: 'Test User',
                interests: Array(21).fill('interest')
            });
            
            await expect(user.save()).rejects.toThrow(/Cannot have more than 20 interests/i);
        });
    });
    
    describe('Default Values', () => {
        test('should set default values for optional fields', async () => {
            const user = await User.create({
                handle: 'testuser',
                email: 'test@example.com',
                password: 'password123',
                name: 'Test User'
            });
            
            expect(user.isVerified).toBe(false);
            expect(user.isOnline).toBe(false);
            expect(user.accountStatus).toBe('active');
            expect(user.theme).toBe('auto');
            expect(user.language).toBe('en');
            expect(user.followersCount).toBe(0);
            expect(user.followingCount).toBe(0);
            expect(user.postsCount).toBe(0);
        });
        
        test('should set default privacy settings', async () => {
            const user = await User.create({
                handle: 'testuser',
                email: 'test@example.com',
                password: 'password123',
                name: 'Test User'
            });
            
            expect(user.privacySettings.profileVisibility).toBe('public');
            expect(user.privacySettings.storyVisibility).toBe('friends');
            expect(user.privacySettings.lastSeenVisibility).toBe('everyone');
            expect(user.privacySettings.allowMessagesFrom).toBe('everyone');
        });
        
        test('should set default notification settings', async () => {
            const user = await User.create({
                handle: 'testuser',
                email: 'test@example.com',
                password: 'password123',
                name: 'Test User'
            });
            
            expect(user.notificationSettings.email).toBe(true);
            expect(user.notificationSettings.push).toBe(true);
            expect(user.notificationSettings.messages).toBe(true);
        });
    });
});

describe('User Model - Instance Methods', () => {
    let testUser;
    
    beforeEach(async () => {
        testUser = await User.create({
            handle: 'testuser',
            email: 'test@example.com',
            password: 'password123',
            name: 'Test User'
        });
    });
    
    describe('comparePassword()', () => {
        test('should return true for correct password', async () => {
            const user = await User.findById(testUser._id).select('+password');
            const isMatch = await user.comparePassword('password123');
            expect(isMatch).toBe(true);
        });
        
        test('should return false for incorrect password', async () => {
            const user = await User.findById(testUser._id).select('+password');
            const isMatch = await user.comparePassword('wrongpassword');
            expect(isMatch).toBe(false);
        });
        
        test('should handle empty password', async () => {
            const user = await User.findById(testUser._id).select('+password');
            const isMatch = await user.comparePassword('');
            expect(isMatch).toBe(false);
        });
    });
    
    describe('generateAuthToken()', () => {
        test('should generate valid JWT token', () => {
            const token = testUser.generateAuthToken();
            expect(token).toBeDefined();
            expect(typeof token).toBe('string');
        });
        
        test('should include user data in token payload', () => {
            const token = testUser.generateAuthToken();
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
            
            expect(decoded.userId.toString()).toBe(testUser._id.toString());
            expect(decoded.handle).toBe(testUser.handle);
            expect(decoded.email).toBe(testUser.email);
            expect(decoded.isVerified).toBe(testUser.isVerified);
        });
        
        test('should set token expiration', () => {
            const token = testUser.generateAuthToken();
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
            
            expect(decoded.exp).toBeDefined();
            expect(decoded.iat).toBeDefined();
            expect(decoded.exp).toBeGreaterThan(decoded.iat);
        });
    });
    
    describe('updateLastSeen()', () => {
        test('should update lastSeen timestamp', async () => {
            const originalLastSeen = testUser.lastSeen;
            await new Promise(resolve => setTimeout(resolve, 10));
            
            await testUser.updateLastSeen();
            expect(testUser.lastSeen.getTime()).toBeGreaterThan(originalLastSeen.getTime());
        });
    });
    
    describe('setOnlineStatus()', () => {
        test('should set user online', async () => {
            await testUser.setOnlineStatus(true);
            expect(testUser.isOnline).toBe(true);
        });
        
        test('should set user offline', async () => {
            await testUser.setOnlineStatus(false);
            expect(testUser.isOnline).toBe(false);
        });
        
        test('should update lastSeen when going online', async () => {
            const originalLastSeen = testUser.lastSeen;
            await new Promise(resolve => setTimeout(resolve, 10));
            
            await testUser.setOnlineStatus(true);
            expect(testUser.lastSeen.getTime()).toBeGreaterThan(originalLastSeen.getTime());
        });
    });
    
    describe('Social Methods - Follow/Unfollow', () => {
        let targetUser;
        
        beforeEach(async () => {
            targetUser = await User.create({
                handle: 'targetuser',
                email: 'target@example.com',
                password: 'password123',
                name: 'Target User'
            });
        });
        
        test('follow() should add user to following list', async () => {
            await testUser.follow(targetUser._id);
            expect(testUser.following).toContainEqual(targetUser._id);
        });
        
        test('follow() should add follower to target user', async () => {
            await testUser.follow(targetUser._id);
            const updated = await User.findById(targetUser._id);
            expect(updated.followers).toContainEqual(testUser._id);
        });
        
        test('follow() should update following count', async () => {
            await testUser.follow(targetUser._id);
            expect(testUser.followingCount).toBe(1);
        });
        
        test('follow() should not add duplicate followers', async () => {
            await testUser.follow(targetUser._id);
            await testUser.follow(targetUser._id);
            expect(testUser.following.length).toBe(1);
        });
        
        test('unfollow() should remove user from following', async () => {
            await testUser.follow(targetUser._id);
            await testUser.unfollow(targetUser._id);
            expect(testUser.following).not.toContainEqual(targetUser._id);
        });
        
        test('unfollow() should remove follower from target user', async () => {
            await testUser.follow(targetUser._id);
            await testUser.unfollow(targetUser._id);
            const updated = await User.findById(targetUser._id);
            expect(updated.followers).not.toContainEqual(testUser._id);
        });
    });
    
    describe('Block/Unblock Methods', () => {
        let targetUser;
        
        beforeEach(async () => {
            targetUser = await User.create({
                handle: 'targetuser',
                email: 'target@example.com',
                password: 'password123',
                name: 'Target User'
            });
        });
        
        test('blockUser() should add user to blocked list', async () => {
            await testUser.blockUser(targetUser._id);
            expect(testUser.blockedUsers).toContainEqual(targetUser._id);
        });
        
        test('blockUser() should remove from followers/following', async () => {
            await testUser.follow(targetUser._id);
            await testUser.blockUser(targetUser._id);
            
            expect(testUser.following).not.toContainEqual(targetUser._id);
        });
        
        test('isBlocked() should return true for blocked users', async () => {
            await testUser.blockUser(targetUser._id);
            expect(testUser.isBlocked(targetUser._id)).toBe(true);
        });
        
        test('isBlocked() should return false for non-blocked users', () => {
            expect(testUser.isBlocked(targetUser._id)).toBe(false);
        });
        
        test('unblockUser() should remove from blocked list', async () => {
            await testUser.blockUser(targetUser._id);
            await testUser.unblockUser(targetUser._id);
            expect(testUser.blockedUsers).not.toContainEqual(targetUser._id);
        });
    });
    
    describe('Privacy Methods', () => {
        let viewer;
        let friend;
        
        beforeEach(async () => {
            viewer = await User.create({
                handle: 'viewer',
                email: 'viewer@example.com',
                password: 'password123',
                name: 'Viewer'
            });
            
            friend = await User.create({
                handle: 'friend',
                email: 'friend@example.com',
                password: 'password123',
                name: 'Friend'
            });
            
            testUser.friends.push(friend._id);
            await testUser.save();
        });
        
        test('canSeeProfile() should return true for public profiles', () => {
            testUser.privacySettings.profileVisibility = 'public';
            expect(testUser.canSeeProfile(viewer._id)).toBe(true);
        });
        
        test('canSeeProfile() should return false for private profiles', () => {
            testUser.privacySettings.profileVisibility = 'private';
            expect(testUser.canSeeProfile(viewer._id)).toBe(false);
        });
        
        test('canSeeProfile() should return true for friends on friends-only', () => {
            testUser.privacySettings.profileVisibility = 'friends';
            expect(testUser.canSeeProfile(friend._id)).toBe(true);
        });
        
        test('canSeeProfile() should return false for non-friends on friends-only', () => {
            testUser.privacySettings.profileVisibility = 'friends';
            expect(testUser.canSeeProfile(viewer._id)).toBe(false);
        });
        
        test('canSeeProfile() should always return true for owner', () => {
            testUser.privacySettings.profileVisibility = 'private';
            expect(testUser.canSeeProfile(testUser._id)).toBe(true);
        });
    });
    
    describe('Login Attempts Methods', () => {
        test('incrementLoginAttempts() should increase counter', async () => {
            const user = await User.findById(testUser._id).select('+loginAttempts');
            await user.incrementLoginAttempts();
            expect(user.loginAttempts).toBe(1);
        });
        
        test('should lock account after max attempts', async () => {
            const user = await User.findById(testUser._id).select('+loginAttempts +lockUntil');
            
            for (let i = 0; i < 5; i++) {
                await user.incrementLoginAttempts();
            }
            
            expect(user.lockUntil).toBeDefined();
            expect(user.lockUntil.getTime()).toBeGreaterThan(Date.now());
        });
        
        test('resetLoginAttempts() should clear counter and lock', async () => {
            const user = await User.findById(testUser._id).select('+loginAttempts +lockUntil');
            
            for (let i = 0; i < 5; i++) {
                await user.incrementLoginAttempts();
            }
            
            await user.resetLoginAttempts();
            expect(user.loginAttempts).toBe(0);
            expect(user.lockUntil).toBeUndefined();
        });
    });
});

describe('User Model - Static Methods', () => {
    beforeEach(async () => {
        await User.create([
            {
                handle: 'user1',
                email: 'user1@example.com',
                password: 'password123',
                name: 'User One'
            },
            {
                handle: 'user2',
                email: 'user2@example.com',
                password: 'password123',
                name: 'User Two'
            }
        ]);
    });
    
    describe('findByHandle()', () => {
        test('should find user by handle', async () => {
            const user = await User.findByHandle('user1');
            expect(user).toBeDefined();
            expect(user.handle).toBe('user1');
        });
        
        test('should be case-insensitive', async () => {
            const user = await User.findByHandle('USER1');
            expect(user).toBeDefined();
            expect(user.handle).toBe('user1');
        });
        
        test('should return null for non-existent handle', async () => {
            const user = await User.findByHandle('nonexistent');
            expect(user).toBeNull();
        });
    });
    
    describe('findByEmail()', () => {
        test('should find user by email', async () => {
            const user = await User.findByEmail('user1@example.com');
            expect(user).toBeDefined();
            expect(user.email).toBe('user1@example.com');
        });
        
        test('should be case-insensitive', async () => {
            const user = await User.findByEmail('USER1@EXAMPLE.COM');
            expect(user).toBeDefined();
            expect(user.email).toBe('user1@example.com');
        });
        
        test('should return null for non-existent email', async () => {
            const user = await User.findByEmail('nonexistent@example.com');
            expect(user).toBeNull();
        });
    });
    
    describe('searchUsers()', () => {
        test('should search users by name', async () => {
            const results = await User.searchUsers('User One');
            expect(results.length).toBeGreaterThan(0);
            expect(results[0].name).toContain('User One');
        });
        
        test('should limit results', async () => {
            const results = await User.searchUsers('User', 1);
            expect(results.length).toBeLessThanOrEqual(1);
        });
        
        test('should only return active users', async () => {
            await User.updateOne(
                { handle: 'user1' },
                { accountStatus: 'suspended' }
            );
            
            const results = await User.searchUsers('User');
            expect(results.every(u => u.accountStatus !== 'suspended')).toBe(true);
        });
    });
    
    describe('getOnlineUsers()', () => {
        test('should return only online users', async () => {
            await User.updateOne({ handle: 'user1' }, { isOnline: true });
            
            const onlineUsers = await User.getOnlineUsers();
            expect(onlineUsers.length).toBe(1);
            expect(onlineUsers[0].isOnline).toBe(true);
        });
        
        test('should exclude suspended users', async () => {
            await User.updateOne(
                { handle: 'user1' },
                { isOnline: true, accountStatus: 'suspended' }
            );
            
            const onlineUsers = await User.getOnlineUsers();
            expect(onlineUsers.length).toBe(0);
        });
    });
    
    describe('getUserStats()', () => {
        test('should return user statistics', async () => {
            const user = await User.findOne({ handle: 'user1' });
            const stats = await User.getUserStats(user._id);
            
            expect(stats).toHaveProperty('followers');
            expect(stats).toHaveProperty('following');
            expect(stats).toHaveProperty('posts');
            expect(stats).toHaveProperty('stories');
            expect(stats).toHaveProperty('profileCompleteness');
            expect(stats).toHaveProperty('memberSince');
        });
        
        test('should return null for non-existent user', async () => {
            const fakeId = new mongoose.Types.ObjectId();
            const stats = await User.getUserStats(fakeId);
            expect(stats).toBeNull();
        });
    });
});

describe('User Model - Virtual Properties', () => {
    let testUser;
    
    beforeEach(async () => {
        // Use a specific date to ensure consistent age calculation
        const dob = new Date('2000-01-01');
        
        testUser = await User.create({
            handle: 'testuser',
            email: 'test@example.com',
            password: 'password123',
            name: 'Test User',
            bio: 'Test bio',
            avatar: 'https://example.com/avatar.jpg',
            dateOfBirth: dob,
            'location.city': 'New York',
            'location.country': 'USA'
        });
    });
    
    test('profileUrl should return correct URL', () => {
        expect(testUser.profileUrl).toBe('/profile/testuser');
    });
    
    test('age should calculate correctly from dateOfBirth', () => {
        // User born on 2000-01-01, current date is 2026-01-11, so age is 26
        expect(testUser.age).toBe(26);
    });
    
    test('age should return null if no dateOfBirth', async () => {
        const user = await User.create({
            handle: 'newuser',
            email: 'new@example.com',
            password: 'password123',
            name: 'New User'
        });
        
        expect(user.age).toBeNull();
    });
    
    test('isActive should return true if active in last 15 minutes', async () => {
        testUser.lastSeen = new Date();
        await testUser.save();
        expect(testUser.isActive).toBe(true);
    });
    
    test('isActive should return false if inactive > 15 minutes', async () => {
        const sixteenMinutesAgo = new Date(Date.now() - 16 * 60 * 1000);
        testUser.lastSeen = sixteenMinutesAgo;
        await testUser.save();
        expect(testUser.isActive).toBe(false);
    });
    
    test('profileCompleteness should calculate percentage', () => {
        expect(testUser.profileCompleteness).toBeGreaterThan(0);
        expect(testUser.profileCompleteness).toBeLessThanOrEqual(100);
    });
    
    test('isLocked should return false for unlocked account', () => {
        expect(testUser.isLocked).toBe(false);
    });
    
    test('isLocked should return true for locked account', async () => {
        const user = await User.findById(testUser._id).select('+lockUntil');
        user.lockUntil = new Date(Date.now() + 10 * 60 * 1000);
        await user.save();
        expect(user.isLocked).toBe(true);
    });
});

describe('User Model - Hooks', () => {
    test('should update follower count on save', async () => {
        const user1 = await User.create({
            handle: 'user1',
            email: 'user1@example.com',
            password: 'password123',
            name: 'User 1'
        });
        
        const user2 = await User.create({
            handle: 'user2',
            email: 'user2@example.com',
            password: 'password123',
            name: 'User 2'
        });
        
        user1.followers.push(user2._id);
        await user1.save();
        
        expect(user1.followersCount).toBe(1);
    });
    
    test('should update following count on save', async () => {
        const user1 = await User.create({
            handle: 'user1',
            email: 'user1@example.com',
            password: 'password123',
            name: 'User 1'
        });
        
        const user2 = await User.create({
            handle: 'user2',
            email: 'user2@example.com',
            password: 'password123',
            name: 'User 2'
        });
        
        user1.following.push(user2._id);
        await user1.save();
        
        expect(user1.followingCount).toBe(1);
    });
});

describe('User Model - Edge Cases', () => {
    test('should handle concurrent saves correctly', async () => {
        const user = await User.create({
            handle: 'testuser',
            email: 'test@example.com',
            password: 'password123',
            name: 'Test User'
        });
        
        const user1 = await User.findById(user._id);
        const user2 = await User.findById(user._id);
        
        user1.name = 'Name 1';
        user2.name = 'Name 2';
        
        await user1.save();
        await user2.save();
        
        const final = await User.findById(user._id);
        expect(final.name).toBe('Name 2');
    });
    
    test('should handle special characters in bio', async () => {
        const user = await User.create({
            handle: 'testuser',
            email: 'test@example.com',
            password: 'password123',
            name: 'Test User',
            bio: '❤️ 🚀 Special chars & symbols! @mention #hashtag'
        });
        
        expect(user.bio).toContain('❤️');
        expect(user.bio).toContain('@mention');
    });
    
    test('should handle very long valid inputs', async () => {
        const user = await User.create({
            handle: 'a'.repeat(30),
            email: 'test@example.com',
            password: 'password123',
            name: 'a'.repeat(100),
            bio: 'a'.repeat(500)
        });
        
        expect(user.handle.length).toBe(30);
        expect(user.name.length).toBe(100);
        expect(user.bio.length).toBe(500);
    });
});
