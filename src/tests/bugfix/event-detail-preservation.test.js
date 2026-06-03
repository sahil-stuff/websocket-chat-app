/**
 * Preservation Property Tests - Event Detail getEvent Method
 * 
 * Property 2: Preservation - Unauthenticated Access and Existing Event Data
 * 
 * These tests capture the baseline behavior that must be preserved after the fix.
 * They run on UNFIXED code first to observe correct behavior, then verify the same
 * behavior continues after the fix is implemented.
 * 
 * Expected to PASS on both unfixed and fixed code (confirms no regressions)
 */

const { eventService } = require('../../services');
const { Event, EventRSVP, User } = require('../../models');
const mongoose = require('mongoose');

describe('Preservation Property Tests - Event Detail getEvent', () => {
  let testUser;
  let testEvent;

  beforeAll(async () => {
    // Connect to test database
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI_TEST || 'mongodb://localhost:27017/websocket-test');
    }
  });

  beforeEach(async () => {
    // Clean up test data
    await Event.deleteMany({});
    await EventRSVP.deleteMany({});
    await User.deleteMany({});

    // Create test user
    testUser = await User.create({
      name: 'Test User',
      email: 'test@example.com',
      handle: 'testuser',
      password: 'hashedpassword123'
    });

    // Create test event
    testEvent = await Event.create({
      organizer: testUser._id,
      title: 'Test Event',
      description: 'Test event description',
      category: 'tech',
      location: {
        type: 'Point',
        coordinates: [-74.0060, 40.7128] // NYC
      },
      address: {
        formatted: '123 Main St, New York, NY'
      },
      venue: 'Test Venue',
      startDate: new Date(Date.now() + 86400000), // Tomorrow
      endDate: new Date(Date.now() + 90000000), // Day after tomorrow
      isFree: true,
      ticketPrice: 0,
      currency: 'USD',
      coverImage: 'https://example.com/image.jpg',
      photos: ['https://example.com/photo1.jpg'],
      attendeeCount: 5,
      interestedCount: 3
    });
  });

  afterEach(async () => {
    // Clean up test data
    await Event.deleteMany({});
    await EventRSVP.deleteMany({});
    await User.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  /**
   * Preservation Test 1: Unauthenticated requests should NOT include userRSVP field
   * 
   * This test verifies that when userId is null/undefined, the response does not
   * include the userRSVP field (public access behavior must be preserved)
   */
  test('should NOT include userRSVP field for unauthenticated requests', async () => {
    const result = await eventService.getEvent(testEvent._id.toString(), null);

    // Verify userRSVP field is NOT present
    expect(result).not.toHaveProperty('userRSVP');
    
    // Verify all other event data is present
    expect(result).toHaveProperty('_id');
    expect(result).toHaveProperty('title');
    expect(result).toHaveProperty('description');
    expect(result).toHaveProperty('organizer');
  });

  /**
   * Preservation Test 2: All standard event fields must be returned
   * 
   * This test verifies that all existing event data fields are returned correctly
   * regardless of authentication status
   */
  test('should return all standard event fields correctly', async () => {
    const result = await eventService.getEvent(testEvent._id.toString(), testUser._id.toString());

    // Verify all standard event fields are present
    expect(result._id.toString()).toBe(testEvent._id.toString());
    expect(result.title).toBe('Test Event');
    expect(result.description).toBe('Test event description');
    expect(result.category).toBe('tech');
    expect(result.venue).toBe('Test Venue');
    expect(result.isFree).toBe(true);
    expect(result.ticketPrice).toBe(0);
    expect(result.currency).toBe('USD');
    expect(result.coverImage).toBe('https://example.com/image.jpg');
    expect(result.photos).toEqual(['https://example.com/photo1.jpg']);
    expect(result.attendeeCount).toBe(5);
    expect(result.interestedCount).toBe(3);
    
    // Verify organizer is populated
    expect(result.organizer).toBeDefined();
    expect(result.organizer._id.toString()).toBe(testUser._id.toString());
    expect(result.organizer.name).toBe('Test User');
    expect(result.organizer.handle).toBe('testuser');
    
    // Verify location data
    expect(result.location).toBeDefined();
    expect(result.location.type).toBe('Point');
    expect(result.location.coordinates).toEqual([-74.0060, 40.7128]);
    
    // Verify address data
    expect(result.address).toBeDefined();
    expect(result.address.formatted).toBe('123 Main St, New York, NY');
    
    // Verify dates
    expect(result.startDate).toBeDefined();
    expect(result.endDate).toBeDefined();
  });

  /**
   * Preservation Test 3: NotFoundError should be thrown for invalid eventIds
   * 
   * This test verifies that error handling behavior is preserved
   */
  test('should throw NotFoundError for invalid eventId', async () => {
    const invalidId = new mongoose.Types.ObjectId();
    
    await expect(
      eventService.getEvent(invalidId.toString(), testUser._id.toString())
    ).rejects.toThrow('Event not found');
  });

  /**
   * Preservation Test 4: Event data structure should be consistent
   * 
   * This test verifies that the response structure is consistent across
   * authenticated and unauthenticated requests (except for userRSVP field)
   */
  test('should return consistent event data structure', async () => {
    const authenticatedResult = await eventService.getEvent(testEvent._id.toString(), testUser._id.toString());
    const unauthenticatedResult = await eventService.getEvent(testEvent._id.toString(), null);

    // Both should have the same core fields
    const coreFields = [
      '_id', 'title', 'description', 'category', 'location', 'address', 'venue',
      'startDate', 'endDate', 'isFree', 'ticketPrice', 'currency', 'coverImage',
      'photos', 'attendeeCount', 'interestedCount', 'organizer'
    ];

    coreFields.forEach(field => {
      expect(authenticatedResult).toHaveProperty(field);
      expect(unauthenticatedResult).toHaveProperty(field);
    });

    // Verify data values match
    expect(authenticatedResult.title).toBe(unauthenticatedResult.title);
    expect(authenticatedResult.description).toBe(unauthenticatedResult.description);
    expect(authenticatedResult.category).toBe(unauthenticatedResult.category);
  });

  /**
   * Preservation Test 5: Organizer population should work correctly
   * 
   * This test verifies that organizer data is populated with correct fields
   */
  test('should populate organizer with correct fields', async () => {
    const result = await eventService.getEvent(testEvent._id.toString(), testUser._id.toString());

    expect(result.organizer).toBeDefined();
    expect(result.organizer).toHaveProperty('_id');
    expect(result.organizer).toHaveProperty('name');
    expect(result.organizer).toHaveProperty('handle');
    expect(result.organizer).toHaveProperty('avatar');
    
    // Should NOT include sensitive fields like password
    expect(result.organizer).not.toHaveProperty('password');
    expect(result.organizer).not.toHaveProperty('email');
  });

  /**
   * Preservation Test 6: Multiple sequential calls should return consistent data
   * 
   * This test verifies that the method is idempotent and doesn't have side effects
   */
  test('should return consistent data across multiple calls', async () => {
    const result1 = await eventService.getEvent(testEvent._id.toString(), testUser._id.toString());
    const result2 = await eventService.getEvent(testEvent._id.toString(), testUser._id.toString());
    const result3 = await eventService.getEvent(testEvent._id.toString(), null);

    // Authenticated calls should return same data
    expect(result1.title).toBe(result2.title);
    expect(result1._id.toString()).toBe(result2._id.toString());
    
    // Unauthenticated call should return same core data
    expect(result1.title).toBe(result3.title);
    expect(result1._id.toString()).toBe(result3._id.toString());
  });

  /**
   * Preservation Test 7: Lean object structure should be maintained
   * 
   * This test verifies that the returned object is a plain JavaScript object (lean)
   * and not a Mongoose document
   */
  test('should return lean JavaScript object, not Mongoose document', async () => {
    const result = await eventService.getEvent(testEvent._id.toString(), testUser._id.toString());

    // Should be a plain object, not a Mongoose document
    expect(result.constructor.name).toBe('Object');
    expect(typeof result.save).toBe('undefined');
    expect(typeof result.toObject).toBe('undefined');
  });
});
