/**
 * Communities & Groups Agent
 * Tests communities, channels, groups, and member management
 */

const BaseAgent = require('./base-agent');
const config = require('../config/test-config');
const logger = require('../utils/logger');

class CommunitiesGroupsAgent extends BaseAgent {
  constructor() {
    super('CommunitiesGroupsAgent');
  }

  async run() {
    logger.section(`[${this.name}] Starting Communities & Groups Tests`);
    
    const tests = [
      () => this.testCommunitiesBrowse(),
      () => this.testCreateCommunity(),
      () => this.testJoinCommunity(),
      () => this.testCommunityDetail(),
      () => this.testCreateChannel(),
      () => this.testChannelPost(),
      () => this.testChannelNavigation(),
      () => this.testLeaveCommunity(),
      () => this.testGroupsBrowse(),
      () => this.testCreateGroup(),
      () => this.testGroupChat(),
      () => this.testGroupInvite(),
      () => this.testJoinGroupByCode(),
      () => this.testGroupMembers(),
      () => this.testGroupPermissions(),
      () => this.testLeaveGroup(),
    ];
    
    for (const test of tests) {
      await test();
      await this.sleep(1000);
    }
    
    logger.section(`[${this.name}] Communities & Groups Tests Complete`);
    return this.getSummary();
  }

  async testCommunitiesBrowse() {
    await this.runTest('Browse communities', async () => {
      await this.login(config.testUsers.user1.email, config.testUsers.user1.password);
      await this.sleep(2000);
      
      await this.navigateTo('/communities');
      await this.sleep(2000);
      await this.takeScreenshot('communities-browse');
      
      const hasCommunities = await this.elementExists('[data-testid="community-list"]') ||
                            await this.elementExists('[class*="community-card"]');
      
      if (!hasCommunities) {
        logger.warn(`[${this.name}] No communities found`);
      }
      
      logger.info(`[${this.name}] Browse communities test completed`);
    });
  }

  async testCreateCommunity() {
    await this.runTest('Create community', async () => {
      const createButton = await this.page.$('[data-testid="create-community"]') ||
                          await this.findButtonByText('Create Community');
      
      if (createButton) {
        await createButton.click();
        await this.sleep(1000);
        
        const nameInput = await this.page.$('input[name="name"]') ||
                         await this.page.$('input[placeholder*="name"]');
        
        if (nameInput) {
          await nameInput.type(`Test Community ${Date.now()}`);
          
          const descInput = await this.page.$('textarea[name="description"]');
          if (descInput) {
            await descInput.type('Test community description');
          }
          
          await this.takeScreenshot('create-community-form');
          
          const submitButton = await this.page.$('button[type="submit"]') ||
                              await this.findButtonByText('Create');
          
          if (submitButton) {
            await submitButton.click();
            await this.sleep(3000);
            await this.takeScreenshot('community-created');
          }
        }
      }
      
      logger.info(`[${this.name}] Create community test completed`);
    });
  }

  async testJoinCommunity() {
    await this.runTest('Join community', async () => {
      await this.navigateTo('/communities');
      await this.sleep(2000);
      
      const communityItems = await this.page.$$('[data-testid="community-item"]') ||
                            await this.page.$$('[class*="community-card"]');
      
      if (communityItems.length > 0) {
        await communityItems[0].click();
        await this.sleep(2000);
        
        const joinButton = await this.page.$('[data-testid="join-community"]') ||
                          await this.findButtonByText('Join');
        
        if (joinButton) {
          await joinButton.click();
          await this.sleep(2000);
          await this.takeScreenshot('community-joined');
        }
      }
      
      logger.info(`[${this.name}] Join community test completed`);
    });
  }

  async testCommunityDetail() {
    await this.runTest('Community detail', async () => {
      const hasDetail = await this.elementExists('[data-testid="community-detail"]') ||
                       await this.elementExists('[class*="community-detail"]');
      
      if (hasDetail) {
        await this.takeScreenshot('community-detail');
        logger.info(`[${this.name}] Community detail page loaded`);
      }
      
      logger.info(`[${this.name}] Community detail test completed`);
    });
  }

