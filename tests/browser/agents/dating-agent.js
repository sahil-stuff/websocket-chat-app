/**
 * Dating & Discovery Agent
 * Tests dating profiles, swipe functionality, matching, and discovery features
 */

const BaseAgent = require('./base-agent');
const config = require('../config/test-config');
const logger = require('../utils/logger');

class DatingAgent extends BaseAgent {
  constructor() {
    super('DatingAgent');
  }

  async run() {
    logger.section(`[${this.name}] Starting Dating & Discovery Tests`);
    
    const tests = [
      () => this.testDatingLanding(),
      () => this.testCreateDatingProfile(),
      () => this.testDatingProfileSettings(),
      () => this.testViewOwnDatingProfile(),
      () => this.testDiscoveryFeed(),
      () => this.testSwipeRight(),
      () => this.testSwipeLeft(),
      () => this.testSuperLike(),
      () => this.testMatchNotification(),
      () => this.testViewMatches(),
      () => this.testChatWithMatch(),
      () => this.testViewDatingLikes(),
      () => this.testViewDatingProfile(),
      () => this.testProfilePreferences(),
      () => this.testLocationBasedDiscovery(),
      () => this.testProfileVisibility(),
      () => this.testUnmatch(),
    ];
    
    for (const test of tests) {
      await test();
      await this.sleep(1000);
    }
    
    logger.section(`[${this.name}] Dating & Discovery Tests Complete`);
    return this.getSummary();
  }

  async testDatingLanding() {
    await this.runTest('Dating landing page', async () => {
      await this.login(config.testUsers.user1.email, config.testUsers.user1.password);
      await this.sleep(2000);
      
      await this.navigateTo('/dating');
      await this.sleep(2000);
      await this.takeScreenshot('dating-landing');
      
      const hasLanding = await this.elementExists('[data-testid="dating-landing"]') ||
                        await this.elementExists('[class*="dating-landing"]');
      
      if (!hasLanding) {
        logger.warn(`[${this.name}] Dating landing page not found`);
      }
      
      logger.info(`[${this.name}] Dating landing test completed`);
    });
  }

  async testCreateDatingProfile() {
    await this.runTest('Create dating profile', async () => {
      await this.navigateTo('/dating/create');
      await this.sleep(2000);
      await this.takeScreenshot('create-dating-profile');
      
      const nameInput = await this.page.$('input[name="name"]');
      if (nameInput) {
        await nameInput.type('Test User');
      }
      
      const ageInput = await this.page.$('input[name="age"]');
      if (ageInput) {
        await ageInput.type('25');
      }
      
      const bioInput = await this.page.$('textarea[name="bio"]');
      if (bioInput) {
        await bioInput.type('Test bio for dating profile');
      }
      
      const genderSelect = await this.page.$('select[name="gender"]');
      if (genderSelect) {
        await genderSelect.select('male');
      }
      
      await this.takeScreenshot('dating-profile-filled');
      
      const submitButton = await this.page.$('button[type="submit"]') ||
                          await this.findButtonByText('Create Profile');
      
      if (submitButton) {
        await submitButton.click();
        await this.sleep(3000);
        await this.takeScreenshot('dating-profile-created');
      }
      
      logger.info(`[${this.name}] Create dating profile test completed`);
    });
  }

  async testDatingProfileSettings() {
    await this.runTest('Dating profile settings', async () => {
      await this.navigateTo('/dating/settings');
      await this.sleep(2000);
      await this.takeScreenshot('dating-settings');
      
      const ageRangeMin = await this.page.$('input[name="ageRangeMin"]');
      if (ageRangeMin) {
        await ageRangeMin.click({ clickCount: 3 });
        await ageRangeMin.type('21');
      }
      
      const ageRangeMax = await this.page.$('input[name="ageRangeMax"]');
      if (ageRangeMax) {
        await ageRangeMax.click({ clickCount: 3 });
        await ageRangeMax.type('35');
      }
      
      const distanceInput = await this.page.$('input[name="maxDistance"]');
      if (distanceInput) {
        await distanceInput.click({ clickCount: 3 });
        await distanceInput.type('50');
      }
      
      await this.takeScreenshot('dating-settings-updated');
      
      const saveButton = await this.findButtonByText('Save');
      if (saveButton) {
        await saveButton.click();
        await this.sleep(2000);
      }
      
      logger.info(`[${this.name}] Dating profile settings test completed`);
    });
  }

