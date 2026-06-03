/**
 * Meetings Agent
 * Tests professional meetings, webinars, whiteboard, breakout rooms, and recording
 */

const BaseAgent = require('./base-agent');
const config = require('../config/test-config');
const logger = require('../utils/logger');

class MeetingsAgent extends BaseAgent {
  constructor() {
    super('MeetingsAgent');
  }

  async run() {
    logger.section(`[${this.name}] Starting Meetings Tests`);
    
    const tests = [
      () => this.testMeetingsLanding(),
      () => this.testMeetingsDiscovery(),
      () => this.testCreateMeeting(),
      () => this.testScheduleMeeting(),
      () => this.testJoinMeeting(),
      () => this.testMeetingPreJoin(),
      () => this.testWhiteboardAccess(),
      () => this.testWhiteboardDrawing(),
      () => this.testWhiteboardShapes(),
      () => this.testWhiteboardText(),
      () => this.testWhiteboardCollaboration(),
      () => this.testBreakoutRooms(),
      () => this.testBreakoutRoomJoin(),
      () => this.testMeetingRecording(),
      () => this.testScreenShareInMeeting(),
      () => this.testMeetingChat(),
      () => this.testParticipantManagement(),
      () => this.testMeetingSettings(),
      () => this.testEndMeeting(),
      () => this.testLeaveMeeting(),
    ];
    
    for (const test of tests) {
      await test();
      await this.sleep(1000);
    }
    
    logger.section(`[${this.name}] Meetings Tests Complete`);
    return this.getSummary();
  }

  async testMeetingsLanding() {
    await this.runTest('Meetings landing page', async () => {
      await this.login(config.testUsers.user1.email, config.testUsers.user1.password);
      await this.sleep(2000);
      
      await this.navigateTo('/meetings');
      await this.sleep(2000);
      await this.takeScreenshot('meetings-landing');
      
      const hasLanding = await this.elementExists('[data-testid="meetings-landing"]') ||
                        await this.elementExists('[class*="meetings-landing"]');
      
      if (!hasLanding) {
        logger.warn(`[${this.name}] Meetings landing page not found`);
      }
      
      logger.info(`[${this.name}] Meetings landing test completed`);
    });
  }

  async testMeetingsDiscovery() {
    await this.runTest('Meetings discovery', async () => {
      await this.navigateTo('/meetings/discover');
      await this.sleep(2000);
      await this.takeScreenshot('meetings-discovery');
      
      const hasMeetings = await this.elementExists('[data-testid="meeting-list"]') ||
                         await this.elementExists('[class*="meeting-card"]');
      
      if (hasMeetings) {
        logger.info(`[${this.name}] Meetings list found`);
      }
      
      logger.info(`[${this.name}] Meetings discovery test completed`);
    });
  }

  async testCreateMeeting() {
    await this.runTest('Create meeting', async () => {
      const createButton = await this.page.$('[data-testid="create-meeting"]') ||
                          await this.findButtonByText('Create Meeting') ||
                          await this.findButtonByText('New Meeting');
      
      if (createButton) {
        await createButton.click();
        await this.sleep(1000);
        
        const titleInput = await this.page.$('input[name="title"]') ||
                          await this.page.$('input[placeholder*="title"]');
        
        if (titleInput) {
          await titleInput.type(`Test Meeting ${Date.now()}`);
          
          const descInput = await this.page.$('textarea[name="description"]');
          if (descInput) {
            await descInput.type('Test meeting description');
          }
          
          await this.takeScreenshot('create-meeting-form');
          
          const submitButton = await this.page.$('button[type="submit"]') ||
                              await this.findButtonByText('Create');
          
          if (submitButton) {
            await submitButton.click();
            await this.sleep(3000);
            await this.takeScreenshot('meeting-created');
          }
        }
      }
      
      logger.info(`[${this.name}] Create meeting test completed`);
    });
  }

  async testScheduleMeeting() {
    await this.runTest('Schedule meeting', async () => {
      const scheduleButton = await this.page.$('[data-testid="schedule-meeting"]') ||
                            await this.findButtonByText('Schedule');
      
      if (scheduleButton) {
        await scheduleButton.click();
        await this.sleep(1000);
        
        const dateInput = await this.page.$('input[type="date"]') ||
                         await this.page.$('input[name="date"]');
        
        if (dateInput) {
          await dateInput.type('2026-12-31');
          await this.takeScreenshot('schedule-meeting-form');
        }
      }
      
      logger.info(`[${this.name}] Schedule meeting test completed`);
    });
  }