  async testCreateChannel() {
    await this.runTest('Create channel', async () => {
      const createChannelButton = await this.page.$('[data-testid="create-channel"]') ||
                                  await this.findButtonByText('Create Channel');
      
      if (createChannelButton) {
        await createChannelButton.click();
        await this.sleep(1000);
        
        const nameInput = await this.page.$('input[name="name"]');
        if (nameInput) {
          await nameInput.type(`test-channel-${Date.now()}`);
        }
        
        const descInput = await this.page.$('textarea[name="description"]');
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
      
      logger.info(`[${this.name}] Create channel test completed`);
    });
  }

  async testChannelPost() {
    await this.runTest('Channel post', async () => {
      const channelItems = await this.page.$$('[data-testid="channel-item"]') ||
                          await this.page.$$('[class*="channel-item"]');
      
      if (channelItems.length > 0) {
        await channelItems[0].click();
        await this.sleep(2000);
        
        const postInput = await this.page.$('textarea[placeholder*="message"]') ||
                         await this.page.$('textarea[placeholder*="post"]');
        
        if (postInput) {
          await postInput.type(`Test channel post ${Date.now()}`);
          await this.page.keyboard.press('Enter');
          await this.sleep(2000);
          await this.takeScreenshot('channel-post-sent');
        }
      }
      
      logger.info(`[${this.name}] Channel post test completed`);
    });
  }

  async testChannelNavigation() {
    await this.runTest('Channel navigation', async () => {
      const channelList = await this.page.$('[data-testid="channel-list"]') ||
                         await this.page.$('[class*="channel-list"]');
      
      if (channelList) {
        const channels = await this.page.$$('[data-testid="channel-item"]');
        
        if (channels.length > 1) {
          await channels[1].click();
          await this.sleep(2000);
          await this.takeScreenshot('channel-switched');
        }
      }
      
      logger.info(`[${this.name}] Channel navigation test completed`);
    });
  }

  async testLeaveCommunity() {
    await this.runTest('Leave community', async () => {
      const leaveButton = await this.page.$('[data-testid="leave-community"]') ||
                         await this.findButtonByText('Leave Community');
      
      if (leaveButton) {
        await leaveButton.click();
        await this.sleep(500);
        
        const confirmButton = await this.findButtonByText('Leave') ||
                             await this.findButtonByText('Confirm');
        
        if (confirmButton) {
          await confirmButton.click();
          await this.sleep(2000);
          await this.takeScreenshot('community-left');
        }
      }
      
      logger.info(`[${this.name}] Leave community test completed`);
    });
  }

  async testGroupsBrowse() {
    await this.runTest('Browse groups', async () => {
      await this.navigateTo('/groups');
      await this.sleep(2000);
      await this.takeScreenshot('groups-browse');
      
      const hasGroups = await this.elementExists('[data-testid="group-list"]') ||
                       await this.elementExists('[class*="group-card"]');
      
      if (!hasGroups) {
        logger.warn(`[${this.name}] No groups found`);
      }
      
      logger.info(`[${this.name}] Browse groups test completed`);
    });
  }

  async testCreateGroup() {
    await this.runTest('Create group', async () => {
      const createButton = await this.page.$('[data-testid="create-group"]') ||
                          await this.findButtonByText('Create Group');
      
      if (createButton) {
        await createButton.click();
        await this.sleep(1000);
        
        const nameInput = await this.page.$('input[name="name"]');
        if (nameInput) {
          await nameInput.type(`Test Group ${Date.now()}`);
        }
        
        const descInput = await this.page.$('textarea[name="description"]');
        if (descInput) {
          await descInput.type('Test group description');
        }
        
        await this.takeScreenshot('create-group-form');
        
        const submitButton = await this.page.$('button[type="submit"]') ||
                            await this.findButtonByText('Create');
        
        if (submitButton) {
          await submitButton.click();
          await this.sleep(3000);
          await this.takeScreenshot('group-created');
        }
      }
      
      logger.info(`[${this.name}] Create group test completed`);
    });
  }

  async testGroupChat() {
    await this.runTest('Group chat', async () => {
      const groupItems = await this.page.$$('[data-testid="group-item"]') ||
                        await this.page.$$('[class*="group-card"]');
      
      if (groupItems.length > 0) {
        await groupItems[0].click();
        await this.sleep(2000);
        await this.takeScreenshot('group-chat');
        
        const messageInput = await this.page.$('textarea[placeholder*="message"]') ||
                            await this.page.$('input[placeholder*="message"]');
        
        if (messageInput) {
          await messageInput.type(`Test group message ${Date.now()}`);
          await this.page.keyboard.press('Enter');
          await this.sleep(2000);
          await this.takeScreenshot('group-message-sent');
        }
      }
      
      logger.info(`[${this.name}] Group chat test completed`);
    });
  }

  async testGroupInvite() {
    await this.runTest('Group invite', async () => {
      const inviteButton = await this.page.$('[data-testid="invite-members"]') ||
                          await this.findButtonByText('Invite');
      
      if (inviteButton) {
        await inviteButton.click();
        await this.sleep(1000);
        await this.takeScreenshot('group-invite-dialog');
        
        const inviteCode = await this.page.$('[data-testid="invite-code"]') ||
                          await this.page.$('[class*="invite-code"]');
        
        if (inviteCode) {
          const code = await inviteCode.evaluate(el => el.textContent);
          logger.info(`[${this.name}] Invite code: ${code}`);
        }
      }
      
      logger.info(`[${this.name}] Group invite test completed`);
    });
  }

  async testJoinGroupByCode() {
    await this.runTest('Join group by code', async () => {
      const joinByCodeButton = await this.page.$('[data-testid="join-by-code"]') ||
                              await this.findButtonByText('Join by Code');
      
      if (joinByCodeButton) {
        await joinByCodeButton.click();
        await this.sleep(1000);
        
        const codeInput = await this.page.$('input[name="code"]') ||
                         await this.page.$('input[placeholder*="code"]');
        
        if (codeInput) {
          await codeInput.type('TEST123');
          await this.takeScreenshot('join-by-code-form');
        }
      }
      
      logger.info(`[${this.name}] Join group by code test completed`);
    });
  }

  async testGroupMembers() {
    await this.runTest('Group members', async () => {
      const membersButton = await this.page.$('[data-testid="group-members"]') ||
                           await this.findButtonByText('Members');
      
      if (membersButton) {
        await membersButton.click();
        await this.sleep(1000);
        await this.takeScreenshot('group-members');
        
        const membersList = await this.page.$('[data-testid="members-list"]');
        if (membersList) {
          logger.info(`[${this.name}] Members list displayed`);
        }
      }
      
      logger.info(`[${this.name}] Group members test completed`);
    });
  }

  async testGroupPermissions() {
    await this.runTest('Group permissions', async () => {
      const settingsButton = await this.page.$('[data-testid="group-settings"]') ||
                            await this.page.$('button[aria-label*="settings"]');
      
      if (settingsButton) {
        await settingsButton.click();
        await this.sleep(1000);
        await this.takeScreenshot('group-settings');
        
        const permissionsTab = await this.page.$('[data-testid="permissions-tab"]') ||
                              await this.findButtonByText('Permissions');
        
        if (permissionsTab) {
          await permissionsTab.click();
          await this.sleep(1000);
          await this.takeScreenshot('group-permissions');
        }
      }
      
      logger.info(`[${this.name}] Group permissions test completed`);
    });
  }

  async testLeaveGroup() {
    await this.runTest('Leave group', async () => {
      const leaveButton = await this.page.$('[data-testid="leave-group"]') ||
                         await this.findButtonByText('Leave Group');
      
      if (leaveButton) {
        await leaveButton.click();
        await this.sleep(500);
        
        const confirmButton = await this.findButtonByText('Leave') ||
                             await this.findButtonByText('Confirm');
        
        if (confirmButton) {
          await confirmButton.click();
          await this.sleep(2000);
          await this.takeScreenshot('group-left');
        }
      }
      
      logger.info(`[${this.name}] Leave group test completed`);
    });
  }
}

module.exports = CommunitiesGroupsAgent;