  async testViewOwnDatingProfile() {
    await this.runTest('View own dating profile', async () => {
      await this.navigateTo('/dating/profile');
      await this.sleep(2000);
      await this.takeScreenshot('own-dating-profile');
      
      const hasProfile = await this.elementExists('[data-testid="dating-profile"]') ||
                        await this.elementExists('[class*="dating-profile"]');
      
      if (!hasProfile) {
        logger.warn(`[${this.name}] Dating profile not found`);
      }
      
      logger.info(`[${this.name}] View own dating profile test completed`);
    });
  }

  async testDiscoveryFeed() {
    await this.runTest('Discovery feed', async () => {
      await this.navigateTo('/dating/discover');
      await this.sleep(2000);
      await this.takeScreenshot('discovery-feed');
      
      const hasCards = await this.elementExists('[data-testid="profile-card"]') ||
                      await this.elementExists('[class*="swipe-card"]');
      
      if (!hasCards) {
        logger.warn(`[${this.name}] No profile cards found in discovery`);
      }
      
      logger.info(`[${this.name}] Discovery feed test completed`);
    });
  }

  async testSwipeRight() {
    await this.runTest('Swipe right (like)', async () => {
      const likeButton = await this.page.$('[data-testid="like-button"]') ||
                        await this.page.$('button[aria-label*="like"]') ||
                        await this.page.$('[class*="like-button"]');
      
      if (likeButton) {
        await likeButton.click();
        await this.sleep(1000);
        await this.takeScreenshot('swiped-right');
      } else {
        // Try swipe gesture
        const card = await this.page.$('[data-testid="profile-card"]');
        if (card) {
          const box = await card.boundingBox();
          await this.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
          await this.page.mouse.down();
          await this.page.mouse.move(box.x + box.width + 100, box.y + box.height / 2);
          await this.page.mouse.up();
          await this.sleep(1000);
          await this.takeScreenshot('swiped-right-gesture');
        }
      }
      
      logger.info(`[${this.name}] Swipe right test completed`);
    });
  }

  async testSwipeLeft() {
    await this.runTest('Swipe left (pass)', async () => {
      const passButton = await this.page.$('[data-testid="pass-button"]') ||
                        await this.page.$('button[aria-label*="pass"]') ||
                        await this.page.$('[class*="pass-button"]');
      
      if (passButton) {
        await passButton.click();
        await this.sleep(1000);
        await this.takeScreenshot('swiped-left');
      } else {
        // Try swipe gesture
        const card = await this.page.$('[data-testid="profile-card"]');
        if (card) {
          const box = await card.boundingBox();
          await this.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
          await this.page.mouse.down();
          await this.page.mouse.move(box.x - 100, box.y + box.height / 2);
          await this.page.mouse.up();
          await this.sleep(1000);
          await this.takeScreenshot('swiped-left-gesture');
        }
      }
      
      logger.info(`[${this.name}] Swipe left test completed`);
    });
  }

  async testSuperLike() {
    await this.runTest('Super like', async () => {
      const superLikeButton = await this.page.$('[data-testid="super-like-button"]') ||
                             await this.page.$('button[aria-label*="super like"]');
      
      if (superLikeButton) {
        await superLikeButton.click();
        await this.sleep(1000);
        await this.takeScreenshot('super-liked');
      }
      
      logger.info(`[${this.name}] Super like test completed`);
    });
  }

  async testMatchNotification() {
    await this.runTest('Match notification', async () => {
      // Check for match modal/notification
      const matchModal = await this.page.$('[data-testid="match-modal"]') ||
                        await this.page.$('[class*="match-modal"]');
      
      if (matchModal) {
        await this.takeScreenshot('match-notification');
        
        const closeButton = await this.findButtonByText('Close') ||
                           await this.page.$('[data-testid="close-match-modal"]');
        
        if (closeButton) {
          await closeButton.click();
          await this.sleep(500);
        }
      }
      
      logger.info(`[${this.name}] Match notification test completed`);
    });
  }

  async testViewMatches() {
    await this.runTest('View matches', async () => {
      await this.navigateTo('/dating/matches');
      await this.sleep(2000);
      await this.takeScreenshot('matches-page');
      
      const hasMatches = await this.elementExists('[data-testid="match-list"]') ||
                        await this.elementExists('[class*="match-card"]');
      
      if (hasMatches) {
        logger.info(`[${this.name}] Matches found`);
      }
      
      logger.info(`[${this.name}] View matches test completed`);
    });
  }

