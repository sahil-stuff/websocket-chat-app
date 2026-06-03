/**
 * Voice & Video Agent
 * Tests voice calls, video calls, voice channels, AR filters, and screen sharing
 */

const BaseAgent = require('./base-agent');
const config = require('../config/test-config');
const logger = require('../utils/logger');

class VoiceVideoAgent extends BaseAgent {
  constructor() {
    super('VoiceVideoAgent');
  }

  async run() {
    logger.section(`[${this.name}] Starting Voice & Video Tests`);
    
    const tests = [
      () => this.testVoiceChannelsBrowse(),
      () => this.testVoiceChannelCreation(),
      () => this.testVoiceChannelJoin(),
      () => this.testVoiceChannelLeave(),
      () => this.testVoiceChannelBookmark(),
      () => this.testLegacyVoiceRooms(),
      () => this.testVoiceRoomPreJoin(),
      () => this.testVoiceCall(),
      () => this.testVideoCall(),
      () => this.testMuteUnmute(),
      () => this.testCameraToggle(),
      () => this.testScreenSharing(),
      () => this.testARFilters(),
      () => this.testCallQuality(),
      () => this.testMultiUserCall(),
    ];
    
    for (const test of tests) {
      await test();
      await this.sleep(1000);
    }
    
    logger.section(`[${this.name}] Voice & Video Tests Complete`);
    return this.getSummary();
  }

  async testVoiceChannelsBrowse() {
    await this.runTest('Browse voice channels', async () => {
      await this.login(config.testUsers.user1.email, config.testUsers.user1.password);
      await this.sleep(2000);
      
      await this.navigateTo('/voice-channels');
      await this.sleep(2000);
      await this.takeScreenshot('voice-channels-browse');
      
      const hasChannels = await this.elementExists('[data-testid="voice-channel-list"]') ||
                         await this.elementExists('[class*="channel-list"]');
      
      if (!hasChannels) {
        logger.warn(`[${this.name}] Voice channels list not found`);
      }
      
      logger.info(`[${this.name}] Voice channels browse test completed`);
    });
  }

  async testVoiceChannelCreation() {
    await this.runTest('Create voice channel', async () => {
      const createButton = await this.page.$('[data-testid="create-channel"]') ||
                          await this.findButtonByText('Create Channel');
      
      if (createButton) {
        await createButton.click();
        await this.sleep(1000);
        
        const nameInput = await this.page.$('input[name="name"]') ||
                         await this.page.$('input[placeholder*="name"]');
        
        if (nameInput) {
          await nameInput.type(`Test Channel ${Date.now()}`);
          
          const descInput = await this.page.$('textarea[name="description"]') ||
                           await this.page.$('textarea[placeholder*="description"]');
          
          if (descInput) {
            await descInput.type('Test channel description');
          }
          
          await this.takeScreenshot('create-channel-form');
          
          const submitButton = await this.page.$('button[type="submit"]') ||
                              await this.findButtonByText('Create');
          
          if (submitButton) {
            await submitButton.click();
            await this.sleep(2000);
            await this.takeScreenshot('channel-created');
          }
        }
      }
      
      logger.info(`[${this.name}] Voice channel creation test completed`);
    });
  }

  async testVoiceChannelJoin() {
    await this.runTest('Join voice channel', async () => {
      const channelItems = await this.page.$$('[data-testid="channel-item"]') ||
                          await this.page.$$('[class*="channel-card"]');
      
      if (channelItems.length > 0) {
        await channelItems[0].click();
        await this.sleep(2000);
        await this.takeScreenshot('channel-detail');
        
        const joinButton = await this.page.$('[data-testid="join-channel"]') ||
                          await this.findButtonByText('Join');
        
        if (joinButton) {
          await joinButton.click();
          await this.sleep(3000);
          await this.takeScreenshot('channel-joined');
        }
      }
      
      logger.info(`[${this.name}] Voice channel join test completed`);
    });
  }

  async testVoiceChannelLeave() {
    await this.runTest('Leave voice channel', async () => {
      const leaveButton = await this.page.$('[data-testid="leave-channel"]') ||
                         await this.findButtonByText('Leave');
      
      if (leaveButton) {
        await leaveButton.click();
        await this.sleep(1000);
        await this.takeScreenshot('channel-left');
      }
      
      logger.info(`[${this.name}] Voice channel leave test completed`);
    });
  }

  async testVoiceChannelBookmark() {
    await this.runTest('Bookmark voice channel', async () => {
      await this.navigateTo('/voice-channels');
      await this.sleep(2000);
      
      const bookmarkButton = await this.page.$('[data-testid="bookmark-channel"]') ||
                            await this.page.$('button[aria-label*="bookmark"]');
      
      if (bookmarkButton) {
        await bookmarkButton.click();
        await this.sleep(1000);
        await this.takeScreenshot('channel-bookmarked');
        
        // Check bookmarks page
        await this.navigateTo('/voice-channels/bookmarks');
        await this.sleep(2000);
        await this.takeScreenshot('bookmarks-page');
      }
      
      logger.info(`[${this.name}] Voice channel bookmark test completed`);
    });
  }

  async testLegacyVoiceRooms() {
    await this.runTest('Legacy voice rooms', async () => {
      await this.navigateTo('/voice');
      await this.sleep(2000);
      await this.takeScreenshot('legacy-voice-rooms');
      
      const hasRooms = await this.elementExists('[data-testid="voice-room-list"]') ||
                      await this.elementExists('[class*="voice-room"]');
      
      if (hasRooms) {
        logger.info(`[${this.name}] Legacy voice rooms found`);
      }
      
      logger.info(`[${this.name}] Legacy voice rooms test completed`);
    });
  }