  async testJoinMeeting() {
    await this.runTest('Join meeting', async () => {
      const meetingItems = await this.page.$$('[data-testid="meeting-item"]') ||
                          await this.page.$$('[class*="meeting-card"]');
      
      if (meetingItems.length > 0) {
        await meetingItems[0].click();
        await this.sleep(2000);
        
        const joinButton = await this.page.$('[data-testid="join-meeting"]') ||
                          await this.findButtonByText('Join');
        
        if (joinButton) {
          await joinButton.click();
          await this.sleep(3000);
          await this.takeScreenshot('meeting-joined');
        }
      }
      
      logger.info(`[${this.name}] Join meeting test completed`);
    });
  }

  async testMeetingPreJoin() {
    await this.runTest('Meeting pre-join', async () => {
      const meetingItems = await this.page.$$('[data-testid="meeting-item"]');
      
      if (meetingItems.length > 0) {
        const meetingId = await meetingItems[0].evaluate(el => el.dataset.meetingId);
        
        if (meetingId) {
          await this.navigateTo(`/meetings/${meetingId}/join`);
          await this.sleep(2000);
          await this.takeScreenshot('meeting-prejoin');
        }
      }
      
      logger.info(`[${this.name}] Meeting pre-join test completed`);
    });
  }

  async testWhiteboardAccess() {
    await this.runTest('Whiteboard access', async () => {
      const whiteboardButton = await this.page.$('[data-testid="whiteboard"]') ||
                              await this.page.$('button[aria-label*="whiteboard"]');
      
      if (whiteboardButton) {
        await whiteboardButton.click();
        await this.sleep(2000);
        await this.takeScreenshot('whiteboard-opened');
      }
      
      logger.info(`[${this.name}] Whiteboard access test completed`);
    });
  }

  async testWhiteboardDrawing() {
    await this.runTest('Whiteboard drawing', async () => {
      const canvas = await this.page.$('canvas[data-testid="whiteboard-canvas"]') ||
                    await this.page.$('canvas');
      
      if (canvas) {
        const box = await canvas.boundingBox();
        
        if (box) {
          // Draw a line
          await this.page.mouse.move(box.x + 100, box.y + 100);
          await this.page.mouse.down();
          await this.page.mouse.move(box.x + 200, box.y + 200);
          await this.page.mouse.up();
          
          await this.sleep(1000);
          await this.takeScreenshot('whiteboard-drawing');
        }
      }
      
      logger.info(`[${this.name}] Whiteboard drawing test completed`);
    });
  }

  async testWhiteboardShapes() {
    await this.runTest('Whiteboard shapes', async () => {
      const shapeButton = await this.page.$('[data-testid="shape-tool"]') ||
                         await this.page.$('button[aria-label*="shape"]');
      
      if (shapeButton) {
        await shapeButton.click();
        await this.sleep(500);
        
        const rectangleButton = await this.page.$('[data-testid="rectangle"]');
        if (rectangleButton) {
          await rectangleButton.click();
          await this.sleep(500);
          await this.takeScreenshot('whiteboard-shape-selected');
        }
      }
      
      logger.info(`[${this.name}] Whiteboard shapes test completed`);
    });
  }

  async testWhiteboardText() {
    await this.runTest('Whiteboard text', async () => {
      const textButton = await this.page.$('[data-testid="text-tool"]') ||
                        await this.page.$('button[aria-label*="text"]');
      
      if (textButton) {
        await textButton.click();
        await this.sleep(500);
        await this.takeScreenshot('whiteboard-text-tool');
      }
      
      logger.info(`[${this.name}] Whiteboard text test completed`);
    });
  }

  async testWhiteboardCollaboration() {
    await this.runTest('Whiteboard collaboration', async () => {
      const browserManager = require('../utils/browser-manager');
      const { page: page2, id: pageId2 } = await browserManager.createIncognitoPage('meetings-agent-user2');
      
      try {
        // User 2 joins meeting
        await page2.goto(`${config.baseURL}/login`);
        await page2.waitForSelector('#loginEmail', { timeout: 15000 });
        await page2.type('#loginEmail', config.testUsers.user2.email);
        await page2.type('#loginPassword', config.testUsers.user2.password);
        await page2.click('button[type="submit"]');
        await page2.waitForNavigation({ timeout: 30000 }).catch(() => {});
        await this.sleep(2000);
        
        // User 1 draws
        const canvas = await this.page.$('canvas');
        if (canvas) {
          const box = await canvas.boundingBox();
          await this.page.mouse.move(box.x + 150, box.y + 150);
          await this.page.mouse.down();
          await this.page.mouse.move(box.x + 250, box.y + 250);
          await this.page.mouse.up();
          await this.sleep(2000);
        }
        
        logger.info(`[${this.name}] Whiteboard collaboration test completed`);
      } finally {
        await browserManager.closePage(pageId2);
      }
    });
  }

