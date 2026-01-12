/**
 * Community Model Tests
 */

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Community = require('../../models/Community');
const User = require('../../models/User');

let mongoServer;

describe('Community Model', () => {
    let testUser;

    beforeAll(async () => {
        mongoServer = await MongoMemoryServer.create();
        await mongoose.connect(mongoServer.getUri());
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    beforeEach(async () => {
        testUser = await User.create({
            name: 'Community Admin',
            email: 'admin@community.com',
            password: 'Password123!',
            handle: 'communityadmin',
            dateOfBirth: '1990-01-01'
        });
    });

    afterEach(async () => {
        await Community.deleteMany({});
        await User.deleteMany({});
    });

    describe('Community creation', () => {
        it('should create a community', async () => {
            const community = await Community.create({
                name: 'Test Community',
                handle: 'testcommunity',
                description: 'A test community',
                category: 'technology',
                owner: testUser._id
            });

            expect(community).toBeDefined();
            expect(community.name).toBe('Test Community');
            expect(community.owner.toString()).toBe(testUser._id.toString());
        });

        it('should have default privacy setting', async () => {
            const community = await Community.create({
                name: 'Test Community',
                handle: 'testcommunity2',
                description: 'A test community',
                category: 'technology',
                owner: testUser._id
            });

            expect(community.privacy).toBeDefined();
            expect(['public', 'private']).toContain(community.privacy);
        });

        it('should create with members array', async () => {
            const community = await Community.create({
                name: 'Test Community',
                handle: 'testcommunity3',
                description: 'A test community',
                category: 'technology',
                owner: testUser._id
            });

            expect(Array.isArray(community.members)).toBe(true);
        });

        it('should validate required name field', async () => {
            await expect(
                Community.create({
                    handle: 'testcommunity4',
                    description: 'A test community',
                    category: 'technology',
                    owner: testUser._id
                })
            ).rejects.toThrow();
        });
    });

    describe('Community properties', () => {
        it('should store description', async () => {
            const description = 'This is a detailed community description';
            const community = await Community.create({
                name: 'Test Community',
                handle: 'testcommunity5',
                description,
                category: 'technology',
                owner: testUser._id
            });

            expect(community.description).toBe(description);
        });

        it('should have timestamps', async () => {
            const community = await Community.create({
                name: 'Test Community',
                handle: 'testcommunity6',
                description: 'Test',
                category: 'technology',
                owner: testUser._id
            });

            expect(community.createdAt).toBeDefined();
            expect(community.updatedAt).toBeDefined();
        });
    });
});
