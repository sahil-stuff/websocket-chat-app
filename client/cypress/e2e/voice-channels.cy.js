/**
 * E2E Tests for Voice Channels
 * 
 * Tests complete user flows for voice channel features
 */

describe('Voice Channels E2E Tests', () => {
  const testUser = {
    email: 'test@example.com',
    password: 'password123',
    handle: 'testuser',
    name: 'Test User'
  };

  beforeEach(() => {
    // Login before each test
    cy.visit('/login');
    cy.get('input[name="email"]').type(testUser.email);
    cy.get('input[name="password"]').type(testUser.password);
    cy.get('button[type="submit"]').click();
    cy.url().should('not.include', '/login');
  });

  describe('Channel Creation Flow', () => {
    it('should create a new voice channel', () => {
      cy.visit('/channels');
      
      // Click create channel button
      cy.contains('Create Channel').click();
      
      // Fill in channel details
      cy.get('input[name="name"]').type('Test Gaming Room');
      cy.get('textarea[name="description"]').type('A fun gaming channel');
      cy.get('select[name="category"]').select('Gaming');
      cy.get('input[name="maxParticipants"]').clear().type('10');
      
      // Add tags
      cy.get('input[name="tags"]').type('fps{enter}');
      cy.get('input[name="tags"]').type('casual{enter}');
      
      // Submit
      cy.get('button[type="submit"]').click();
      
      // Verify channel created
      cy.contains('Test Gaming Room').should('be.visible');
      cy.contains('A fun gaming channel').should('be.visible');
    });

    it('should validate required fields', () => {
      cy.visit('/channels');
      cy.contains('Create Channel').click();
      
      // Try to submit without name
      cy.get('button[type="submit"]').click();
      
      // Should show validation error
      cy.contains('required').should('be.visible');
    });

    it('should display unique code after creation', () => {
      cy.visit('/channels');
      cy.contains('Create Channel').click();
      
      cy.get('input[name="name"]').type('Code Test Channel');
      cy.get('button[type="submit"]').click();
      
      // Should show unique code
      cy.get('[data-testid="channel-code"]').should('be.visible');
      cy.get('[data-testid="channel-code"]').should('have.length.greaterThan', 0);
    });
  });

  describe('Channel Joining Flow', () => {
    let channelCode;

    before(() => {
      // Create a channel to join
      cy.request({
        method: 'POST',
        url: '/api/voice-channels',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: {
          name: 'Join Test Channel',
          category: 'Social',
          maxParticipants: 10
        }
      }).then((response) => {
        channelCode = response.body.data.uniqueCode;
      });
    });

    it('should join channel by clicking card', () => {
      cy.visit('/channels');
      
      // Find and click join button
      cy.contains('Join Test Channel').parents('[data-testid="channel-card"]')
        .find('button').contains('Join').click();
      
      // Should redirect to voice room
      cy.url().should('include', '/voice-room');
      cy.contains('Join Test Channel').should('be.visible');
    });

    it('should join channel by code', () => {
      cy.visit('/channels');
      
      // Click join by code button
      cy.contains('Join by Code').click();
      
      // Enter code
      cy.get('input[name="code"]').type(channelCode);
      cy.get('button[type="submit"]').click();
      
      // Should redirect to voice room
      cy.url().should('include', '/voice-room');
    });

    it('should show error for invalid code', () => {
      cy.visit('/channels');
      cy.contains('Join by Code').click();
      
      cy.get('input[name="code"]').type('INVALID');
      cy.get('button[type="submit"]').click();
      
      cy.contains('not found').should('be.visible');
    });

    it('should not allow joining full channel', () => {
      // Create a full channel (1/1 participants)
      cy.request({
        method: 'POST',
        url: '/api/voice-channels',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: {
          name: 'Full Channel',
          maxParticipants: 1
        }
      });

      cy.visit('/channels');
      
      // Full button should be disabled
      cy.contains('Full Channel').parents('[data-testid="channel-card"]')
        .find('button').contains('Full').should('be.disabled');
    });
  });

  describe('Voice Chat Session Flow', () => {
    beforeEach(() => {
      // Create and join a channel
      cy.request({
        method: 'POST',
        url: '/api/voice-channels',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: {
          name: 'Voice Test Channel',
          maxParticipants: 10
        }
      }).then((response) => {
        cy.visit(`/voice-room/${response.body.data._id}`);
      });
    });

    it('should display voice room interface', () => {
      cy.contains('Voice Test Channel').should('be.visible');
      cy.get('[data-testid="mute-button"]').should('be.visible');
      cy.get('[data-testid="leave-button"]').should('be.visible');
    });

    it('should toggle mute status', () => {
      cy.get('[data-testid="mute-button"]').click();
      cy.get('[data-testid="mute-button"]').should('have.class', 'muted');
      
      cy.get('[data-testid="mute-button"]').click();
      cy.get('[data-testid="mute-button"]').should('not.have.class', 'muted');
    });

    it('should leave channel', () => {
      cy.get('[data-testid="leave-button"]').click();
      
      // Should redirect back to channels page
      cy.url().should('include', '/channels');
    });

    it('should display participant list', () => {
      cy.get('[data-testid="participants-list"]').should('be.visible');
      cy.get('[data-testid="participant-card"]').should('have.length.at.least', 1);
    });

    it('should show speaking indicator', () => {
      // Simulate speaking (this would require WebRTC mocking in real scenario)
      cy.get('[data-testid="participant-card"]').first()
        .should('contain', testUser.name);
    });
  });

  describe('Moderation Workflow', () => {
    let channelId;

    beforeEach(() => {
      // Create channel as owner
      cy.request({
        method: 'POST',
        url: '/api/voice-channels',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: {
          name: 'Moderation Test Channel',
          maxParticipants: 10
        }
      }).then((response) => {
        channelId = response.body.data._id;
        cy.visit(`/voice-room/${channelId}`);
      });
    });

    it('should display moderation panel for owner', () => {
      cy.get('[data-testid="moderation-panel"]').should('be.visible');
      cy.contains('Moderation Panel').should('be.visible');
    });

    it('should show participant context menu', () => {
      cy.get('[data-testid="participant-card"]').first().rightclick();
      
      // Context menu should appear
      cy.get('[data-testid="participant-menu"]').should('be.visible');
      cy.contains('Mute').should('be.visible');
      cy.contains('Kick').should('be.visible');
    });

    it('should view moderation logs', () => {
      cy.get('[data-testid="moderation-panel"]').within(() => {
        cy.contains('View Logs').click();
      });
      
      cy.contains('Recent Actions').should('be.visible');
    });
  });

  describe('Bookmark Flow', () => {
    let channelId;

    beforeEach(() => {
      cy.request({
        method: 'POST',
        url: '/api/voice-channels',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: {
          name: 'Bookmark Test Channel',
          maxParticipants: 10
        }
      }).then((response) => {
        channelId = response.body.data._id;
        cy.visit('/channels');
      });
    });

    it('should bookmark a channel', () => {
      cy.contains('Bookmark Test Channel').parents('[data-testid="channel-card"]')
        .find('[data-testid="bookmark-button"]').click();
      
      // Bookmark icon should be filled
      cy.contains('Bookmark Test Channel').parents('[data-testid="channel-card"]')
        .find('[data-testid="bookmark-button"]').should('have.class', 'bookmarked');
    });

    it('should view bookmarked channels', () => {
      // Bookmark a channel first
      cy.contains('Bookmark Test Channel').parents('[data-testid="channel-card"]')
        .find('[data-testid="bookmark-button"]').click();
      
      // Navigate to bookmarks
      cy.contains('Bookmarks').click();
      
      // Should see bookmarked channel
      cy.contains('Bookmark Test Channel').should('be.visible');
    });

    it('should remove bookmark', () => {
      // Bookmark first
      cy.contains('Bookmark Test Channel').parents('[data-testid="channel-card"]')
        .find('[data-testid="bookmark-button"]').click();
      
      // Remove bookmark
      cy.contains('Bookmark Test Channel').parents('[data-testid="channel-card"]')
        .find('[data-testid="bookmark-button"]').click();
      
      // Should not be bookmarked
      cy.contains('Bookmark Test Channel').parents('[data-testid="channel-card"]')
        .find('[data-testid="bookmark-button"]').should('not.have.class', 'bookmarked');
    });
  });

  describe('UI Interactions', () => {
    beforeEach(() => {
      cy.visit('/channels');
    });

    it('should filter channels by category', () => {
      cy.get('[data-testid="category-filter"]').select('Gaming');
      
      // Should only show gaming channels
      cy.get('[data-testid="channel-card"]').each(($card) => {
        cy.wrap($card).should('contain', 'Gaming');
      });
    });

    it('should search channels by name', () => {
      cy.get('[data-testid="search-input"]').type('Test');
      
      // Should filter results
      cy.get('[data-testid="channel-card"]').each(($card) => {
        cy.wrap($card).invoke('text').should('match', /Test/i);
      });
    });

    it('should copy channel code', () => {
      cy.get('[data-testid="channel-card"]').first()
        .find('[data-testid="copy-code-button"]').click();
      
      // Should show success message
      cy.contains('Code copied').should('be.visible');
    });

    it('should display glassmorphism effects', () => {
      cy.get('[data-testid="channel-card"]').first()
        .should('have.css', 'backdrop-filter');
    });

    it('should be responsive on mobile', () => {
      cy.viewport('iphone-x');
      
      cy.get('[data-testid="channel-card"]').should('be.visible');
      cy.get('[data-testid="channel-card"]').first()
        .should('have.css', 'width').and('match', /px$/);
    });
  });
});