  async testChatWithMatch() {
    await this.runTest('Chat with match', async () => {
      const matchItems = await this.page.$$('[data-testid="match-item"]') ||
                        await this.page.$$('[class*="match-card"]');
      
      if (matchItems.length > 0) {
        await matchItems[0].click();
        await this.sleep(2000);
        await this.takeScreenshot('match-chat');
        
        const messageInput = await this.page.$('input[placeholder*="message"]') ||
                            await this.page.$('textarea[placeholder*="message"]');
        
        if (messageInput) {
          await messageInput.type('Hey! Nice to match with you!');
          await this.page.keyboard.press('Enter');
          await this.sleep(1000);
          await this.takeScreenshot('match-message-sent');
        }
      }
      
      logger.info(`[${this.name}] Chat with match test completed`);
    });
  }

  async testViewDatingLikes() {
    await this.runTest('View dating likes', async () => {
      await this.navigateTo('/dating/likes');
      await this.sleep(2000);
      await this.takeScreenshot('dating-likes');
      
      const hasLikes = await this.elementExists('[data-testid="likes-list"]') ||
                      await this.elementExists('[class*="like-card"]');
      
      if (hasLikes) {
        logger.info(`[${this.name}] Likes found`);
      }
      
      logger.info(`[${this.name}] View dating likes test completed`);
    });
  }

  async testViewDatingProfile() {
    await this.runTest('View dating profile', async () => {
      const profileItems = await this.page.$$('[data-testid="profile-item"]');
      
      if (profileItems.length > 0) {
        const profileId = await profileItems[0].evaluate(el => el.dataset.profileId);
        
        if (profileId) {
          await this.navigateTo(`/dating/profile/${profileId}`);
          await this.sleep(2000);
          await this.takeScreenshot('dating-profile-view');
        }
      }
      
      logger.info(`[${this.name}] View dating profile test completed`);
    });
  }

  async testProfilePreferences() {
    await this.runTest('Profile preferences', async () => {
      await this.navigateTo('/dating/settings');
      await this.sleep(2000);
      
      const preferencesSection = await this.page.$('[data-testid="preferences"]');
      
      if (preferencesSection) {
        await this.takeScreenshot('profile-preferences');
        
        const interestedInSelect = await this.page.$('select[name="interestedIn"]');
        if (interestedInSelect) {
          await interestedInSelect.select('everyone');
          await this.sleep(500);
        }
      }
      
      logger.info(`[${this.name}] Profile preferences test completed`);
    });
  }

  async testLocationBasedDiscovery() {
    await this.runTest('Location-based discovery', async () => {
      await this.navigateTo('/dating/discover');
      await this.sleep(2000);
      
      // Check if location is being used
      const locationIndicator = await this.page.$('[data-testid="location-indicator"]') ||
                               await this.page.$('[class*="location"]');
      
      if (locationIndicator) {
        await this.takeScreenshot('location-based-discovery');
      }
      
      logger.info(`[${this.name}] Location-based discovery test completed`);
    });
  }

  async testProfileVisibility() {
    await this.runTest('Profile visibility', async () => {
      await this.navigateTo('/dating/settings');
      await this.sleep(2000);
      
      const visibilityToggle = await this.page.$('[data-testid="visibility-toggle"]') ||
                              await this.page.$('input[name="visible"]');
      
      if (visibilityToggle) {
        await visibilityToggle.click();
        await this.sleep(1000);
        await this.takeScreenshot('visibility-toggled');
      }
      
      logger.info(`[${this.name}] Profile visibility test completed`);
    });
  }

  async testUnmatch() {
    await this.runTest('Unmatch', async () => {
      await this.navigateTo('/dating/matches');
      await this.sleep(2000);
      
      const unmatchButton = await this.page.$('[data-testid="unmatch"]') ||
                           await this.findButtonByText('Unmatch');
      
      if (unmatchButton) {
        await unmatchButton.click();
        await this.sleep(500);
        
        const confirmButton = await this.findButtonByText('Confirm') ||
                             await this.findButtonByText('Yes');
        
        if (confirmButton) {
          await confirmButton.click();
          await this.sleep(1000);
          await this.takeScreenshot('unmatched');
        }
      }
      
      logger.info(`[${this.name}] Unmatch test completed`);
    });
  }
}

module.exports = DatingAgent;
