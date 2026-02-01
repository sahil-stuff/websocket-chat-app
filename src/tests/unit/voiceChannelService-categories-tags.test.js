/**
 * Voice Channel Service - Categories and Tags Unit Tests
 * 
 * Tests the service layer validation for categories and tags
 * without requiring API calls or authentication
 */

const voiceChannelService = require('../../services/voiceChannelService');
const { VoiceChannel, User } = require('../../models');

let testUserId;

// Create test user before all tests
beforeAll(async () => {
  const testUser = await User.create({
    name: 'Test User Categories',
    handle: 'testuser_categories',
    email: 'testcategories@example.com',
    password: 'hashedpassword',
    dateOfBirth: new Date('1990-01-01')
  });
  testUserId = testUser._id;
});

describe('Voice Channel Categories', () => {
  const validCategories = ['Gaming', 'Study', 'Music', 'Social', 'Work', 'Other'];
  
  test.each(validCategories)('should create channel with category: %s', async (category) => {
    const channelData = {
      name: `${category} Channel`,
      description: `Test ${category} channel`,
      category,
      tags: ['test']
    };
    
    const channel = await voiceChannelService.createVoiceChannel(testUserId, channelData);
    
    expect(channel).toBeDefined();
    expect(channel.category).toBe(category);
    expect(channel.name).toBe(channelData.name);
  });
  
  test('should default to "Other" when category is undefined', async () => {
    const channelData = {
      name: 'No Category Channel',
      description: 'Channel without category',
      tags: ['test']
    };
    
    const channel = await voiceChannelService.createVoiceChannel(testUserId, channelData);
    
    expect(channel).toBeDefined();
    expect(channel.category).toBe('Other');
  });
  
  test('should reject invalid category', async () => {
    const channelData = {
      name: 'Invalid Category Channel',
      description: 'Channel with invalid category',
      category: 'InvalidCategory',
      tags: ['test']
    };
    
    await expect(
      voiceChannelService.createVoiceChannel(testUserId, channelData)
    ).rejects.toThrow('Invalid category');
  });
  
  test('should validate category is in enum list', async () => {
    const channelData = {
      name: 'Random Category Channel',
      description: 'Channel with random category',
      category: 'RandomStuff',
      tags: ['test']
    };
    
    await expect(
      voiceChannelService.createVoiceChannel(testUserId, channelData)
    ).rejects.toThrow();
  });
});

describe('Voice Channel Tags', () => {
  test('should create channel with no tags', async () => {
    const channelData = {
      name: 'No Tags Channel',
      description: 'Channel without tags',
      category: 'Gaming',
      tags: []
    };
    
    const channel = await voiceChannelService.createVoiceChannel(testUserId, channelData);
    
    expect(channel).toBeDefined();
    expect(channel.tags).toEqual([]);
  });
  
  test('should create channel with single tag', async () => {
    const channelData = {
      name: 'Single Tag Channel',
      description: 'Channel with one tag',
      category: 'Study',
      tags: ['coding']
    };
    
    const channel = await voiceChannelService.createVoiceChannel(testUserId, channelData);
    
    expect(channel).toBeDefined();
    expect(channel.tags).toHaveLength(1);
    expect(channel.tags[0]).toBe('coding');
  });
  
  test('should create channel with multiple tags', async () => {
    const channelData = {
      name: 'Multiple Tags Channel',
      description: 'Channel with multiple tags',
      category: 'Music',
      tags: ['jazz', 'blues', 'soul', 'funk']
    };
    
    const channel = await voiceChannelService.createVoiceChannel(testUserId, channelData);
    
    expect(channel).toBeDefined();
    expect(channel.tags).toHaveLength(4);
    expect(channel.tags).toEqual(['jazz', 'blues', 'soul', 'funk']);
  });
  
  test('should convert tags to lowercase', async () => {
    const channelData = {
      name: 'Uppercase Tags Channel',
      description: 'Tags should be lowercase',
      category: 'Gaming',
      tags: ['FORTNITE', 'VALORANT', 'APEX']
    };
    
    const channel = await voiceChannelService.createVoiceChannel(testUserId, channelData);
    
    expect(channel).toBeDefined();
    expect(channel.tags).toEqual(['fortnite', 'valorant', 'apex']);
    expect(channel.tags.every(tag => tag === tag.toLowerCase())).toBe(true);
  });
  
  test('should convert mixed case tags to lowercase', async () => {
    const channelData = {
      name: 'Mixed Case Tags Channel',
      description: 'Mixed case tags',
      category: 'Study',
      tags: ['JavaScript', 'Python', 'React', 'NodeJS']
    };
    
    const channel = await voiceChannelService.createVoiceChannel(testUserId, channelData);
    
    expect(channel).toBeDefined();
    expect(channel.tags).toEqual(['javascript', 'python', 'react', 'nodejs']);
  });
  
  test('should trim whitespace from tags', async () => {
    const channelData = {
      name: 'Whitespace Tags Channel',
      description: 'Tags with whitespace',
      category: 'Social',
      tags: ['  spaced  ', ' trimmed ', 'normal', '  extra  ']
    };
    
    const channel = await voiceChannelService.createVoiceChannel(testUserId, channelData);
    
    expect(channel).toBeDefined();
    expect(channel.tags).toEqual(['spaced', 'trimmed', 'normal', 'extra']);
    expect(channel.tags.every(tag => tag === tag.trim())).toBe(true);
  });
  
  test('should handle tags with both uppercase and whitespace', async () => {
    const channelData = {
      name: 'Complex Tags Channel',
      description: 'Tags with uppercase and whitespace',
      category: 'Work',
      tags: ['  MEETING  ', ' StandUp ', 'PLANNING', '  review  ']
    };
    
    const channel = await voiceChannelService.createVoiceChannel(testUserId, channelData);
    
    expect(channel).toBeDefined();
    expect(channel.tags).toEqual(['meeting', 'standup', 'planning', 'review']);
  });
  
  test('should filter out empty tags', async () => {
    const channelData = {
      name: 'Empty Tags Channel',
      description: 'Some tags are empty',
      category: 'Gaming',
      tags: ['valid', '', '  ', 'another', null, undefined, 'last']
    };
    
    const channel = await voiceChannelService.createVoiceChannel(testUserId, channelData);
    
    expect(channel).toBeDefined();
    expect(channel.tags).toEqual(['valid', 'another', 'last']);
  });
  
  test('should handle undefined tags', async () => {
    const channelData = {
      name: 'Undefined Tags Channel',
      description: 'Tags field is undefined',
      category: 'Music'
      // tags is undefined
    };
    
    const channel = await voiceChannelService.createVoiceChannel(testUserId, channelData);
    
    expect(channel).toBeDefined();
    expect(channel.tags).toEqual([]);
  });
  
  test('should handle null tags', async () => {
    const channelData = {
      name: 'Null Tags Channel',
      description: 'Tags field is null',
      category: 'Social',
      tags: null
    };
    
    const channel = await voiceChannelService.createVoiceChannel(testUserId, channelData);
    
    expect(channel).toBeDefined();
    expect(channel.tags).toEqual([]);
  });
});

