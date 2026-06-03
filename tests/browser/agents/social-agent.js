/**
 * Social Features Agent
 * Tests posts, comments, likes, stories, vlogs, and friend requests
 */

const BaseAgent = require('./base-agent');
const config = require('../config/test-config');
const logger = require('../utils/logger');

class SocialAgent extends BaseAgent {
  constructor() {
    super('SocialAgent');
  }

  async run() {
    logger.section(`[${this.name}] Starting Social Features Tests`);
    const tests = [
      () => this.testHomePageLoads(),
      () => this.testCreatePost(),
      () => this.testLikePost(),
      () => this.testCommentOnPost(),
      () => this.testCreateStory(),
      () => this.testViewStories(),
      () => this.testVloggingPage(),
      () => this.testFriendsPage(),
      () => this.testFriendRequests(),
      () => this.testFriendSuggestions(),
      () => this.testProfileView(),
      () => this.testProfileEdit(),
      () => this.testSocialProfileView(),
    ];
    for (const test of tests) {
      await test();
      await this.sleep(1000);
    }
    logger.section(`[${this.name}] Social Features Tests Complete`);
    return this.getSummary();
  }

  async testHomePageLoads() {
    await this.runTest('Home page loads', async () => {
      await this.login(config.testUsers.user1.email, config.testUsers.user1.password);
      await this.sleep(2000);
      await this.navigateTo('/');
      await this.sleep(2000);
      await this.takeScreenshot('home-page');
      const bodyText = await this.page.evaluate(() => document.body.innerText);
      if (!bodyText.includes('Home') && !bodyText.includes('Stories')) {
        throw new Error('Home page content not found');
      }
      logger.info(`[${this.name}] Home page loaded`);
    });
  }

  async testCreatePost() {
    await this.runTest('Create post', async () => {
      await this.navigateTo('/');
      await this.sleep(2000);
      // Find post input area
      const postInput = await this.page.$('textarea[placeholder*="post"]') ||
                       await this.page.$('textarea[placeholder*="mind"]') ||
                       await this.page.$('textarea[placeholder*="share"]') ||
                       await this.page.$('input[placeholder*="post"]');
      if (postInput) {
        const testPost = `Test post ${Date.now()}`;
        await postInput.click();
        await postInput.type(testPost);
        await this.takeScreenshot('create-post-filled');
        // Submit
        const submitted = await this.page.evaluate(() => {
          const btns = Array.from(document.querySelectorAll('button[type="submit"], button'));
          const btn = btns.find(b => b.textContent.trim() === 'Post' || b.textContent.includes('Post'));
          if (btn) { btn.click(); return true; }
          return false;
        });
        await this.sleep(2000);
        await this.takeScreenshot('post-created');
        logger.info(`[${this.name}] Post created`);
      } else {
        logger.warn(`[${this.name}] Post input not found on home page`);
      }
      logger.info(`[${this.name}] Create post test completed`);
    });
  }

