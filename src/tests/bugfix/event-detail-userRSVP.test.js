/**
 * Bug Condition Exploration Test - Event Detail userRSVP Field
 * 
 * Property 1: Bug Condition - Missing userRSVP Field in getEvent Response
 * 
 * CRITICAL: This test MUST FAIL on unfixed code - failure confirms the bug exists
 * 
 * This test verifies that when an authenticated user requests event details,
 * the response includes the userRSVP field with their RSVP status.
 * 
 * Expected to FAIL on unfixed code (proves bug exists)
 * Expected to PASS after fix is implemented
 */

const { eventService } = require('../../services');
const { Event, EventRSVP, User } = require('../../models');
const mongoose = require('mongoose');

describe('Bug Condition Exploration - Event Detail userRSVP Field', () => {
  let testUser;
  let testEvent;
  let testRSVP;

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
      startDate: new Date(Date.now() + 86400000), // Tomorrow
      endDate: new Date(Date.now() + 90000000), // Day after tomorrow
      isFree: true
    });

    // Create RSVP for test user
    testRSVP = await EventRSVP.create({
      event: testEvent._id,
      user: testUser._id,
      status: 'attending'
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
   * Test Case 1: Organizer views own event after creation
   * 
   * Expected on UNFIXED code: FAIL - userRSVP field is missing
   * Expected on FIXED code: PASS - userRSVP field is present with 'attending' status
   */
  test('should include userRSVP field when organizer views own event', async () => {
    const result = await eventService.getEvent(testEvent._id.toString(), testUser._id.toString());

    // This assertion will FAIL on unfixed code (proving bug exists)
    expect(result).toHaveProperty('userRSVP');
    expect(result.userRSVP).toBe('attending');
  });

  /**
   * Test Case 2: User views event they RSVP'd to as "interested"
   * 
   * Expected on UNFIXED code: FAIL - userRSVP field is missing
   * Expected on FIXED code: PASS - userRSVP field is present with 'interested' status
   */
  test('should include userRSVP field when user views event they RSVP\'d to', async () => {
    // Update RSVP to "interested"
    testRSVP.status = 'interested';
    await testRSVP.save();

    const result = await eventService.getEvent(testEvent._id.toString(), testUser._id.toString());

    // This assertion will FAIL on unfixed code (proving bug exists)
    expect(result).toHaveProperty('userRSVP');
    expect(result.userRSVP).toBe('interested');
  });

  /**
   * Test Case 3: User views event they haven't RSVP'd to
   * 
   * Expected on UNFIXED code: FAIL - userRSVP field is missing entirely
   * Expected on FIXED code: PASS - userRSVP field is present with null value
   */
  test('should include userRSVP field as null when user has not RSVP\'d', async () => {
    // Delete the RSVP
    await EventRSVP.deleteOne({ _id: testRSVP._id });

    const result = await eventService.getEvent(testEvent._id.toString(), testUser._id.toString());

    // This assertion will FAIL on unfixed code (proving bug exists)
    expect(result).toHaveProperty('userRSVP');
    expect(result.userRSVP).toBeNull();
  });

  /**
   * Test Case 4: Multiple users with different RSVP statuses
   * 
   * Expected on UNFIXED code: FAIL - userRSVP field is missing
   * Expected on FIXED code: PASS - each user sees their own RSVP status
   */
  test('should return correct userRSVP for each user independently', async () => {
    // Create second user
    const user2 = await User.create({
      name: 'Test User 2',
      email: 'test2@example.com',
      handle: 'testuser2',
      password: 'hashedpassword123'
    });

    // Create RSVP for second user as "interested"
    await EventRSVP.create({
      event: testEvent._id,
      user: user2._id,
      status: 'interested'
    });

    // User 1 should see "attending"
    const result1 = await eventService.getEvent(testEvent._id.toString(), testUser._id.toString());
    expect(result1).toHaveProperty('userRSVP');
    expect(result1.userRSVP).toBe('attending');

    // User 2 should see "interested"
    const result2 = await eventService.getEvent(testEvent._id.toString(), user2._id.toString());
    expect(result2).toHaveProperty('userRSVP');
    expect(result2.userRSVP).toBe('interested');

    // Clean up
    await User.deleteOne({ _id: user2._id });
  });
});