describe('Voice Channel Categories and Tags Combined', () => {
  test('should create Gaming channel with gaming tags', async () => {
    const channelData = {
      name: 'FPS Gaming',
      description: 'Competitive FPS games',
      category: 'Gaming',
      tags: ['fps', 'competitive', 'valorant']
    };
    
    const channel = await voiceChannelService.createVoiceChannel(testUserId, channelData);
    
    expect(channel.category).toBe('Gaming');
    expect(channel.tags).toEqual(['fps', 'competitive', 'valorant']);
  });
  
  test('should create Study channel with study tags', async () => {
    const channelData = {
      name: 'Math Study Group',
      description: 'Study math together',
      category: 'Study',
      tags: ['math', 'homework', 'calculus']
    };
    
    const channel = await voiceChannelService.createVoiceChannel(testUserId, channelData);
    
    expect(channel.category).toBe('Study');
    expect(channel.tags).toEqual(['math', 'homework', 'calculus']);
  });
  
  test('should create Music channel with music tags', async () => {
    const channelData = {
      name: 'Jazz Lounge',
      description: 'Chill jazz music',
      category: 'Music',
      tags: ['jazz', 'chill', 'instrumental']
    };
    
    const channel = await voiceChannelService.createVoiceChannel(testUserId, channelData);
    
    expect(channel.category).toBe('Music');
    expect(channel.tags).toEqual(['jazz', 'chill', 'instrumental']);
  });
  
  test('should create channel with all validations applied', async () => {
    const channelData = {
      name: 'Complex Channel',
      description: 'Testing all validations',
      category: 'Work',
      tags: ['  MEETING  ', 'StandUp', '', 'planning', null, '  REVIEW  ']
    };
    
    const channel = await voiceChannelService.createVoiceChannel(testUserId, channelData);
    
    expect(channel.category).toBe('Work');
    expect(channel.tags).toEqual(['meeting', 'standup', 'planning', 'review']);
    expect(channel.participants).toHaveLength(1);
    expect(channel.uniqueCode).toHaveLength(8);
    expect(channel.name).toBe('Complex Channel');
    expect(channel.description).toBe('Testing all validations');
  });
});

describe('Voice Channel Required Fields', () => {
  test('should require channel name', async () => {
    const channelData = {
      description: 'No name provided',
      category: 'Gaming',
      tags: ['test']
    };
    
    await expect(
      voiceChannelService.createVoiceChannel(testUserId, channelData)
    ).rejects.toThrow('Channel name is required');
  });
  
  test('should reject empty channel name', async () => {
    const channelData = {
      name: '   ',
      description: 'Empty name',
      category: 'Gaming',
      tags: ['test']
    };
    
    await expect(
      voiceChannelService.createVoiceChannel(testUserId, channelData)
    ).rejects.toThrow('Channel name is required');
  });
  
  test('should create channel with only required fields', async () => {
    const channelData = {
      name: 'Minimal Channel'
    };
    
    const channel = await voiceChannelService.createVoiceChannel(testUserId, channelData);
    
    expect(channel).toBeDefined();
    expect(channel.name).toBe('Minimal Channel');
    expect(channel.category).toBe('Other'); // Default
    expect(channel.tags).toEqual([]);
    expect(channel.description).toBe('');
  });
});
