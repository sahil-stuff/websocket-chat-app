/**
 * Location Model Tests
 */

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Location = require('../../models/Location');
const User = require('../../models/User');

let mongoServer;

describe('Location Model', () => {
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
            name: 'Location User',
            email: 'location@test.com',
            password: 'Password123!',
            handle: 'locationuser',
            dateOfBirth: '1990-01-01'
        });
    });

    afterEach(async () => {
        await Location.deleteMany({});
        await User.deleteMany({});
    });

    describe('Location creation', () => {
        it('should create a location', async () => {
            const location = await Location.create({
                user: testUser._id,
                latitude: 40.77,
                longitude: -73.97,
                coordinates: {
                    type: 'Point',
                    coordinates: [-73.97, 40.77]
                }
            });

            expect(location).toBeDefined();
            expect(location.user.toString()).toBe(testUser._id.toString());
        });

        it('should store coordinates correctly', async () => {
            const location = await Location.create({
                user: testUser._id,                latitude: 40.77,
                longitude: -73.97,                coordinates: {
                    type: 'Point',
                    coordinates: [-122.41, 37.78]
                }
            });

            expect(location.coordinates.type).toBe('Point');
            expect(location.coordinates.coordinates).toEqual([-122.41, 37.78]);
        });

        it('should support location address', async () => {
            const location = await Location.create({
                user: testUser._id,                latitude: 40.77,
                longitude: -73.97,                coordinates: {
                    type: 'Point',
                    coordinates: [-73.97, 40.77]
                },
                address: '123 Main St, New York, NY'
            });

            expect(location.address).toBe('123 Main St, New York, NY');
        });

        it('should have timestamps', async () => {
            const location = await Location.create({
                user: testUser._id,
                coordinates: {
                    type: 'Point',
                    coordinates: [-73.97, 40.77]
                }
            });

            expect(location.createdAt).toBeDefined();
            expect(location.updatedAt).toBeDefined();
        });
    });

    describe('Location queries', () => {
        it('should find locations by user', async () => {
            await Location.create({
                user: testUser._id,
                coordinates: {
                    type: 'Point',
                    coordinates: [-73.97, 40.77]
                }
            });

            const locations = await Location.find({ user: testUser._id });
            expect(locations.length).toBeGreaterThan(0);
        });
    });
});