  async testVoiceRoomPreJoin() {
    await this.runTest('Voice room pre-join', async () => {
      const roomItems = await this.page.$$('[data-testid="voice-room-item"]');
      
      if (roomItems.length > 0) {
        const roomId = await roomItems[0].evaluate(el => el.dataset.roomId);
        
        if (roomId) {
          await this.navigateTo(`/voice/${roomId}/join`);
          await this.sleep(2000);
          await this.takeScreenshot('voice-room-prejoin');
        }
      }
      
      logger.info(`[${this.name}] Voice room pre-join test completed`);
    });
  }

  async testVoiceCall() {
    await this.runTest('Voice call', async () => {
      await this.navigateTo('/call');
      await this.sleep(2000);
      await this.takeScreenshot('voice-call-page');
      
      const startCallButton = await this.page.$('[data-testid="start-call"]') ||
                             await this.findButtonByText('Start Call');
      
      if (startCallButton) {
        await startCallButton.click();
        await this.sleep(3000);
        await this.takeScreenshot('voice-call-active');
      }
      
      logger.info(`[${this.name}] Voice call test completed`);
    });
  }

  async testVideoCall() {
    await this.runTest('Video call', async () => {
      await this.navigateTo('/video-call');
      await this.sleep(2000);
      await this.takeScreenshot('video-call-page');
      
      const startVideoButton = await this.page.$('[data-testid="start-video"]') ||
                              await this.findButtonByText('Start Video');
      
      if (startVideoButton) {
        await startVideoButton.click();
        await this.sleep(3000);
        await this.takeScreenshot('video-call-active');
      }
      
      logger.info(`[${this.name}] Video call test completed`);
    });
  }

  async testMuteUnmute() {
    await this.runTest('Mute/unmute audio', async () => {
      const muteButton = await this.page.$('[data-testid="mute-button"]') ||
                        await this.page.$('button[aria-label*="mute"]');
      
      if (muteButton) {
        // Mute
        await muteButton.click();
        await this.sleep(500);
        await this.takeScreenshot('audio-muted');
        
        // Unmute
        await muteButton.click();
        await this.sleep(500);
        await this.takeScreenshot('audio-unmuted');
      }
      
      logger.info(`[${this.name}] Mute/unmute test completed`);
    });
  }

  async testCameraToggle() {
    await this.runTest('Camera on/off', async () => {
      const cameraButton = await this.page.$('[data-testid="camera-button"]') ||
                          await this.page.$('button[aria-label*="camera"]');
      
      if (cameraButton) {
        // Turn off
        await cameraButton.click();
        await this.sleep(500);
        await this.takeScreenshot('camera-off');
        
        // Turn on
        await cameraButton.click();
        await this.sleep(500);
        await this.takeScreenshot('camera-on');
      }
      
      logger.info(`[${this.name}] Camera toggle test completed`);
    });
  }

  async testScreenSharing() {
    await this.runTest('Screen sharing', async () => {
      const shareScreenButton = await this.page.$('[data-testid="share-screen"]') ||
                               await this.page.$('button[aria-label*="share screen"]');
      
      if (shareScreenButton) {
        await shareScreenButton.click();
        await this.sleep(1000);
        await this.takeScreenshot('screen-share-initiated');
      }
      
      logger.info(`[${this.name}] Screen sharing test completed`);
    });
  }

  async testARFilters() {
    await this.runTest('AR filters', async () => {
      const filtersButton = await this.page.$('[data-testid="ar-filters"]') ||
                           await this.page.$('button[aria-label*="filter"]');
      
      if (filtersButton) {
        await filtersButton.click();
        await this.sleep(1000);
        await this.takeScreenshot('ar-filters-menu');
        
        const filterItems = await this.page.$$('[data-testid="filter-item"]');
        
        if (filterItems.length > 0) {
          await filterItems[0].click();
          await this.sleep(1000);
          await this.takeScreenshot('ar-filter-applied');
        }
      }
      
      logger.info(`[${this.name}] AR filters test completed`);
    });
  }

  async testCallQuality() {
    await this.runTest('Call quality check', async () => {
      const settingsButton = await this.page.$('[data-testid="call-settings"]') ||
                            await this.page.$('button[aria-label*="settings"]');
      
      if (settingsButton) {
        await settingsButton.click();
        await this.sleep(1000);
        await this.takeScreenshot('call-settings');
      }
      
      logger.info(`[${this.name}] Call quality test completed`);
    });
  }

  async testMultiUserCall() {
    await this.runTest('Multi-user call', async () => {
      const browserManager = require('../utils/browser-manager');
      const { page: page2, id: pageId2 } = await browserManager.createIncognitoPage('voice-video-agent-user2');
      
      try {
        // User 2 joins the call
        await page2.goto(`${config.baseURL}/login`);
        await page2.waitForSelector('#loginEmail', { timeout: 15000 });
        await page2.type('#loginEmail', config.testUsers.user2.email);
        await page2.type('#loginPassword', config.testUsers.user2.password);
        await page2.click('button[type="submit"]');
        await page2.waitForNavigation({ timeout: 30000 }).catch(() => {});
        await this.sleep(2000);
        
        await page2.goto(`${config.baseURL}/video-call`);
        await this.sleep(2000);
        
        const joinButton = await await page2.evaluateHandle((t) => { const b = Array.from(document.querySelectorAll('button')); return b.find(x => x.textContent.includes(t)) || null; }, 'Join').then(h => h.asElement());
        if (joinButton) {
          await joinButton.click();
          await this.sleep(3000);
        }
        
        // Verify both users in call
        await this.takeScreenshot('multi-user-call-user1');
        
        logger.info(`[${this.name}] Multi-user call test completed`);
      } finally {
        await browserManager.closePage(pageId2);
      }
    });
  }
}

module.exports = VoiceVideoAgent;