  async testBreakoutRooms() {
    await this.runTest('Breakout rooms', async () => {
      const breakoutButton = await this.page.$('[data-testid="breakout-rooms"]') ||
                            await this.findButtonByText('Breakout Rooms');
      
      if (breakoutButton) {
        await breakoutButton.click();
        await this.sleep(1000);
        await this.takeScreenshot('breakout-rooms-menu');
        
        const createRoomButton = await this.findButtonByText('Create Room');
        if (createRoomButton) {
          await createRoomButton.click();
          await this.sleep(1000);
          await this.takeScreenshot('breakout-room-created');
        }
      }
      
      logger.info(`[${this.name}] Breakout rooms test completed`);
    });
  }

  async testBreakoutRoomJoin() {
    await this.runTest('Join breakout room', async () => {
      const roomItems = await this.page.$$('[data-testid="breakout-room-item"]');
      
      if (roomItems.length > 0) {
        await roomItems[0].click();
        await this.sleep(2000);
        await this.takeScreenshot('breakout-room-joined');
      }
      
      logger.info(`[${this.name}] Breakout room join test completed`);
    });
  }

  async testMeetingRecording() {
    await this.runTest('Meeting recording', async () => {
      const recordButton = await this.page.$('[data-testid="record-meeting"]') ||
                          await this.page.$('button[aria-label*="record"]');
      
      if (recordButton) {
        await recordButton.click();
        await this.sleep(1000);
        await this.takeScreenshot('recording-started');
        
        // Stop recording
        await recordButton.click();
        await this.sleep(1000);
        await this.takeScreenshot('recording-stopped');
      }
      
      logger.info(`[${this.name}] Meeting recording test completed`);
    });
  }

  async testScreenShareInMeeting() {
    await this.runTest('Screen share in meeting', async () => {
      const shareButton = await this.page.$('[data-testid="share-screen"]') ||
                         await this.page.$('button[aria-label*="share"]');
      
      if (shareButton) {
        await shareButton.click();
        await this.sleep(1000);
        await this.takeScreenshot('screen-share-meeting');
      }
      
      logger.info(`[${this.name}] Screen share in meeting test completed`);
    });
  }

  async testMeetingChat() {
    await this.runTest('Meeting chat', async () => {
      const chatButton = await this.page.$('[data-testid="meeting-chat"]') ||
                        await this.page.$('button[aria-label*="chat"]');
      
      if (chatButton) {
        await chatButton.click();
        await this.sleep(1000);
        
        const chatInput = await this.page.$('input[placeholder*="message"]') ||
                         await this.page.$('textarea[placeholder*="message"]');
        
        if (chatInput) {
          await chatInput.type('Test meeting message');
          await this.page.keyboard.press('Enter');
          await this.sleep(1000);
          await this.takeScreenshot('meeting-chat-message');
        }
      }
      
      logger.info(`[${this.name}] Meeting chat test completed`);
    });
  }

  async testParticipantManagement() {
    await this.runTest('Participant management', async () => {
      const participantsButton = await this.page.$('[data-testid="participants"]') ||
                                 await this.page.$('button[aria-label*="participants"]');
      
      if (participantsButton) {
        await participantsButton.click();
        await this.sleep(1000);
        await this.takeScreenshot('participants-list');
      }
      
      logger.info(`[${this.name}] Participant management test completed`);
    });
  }

  async testMeetingSettings() {
    await this.runTest('Meeting settings', async () => {
      const settingsButton = await this.page.$('[data-testid="meeting-settings"]') ||
                            await this.page.$('button[aria-label*="settings"]');
      
      if (settingsButton) {
        await settingsButton.click();
        await this.sleep(1000);
        await this.takeScreenshot('meeting-settings');
      }
      
      logger.info(`[${this.name}] Meeting settings test completed`);
    });
  }

  async testEndMeeting() {
    await this.runTest('End meeting', async () => {
      const endButton = await this.page.$('[data-testid="end-meeting"]') ||
                       await this.findButtonByText('End Meeting');
      
      if (endButton) {
        await endButton.click();
        await this.sleep(500);
        
        const confirmButton = await this.findButtonByText('End') ||
                             await this.findButtonByText('Confirm');
        
        if (confirmButton) {
          await confirmButton.click();
          await this.sleep(2000);
          await this.takeScreenshot('meeting-ended');
        }
      }
      
      logger.info(`[${this.name}] End meeting test completed`);
    });
  }

  async testLeaveMeeting() {
    await this.runTest('Leave meeting', async () => {
      const leaveButton = await this.page.$('[data-testid="leave-meeting"]') ||
                         await this.findButtonByText('Leave');
      
      if (leaveButton) {
        await leaveButton.click();
        await this.sleep(1000);
        await this.takeScreenshot('meeting-left');
      }
      
      logger.info(`[${this.name}] Leave meeting test completed`);
    });
  }
}

module.exports = MeetingsAgent;