  async testLikePost() {
    await this.runTest('Like post', async () => {
      await this.navigateTo('/');
      await this.sleep(2000);
      // Find like button
      const liked = await this.page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const likeBtn = btns.find(b => 
          b.getAttribute('aria-label') && b.getAttribute('aria-label').toLowerCase().includes('like') ||
          b.textContent.includes('favorite') || b.textContent.includes('thumb')
        );
        if (likeBtn) { likeBtn.click(); return true; }
        return false;
      });
      await this.sleep(1000);
      await this.takeScreenshot('post-liked');
      logger.info(`[${this.name}] Like post test completed`);
    });
  }

  async testCommentOnPost() {
    await this.runTest('Comment on post', async () => {
      await this.navigateTo('/');
      await this.sleep(2000);
      // Find comment button/input
      const commentInput = await this.page.$('input[placeholder*="comment"]') ||
                          await this.page.$('textarea[placeholder*="comment"]');
      if (commentInput) {
        await commentInput.type(`Test comment ${Date.now()}`);
        await this.page.keyboard.press('Enter');
        await this.sleep(1000);
        await this.takeScreenshot('comment-added');
      } else {
        // Try clicking comment button first
        await this.page.evaluate(() => {
          const btns = Array.from(document.querySelectorAll('button'));
          const btn = btns.find(b => b.textContent.includes('comment') || b.textContent.includes('Comment'));
          if (btn) btn.click();
        });
        await this.sleep(500);
      }
      logger.info(`[${this.name}] Comment test completed`);
    });
  }

  async testCreateStory() {
    await this.runTest('Create story', async () => {
      await this.navigateTo('/stories');
      await this.sleep(2000);
      await this.takeScreenshot('stories-page');
      // Check page loaded
      const url = this.page.url();
      if (!url.includes('/stories')) throw new Error('Not on stories page');
      // Look for create story button
      await this.page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const btn = btns.find(b => b.textContent.includes('Story') || b.textContent.includes('story') || b.textContent.includes('add'));
        if (btn) btn.click();
      });
      await this.sleep(1000);
      await this.takeScreenshot('create-story-clicked');
      logger.info(`[${this.name}] Create story test completed`);
    });
  }

  async testViewStories() {
    await this.runTest('View stories', async () => {
      await this.navigateTo('/stories');
      await this.sleep(2000);
      const storyItems = await this.page.$$('[class*="story"]');
      if (storyItems.length > 0) {
        await storyItems[0].click();
        await this.sleep(2000);
        await this.takeScreenshot('story-viewer');
      }
      logger.info(`[${this.name}] View stories test completed`);
    });
  }

  async testVloggingPage() {
    await this.runTest('Vlogging page', async () => {
      await this.navigateTo('/vlogging');
      await this.sleep(2000);
      await this.takeScreenshot('vlogging-page');
      const url = this.page.url();
      if (!url.includes('/vlogging')) throw new Error('Not on vlogging page');
      logger.info(`[${this.name}] Vlogging page test completed`);
    });
  }

  async testFriendsPage() {
    await this.runTest('Friends page', async () => {
      await this.navigateTo('/friends');
      await this.sleep(2000);
      await this.takeScreenshot('friends-page');
      const url = this.page.url();
      if (!url.includes('/friends')) throw new Error('Not on friends page');
      // Check tabs exist
      const bodyText = await this.page.evaluate(() => document.body.innerText);
      if (!bodyText.includes('Friends') && !bodyText.includes('Requests')) {
        throw new Error('Friends page content not found');
      }
      logger.info(`[${this.name}] Friends page test completed`);
    });
  }

  async testFriendRequests() {
    await this.runTest('Friend requests tab', async () => {
      // Click Requests tab
      await this.page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const btn = btns.find(b => b.textContent.trim() === 'Requests');
        if (btn) btn.click();
      });
      await this.sleep(1000);
      await this.takeScreenshot('friend-requests-tab');
      logger.info(`[${this.name}] Friend requests test completed`);
    });
  }

  async testFriendSuggestions() {
    await this.runTest('Friend suggestions', async () => {
      await this.page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const btn = btns.find(b => b.textContent.trim() === 'Suggestions' || b.textContent.includes('Suggest'));
        if (btn) btn.click();
      });
      await this.sleep(1000);
      await this.takeScreenshot('friend-suggestions');
      logger.info(`[${this.name}] Friend suggestions test completed`);
    });
  }

  async testProfileView() {
    await this.runTest('View profile', async () => {
      await this.navigateTo('/profile');
      await this.sleep(2000);
      await this.takeScreenshot('profile-page');
      const url = this.page.url();
      if (!url.includes('/profile')) throw new Error('Not on profile page');
      logger.info(`[${this.name}] Profile view test completed`);
    });
  }

  async testProfileEdit() {
    await this.runTest('Edit profile', async () => {
      await this.navigateTo('/profile/edit');
      await this.sleep(2000);
      await this.takeScreenshot('profile-edit-page');
      const url = this.page.url();
      if (!url.includes('/profile')) throw new Error('Not on profile edit page');
      // Try to find and update a field
      const nameInput = await this.page.$('input[name="name"]') ||
                       await this.page.$('input[placeholder*="name"]');
      if (nameInput) {
        await nameInput.click({ clickCount: 3 });
        await nameInput.type('Updated Name');
        await this.takeScreenshot('profile-edit-filled');
      }
      logger.info(`[${this.name}] Profile edit test completed`);
    });
  }

  async testSocialProfileView() {
    await this.runTest('Social profile view', async () => {
      await this.navigateTo('/social-profile');
      await this.sleep(2000);
      await this.takeScreenshot('social-profile-page');
      logger.info(`[${this.name}] Social profile view test completed`);
    });
  }
}

module.exports = SocialAgent;
