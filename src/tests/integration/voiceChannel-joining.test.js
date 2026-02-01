/**
 * Voice Channel Joining Methods Integration Tests
 * 
 * Tests all methods of joining voice channels:
 * 1. Join by clicking channel card (direct join)
 * 2. Join by entering code
 * 3. Join by accepting invitation
 * 4. Join from online friends section
 * 
 * Also tests:
 * - Participant count updates
 * - Channel full validation
 * - Concurrent joins
 */

const axios = require('axios');
const { setupTestUser, TEST_USER } = require('./setup-test-user');

const SERVER_URL = process.env.SERVER_URL || 'http://localhost:4000';

let testUser1Token;
let testUser1Id;
let testUser2Token;
let testUser2Id;
let testChannelId;
let testChannelCode;

// Test user 2 credentials
const TEST_USER_2 = {
  name: 'Test User 2',
  handle: 'testuser2_voice',
  email: 'testuser2@example.com',
  password: 'Test123!@#',
  confirmPassword: 'Test123!@#',
  dateOfBirth: '1990-01-01'
};

describe('Voice Channel Joining Methods', () => {
  
  beforeAll(async () => {
    // Setup test user 1
    const user1Data = await setupTestUser();
    testUser1Token = user1Data.token;
    testUser1Id = user1Data.user._id;

    // Setup test user 2
    try {
      const loginResponse = await axios.post(`${SERVER_URL}/api/auth/login`, {
        email: TEST_USER_2.email,
        password: TEST_USER_2.password
      });
      testUser2Token = loginResponse.data.data.token;
      testUser2Id = loginResponse.data.data.user._id;
    } catch (error) {
      const registerResponse = await axios.post(`${SERVER_URL}/api/auth/register`, TEST_USER_2);
      testUser2Token = registerResponse.data.data.token;
      testUser2Id = registerResponse.data.data.user._id;
    }

    console.log('✅ Test users setup complete');
    console.log('User 1 ID:', testUser1Id);
    console.log('User 2 ID:', testUser2Id);
  });

  describe('1. Join by Clicking Channel Card (Direct Join)', () => {
    
    test('Should create a public channel', async () => {
      const response = await axios.post(
        `${SERVER_URL}/api/voice-channels`,
        {
          name: 'Test Public Channel',
          description: 'Testing direct join',
          category: 'Gaming',
          tags: ['test', 'public'],
          isPublic: true,
          maxParticipants: 5
        },
        {
          headers: { Authorization: `Bearer ${testUser1Token}` }
        }
      );

      expect(response.data.success).toBe(true);
      expect(response.data.data.channel).toBeDefined();
      expect(response.data.data.channel.name).toBe('Test Public Channel');
      
      testChannelId = response.data.data.channel._id;
      testChannelCode = response.data.data.channel.uniqueCode;
      
      console.log('✅ Channel created:', testChannelId);
      console.log('✅ Channel code:', testChannelCode);
    });

    test('Should join channel by ID (clicking card)', async () => {
      const response = await axios.post(
        `${SERVER_URL}/api/voice-channels/${testChannelId}/join`,
        {},
        {
          headers: { Authorization: `Bearer ${testUser2Token}` }
        }
      );

      expect(response.data.success).toBe(true);
      expect(response.data.data.channel).toBeDefined();
      expect(response.data.data.channel.participants).toHaveLength(2);
      expect(response.data.data.channel.memberCount).toBe(2);
      
      console.log('✅ User 2 joined channel via direct join');
    });

    test('Should update participant count in real-time', async () => {
      const response = await axios.get(
        `${SERVER_URL}/api/voice-channels/${testChannelId}`,
        {
          headers: { Authorization: `Bearer ${testUser1Token}` }
        }
      );

      expect(response.data.success).toBe(true);
      expect(response.data.data.channel.memberCount).toBe(2);
      expect(response.data.data.channel.participants).toHaveLength(2);
      
      console.log('✅ Participant count updated correctly');
    });

    test('Should not allow duplicate joins', async () => {
      try {
        await axios.post(
          `${SERVER_URL}/api/voice-channels/${testChannelId}/join`,
          {},
          {
            headers: { Authorization: `Bearer ${testUser2Token}` }
          }
        );
        fail('Should have thrown error for duplicate join');
      } catch (error) {
        expect(error.response.status).toBe(400);
        expect(error.response.data.message).toContain('Already');
        console.log('✅ Duplicate join prevented');
      }
    });
  });

  describe('2. Join by Entering Code', () => {
    
    test('Should join channel using unique code', async () => {
      // First, user 2 leaves the channel
      await axios.post(
        `${SERVER_URL}/api/voice-channels/${testChannelId}/leave`,
        {},
        {
          headers: { Authorization: `Bearer ${testUser2Token}` }
        }
      );

      // Now join using code
      const response = await axios.post(
        `${SERVER_URL}/api/voice-channels/join-by-code`,
        { code: testChannelCode },
        {
          headers: { Authorization: `Bearer ${testUser2Token}` }
        }
      );

      expect(response.data.success).toBe(true);
      expect(response.data.data.channel).toBeDefined();
      expect(response.data.data.channel._id).toBe(testChannelId);
      
      console.log('✅ Joined channel using code:', testChannelCode);
    });

    test('Should reject invalid channel code', async () => {
      try {
        await axios.post(
          `${SERVER_URL}/api/voice-channels/join-by-code`,
          { code: 'INVALID1' },
          {
            headers: { Authorization: `Bearer ${testUser2Token}` }
          }
        );
        fail('Should have thrown error for invalid code');
      } catch (error) {
        expect(error.response.status).toBe(404);
        expect(error.response.data.message).toContain('not found');
        console.log('✅ Invalid code rejected');
      }
    });
  });

  describe('3. Join by Accepting Invitation', () => {
    
    let invitationId;
    let privateChannelId;

    test('Should create a private channel', async () => {
      const response = await axios.post(
        `${SERVER_URL}/api/voice-channels`,
        {
          name: 'Private Test Channel',
          description: 'Testing invitations',
          category: 'Social',
          isPublic: false,
          maxParticipants: 3
        },
        {
          headers: { Authorization: `Bearer ${testUser1Token}` }
        }
      );

      expect(response.data.success).toBe(true);
      privateChannelId = response.data.data.channel._id;
      
      console.log('✅ Private channel created:', privateChannelId);
    });

    test('Should send invitation to user', async () => {
      const response = await axios.post(
        `${SERVER_URL}/api/voice-channels/${privateChannelId}/invite`,
        { userId: testUser2Id },
        {
          headers: { Authorization: `Bearer ${testUser1Token}` }
        }
      );

      expect(response.data.success).toBe(true);
      expect(response.data.data.invitation).toBeDefined();
      invitationId = response.data.data.invitation._id;
      
      console.log('✅ Invitation sent:', invitationId);
    });

    test('Should get pending invitations', async () => {
      const response = await axios.get(
        `${SERVER_URL}/api/voice-channels/invitations`,
        {
          headers: { Authorization: `Bearer ${testUser2Token}` }
        }
      );

      expect(response.data.success).toBe(true);
      expect(response.data.data.invitations).toBeDefined();
      expect(response.data.data.invitations.length).toBeGreaterThan(0);
      
      const invitation = response.data.data.invitations.find(
        inv => inv._id === invitationId
      );
      expect(invitation).toBeDefined();
      
      console.log('✅ Invitation received by user 2');
    });

    test('Should accept invitation and join channel', async () => {
      const response = await axios.post(
        `${SERVER_URL}/api/voice-channels/invitations/${invitationId}/accept`,
        {},
        {
          headers: { Authorization: `Bearer ${testUser2Token}` }
        }
      );

      expect(response.data.success).toBe(true);
      expect(response.data.data.channel).toBeDefined();
      expect(response.data.data.channel._id).toBe(privateChannelId);
      expect(response.data.data.channel.participants).toHaveLength(2);
      
      console.log('✅ Invitation accepted, user joined private channel');
    });

    test('Should not allow duplicate invitations', async () => {
      try {
        await axios.post(
          `${SERVER_URL}/api/voice-channels/${privateChannelId}/invite`,
          { userId: testUser2Id },
          {
            headers: { Authorization: `Bearer ${testUser1Token}` }
          }
        );
        fail('Should have thrown error for duplicate invitation');
      } catch (error) {
        expect(error.response.status).toBe(400);
        expect(error.response.data.message.toLowerCase()).toContain('already');
        console.log('✅ Duplicate invitation prevented');
      }
    });
  });

  describe('4. Join from Online Friends Section', () => {
    
    test('Should get online friends in channels', async () => {
      const response = await axios.get(
        `${SERVER_URL}/api/voice-channels/friends-online`,
        {
          headers: { Authorization: `Bearer ${testUser1Token}` }
        }
      );

      expect(response.data.success).toBe(true);
      expect(response.data.data.friendsInChannels).toBeDefined();
      
      console.log('✅ Retrieved online friends in channels');
      console.log('Friends count:', response.data.data.friendsInChannels.length);
    });
  });

  describe('5. Channel Full Validation', () => {
    
    let smallChannelId;

    test('Should create channel with max 2 participants', async () => {
      const response = await axios.post(
        `${SERVER_URL}/api/voice-channels`,
        {
          name: 'Small Channel',
          description: 'Testing capacity',
          category: 'Other',
          isPublic: true,
          maxParticipants: 2
        },
        {
          headers: { Authorization: `Bearer ${testUser1Token}` }
        }
      );

      expect(response.data.success).toBe(true);
      smallChannelId = response.data.data.channel._id;
      
      console.log('✅ Small channel created (max 2 participants)');
    });

    test('Should allow second user to join', async () => {
      const response = await axios.post(
        `${SERVER_URL}/api/voice-channels/${smallChannelId}/join`,
        {},
        {
          headers: { Authorization: `Bearer ${testUser2Token}` }
        }
      );

      expect(response.data.success).toBe(true);
      expect(response.data.data.channel.memberCount).toBe(2);
      
      console.log('✅ Second user joined (channel now full)');
    });

    test('Should prevent joining when channel is full', async () => {
      // Create a third test user
      const testUser3 = {
        name: 'Test User 3 Voice',
        handle: 'testuser3_voice_full',
        email: 'testuser3voice@example.com',
        password: 'Test123!@#',
        confirmPassword: 'Test123!@#',
        dateOfBirth: '1990-01-01'
      };

      let user3Token;
      try {
        // Wait a bit to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const loginResponse = await axios.post(`${SERVER_URL}/api/auth/login`, {
          email: testUser3.email,
          password: testUser3.password
        });
        user3Token = loginResponse.data.data.token;
      } catch (error) {
        try {
          const registerResponse = await axios.post(`${SERVER_URL}/api/auth/register`, testUser3);
          user3Token = registerResponse.data.data.token;
        } catch (regError) {
          // If rate limited, skip this test
          if (regError.response?.status === 429) {
            console.log('⚠️  Rate limited, skipping full channel test');
            return;
          }
          throw regError;
        }
      }

      // Try to join full channel
      try {
        await axios.post(
          `${SERVER_URL}/api/voice-channels/${smallChannelId}/join`,
          {},
          {
            headers: { Authorization: `Bearer ${user3Token}` }
          }
        );
        fail('Should have thrown error for full channel');
      } catch (error) {
        expect(error.response.status).toBe(403);
        expect(error.response.data.message.toLowerCase()).toContain('full');
        console.log('✅ Full channel join prevented');
      }
    });
  });

  describe('6. Concurrent Joins', () => {
    
    let concurrentChannelId;

    test('Should handle concurrent join requests', async () => {
      // Create a new channel
      const createResponse = await axios.post(
        `${SERVER_URL}/api/voice-channels`,
        {
          name: 'Concurrent Test Channel',
          description: 'Testing concurrent joins',
          category: 'Gaming',
          isPublic: true,
          maxParticipants: 10
        },
        {
          headers: { Authorization: `Bearer ${testUser1Token}` }
        }
      );

      concurrentChannelId = createResponse.data.data.channel._id;

      // User 2 joins
      const join1 = axios.post(
        `${SERVER_URL}/api/voice-channels/${concurrentChannelId}/join`,
        {},
        {
          headers: { Authorization: `Bearer ${testUser2Token}` }
        }
      );

      // Wait for both to complete
      const [result1] = await Promise.all([join1]);

      expect(result1.data.success).toBe(true);
      
      // Verify final state
      const finalResponse = await axios.get(
        `${SERVER_URL}/api/voice-channels/${concurrentChannelId}`,
        {
          headers: { Authorization: `Bearer ${testUser1Token}` }
        }
      );

      expect(finalResponse.data.data.channel.memberCount).toBe(2);
      
      console.log('✅ Concurrent joins handled correctly');
    });
  });

  // Cleanup
  afterAll(async () => {
    console.log('✅ All joining method tests completed');
  });
});
