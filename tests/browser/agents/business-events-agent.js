/**
 * Business & Events Agent
 * Tests business listings, reviews, event discovery, and RSVP functionality
 */

const BaseAgent = require('./base-agent');
const config = require('../config/test-config');
const logger = require('../utils/logger');

class BusinessEventsAgent extends BaseAgent {
  constructor() {
    super('BusinessEventsAgent');
  }

  async run() {
    logger.section(`[${this.name}] Starting Business & Events Tests`);
    
    const tests = [
      () => this.testBusinessDiscover(),
      () => this.testBusinessSearch(),
      () => this.testBusinessDetail(),
      () => this.testBusinessReviews(),
      () => this.testAddBusinessReview(),
      () => this.testBusinessRating(),
      () => this.testBusinessContact(),
      () => this.testBusinessDashboard(),
      () => this.testEventsDiscover(),
      () => this.testEventSearch(),
      () => this.testEventDetail(),
      () => this.testCreateEvent(),
      () => this.testRSVPToEvent(),
      () => this.testCancelRSVP(),
      () => this.testEventNotifications(),
      () => this.testUpcomingEvents(),
    ];
    
    for (const test of tests) {
      await test();
      await this.sleep(1000);
    }
    
    logger.section(`[${this.name}] Business & Events Tests Complete`);
    return this.getSummary();
  }

  async testBusinessDiscover() {
    await this.runTest('Business discover', async () => {
      await this.login(config.testUsers.user1.email, config.testUsers.user1.password);
      await this.sleep(2000);
      
      await this.navigateTo('/business');
      await this.sleep(2000);
      await this.takeScreenshot('business-discover');
      
      const hasBusinesses = await this.elementExists('[data-testid="business-list"]') ||
                           await this.elementExists('[class*="business-card"]');
      
      if (!hasBusinesses) {
        logger.warn(`[${this.name}] No businesses found`);
      }
      
      logger.info(`[${this.name}] Business discover test completed`);
    });
  }

  async testBusinessSearch() {
    await this.runTest('Business search', async () => {
      const searchInput = await this.page.$('input[placeholder*="search"]') ||
                         await this.page.$('[data-testid="search-input"]');
      
      if (searchInput) {
        await searchInput.type('restaurant');
        await this.sleep(1000);
        await this.takeScreenshot('business-search-results');
      }
      
      logger.info(`[${this.name}] Business search test completed`);
    });
  }

  async testBusinessDetail() {
    await this.runTest('Business detail', async () => {
      const businessItems = await this.page.$$('[data-testid="business-item"]') ||
                           await this.page.$$('[class*="business-card"]');
      
      if (businessItems.length > 0) {
        await businessItems[0].click();
        await this.sleep(2000);
        await this.takeScreenshot('business-detail');
        
        const hasDetail = await this.elementExists('[data-testid="business-detail"]') ||
                         await this.elementExists('[class*="business-detail"]');
        
        if (!hasDetail) {
          logger.warn(`[${this.name}] Business detail page not loaded`);
        }
      }
      
      logger.info(`[${this.name}] Business detail test completed`);
    });
  }

  async testBusinessReviews() {
    await this.runTest('Business reviews', async () => {
      const reviewsSection = await this.page.$('[data-testid="reviews-section"]') ||
                            await this.page.$('[class*="reviews"]');
      
      if (reviewsSection) {
        await this.scrollToElement('[data-testid="reviews-section"]');
        await this.sleep(1000);
        await this.takeScreenshot('business-reviews');
      }
      
      logger.info(`[${this.name}] Business reviews test completed`);
    });
  }

  async testAddBusinessReview() {
    await this.runTest('Add business review', async () => {
      const addReviewButton = await this.page.$('[data-testid="add-review"]') ||
                             await this.findButtonByText('Write Review');
      
      if (addReviewButton) {
        await addReviewButton.click();
        await this.sleep(1000);
        
        const reviewText = await this.page.$('textarea[name="review"]') ||
                          await this.page.$('textarea[placeholder*="review"]');
        
        if (reviewText) {
          await reviewText.type('Great service and excellent food! Highly recommended.');
          
          const ratingStars = await this.page.$$('[data-testid="rating-star"]');
          if (ratingStars.length >= 5) {
            await ratingStars[4].click(); // 5 stars
          }
          
          await this.takeScreenshot('review-form-filled');
          
          const submitButton = await this.page.$('button[type="submit"]') ||
                              await this.findButtonByText('Submit');
          
          if (submitButton) {
            await submitButton.click();
            await this.sleep(2000);
            await this.takeScreenshot('review-submitted');
          }
        }
      }
      
      logger.info(`[${this.name}] Add business review test completed`);
    });
  }

  async testBusinessRating() {
    await this.runTest('Business rating', async () => {
      const ratingDisplay = await this.page.$('[data-testid="business-rating"]') ||
                           await this.page.$('[class*="rating"]');
      
      if (ratingDisplay) {
        const rating = await ratingDisplay.evaluate(el => el.textContent);
        logger.info(`[${this.name}] Business rating: ${rating}`);
        await this.takeScreenshot('business-rating');
      }
      
      logger.info(`[${this.name}] Business rating test completed`);
    });
  }

  async testBusinessContact() {
    await this.runTest('Business contact', async () => {
      const contactButton = await this.page.$('[data-testid="contact-business"]') ||
                           await this.findButtonByText('Contact');
      
      if (contactButton) {
        await contactButton.click();
        await this.sleep(1000);
        await this.takeScreenshot('business-contact');
      }
      
      logger.info(`[${this.name}] Business contact test completed`);
    });
  }

  async testBusinessDashboard() {
    await this.runTest('Business dashboard', async () => {
      await this.navigateTo('/business/dashboard');
      await this.sleep(2000);
      await this.takeScreenshot('business-dashboard');
      
      const hasDashboard = await this.elementExists('[data-testid="business-dashboard"]') ||
                          await this.elementExists('[class*="dashboard"]');
      
      if (hasDashboard) {
        logger.info(`[${this.name}] Business dashboard loaded`);
      }
      
      logger.info(`[${this.name}] Business dashboard test completed`);
    });
  }

  async testEventsDiscover() {
    await this.runTest('Events discover', async () => {
      await this.navigateTo('/events');
      await this.sleep(2000);
      await this.takeScreenshot('events-discover');
      
      const hasEvents = await this.elementExists('[data-testid="event-list"]') ||
                       await this.elementExists('[class*="event-card"]');
      
      if (!hasEvents) {
        logger.warn(`[${this.name}] No events found`);
      }
      
      logger.info(`[${this.name}] Events discover test completed`);
    });
  }

  async testEventSearch() {
    await this.runTest('Event search', async () => {
      const searchInput = await this.page.$('input[placeholder*="search"]') ||
                         await this.page.$('[data-testid="event-search"]');
      
      if (searchInput) {
        await searchInput.type('concert');
        await this.sleep(1000);
        await this.takeScreenshot('event-search-results');
      }
      
      logger.info(`[${this.name}] Event search test completed`);
    });
  }

  async testEventDetail() {
    await this.runTest('Event detail', async () => {
      const eventItems = await this.page.$$('[data-testid="event-item"]') ||
                        await this.page.$$('[class*="event-card"]');
      
      if (eventItems.length > 0) {
        await eventItems[0].click();
        await this.sleep(2000);
        await this.takeScreenshot('event-detail');
        
        const hasDetail = await this.elementExists('[data-testid="event-detail"]') ||
                         await this.elementExists('[class*="event-detail"]');
        
        if (!hasDetail) {
          logger.warn(`[${this.name}] Event detail page not loaded`);
        }
      }
      
      logger.info(`[${this.name}] Event detail test completed`);
    });
  }

  async testCreateEvent() {
    await this.runTest('Create event', async () => {
      await this.navigateTo('/events/create');
      await this.sleep(2000);
      await this.takeScreenshot('create-event-page');
      
      const titleInput = await this.page.$('input[name="title"]') ||
                        await this.page.$('input[placeholder*="title"]');
      
      if (titleInput) {
        await titleInput.type(`Test Event ${Date.now()}`);
        
        const descInput = await this.page.$('textarea[name="description"]');
        if (descInput) {
          await descInput.type('This is a test event description');
        }
        
        const dateInput = await this.page.$('input[type="date"]') ||
                         await this.page.$('input[name="date"]');
        if (dateInput) {
          await dateInput.type('2026-12-31');
        }
        
        const locationInput = await this.page.$('input[name="location"]');
        if (locationInput) {
          await locationInput.type('Test Location');
        }
        
        await this.takeScreenshot('create-event-filled');
        
        const submitButton = await this.page.$('button[type="submit"]') ||
                            await this.findButtonByText('Create Event');
        
        if (submitButton) {
          await submitButton.click();
          await this.sleep(3000);
          await this.takeScreenshot('event-created');
        }
      }
      
      logger.info(`[${this.name}] Create event test completed`);
    });
  }

  async testRSVPToEvent() {
    await this.runTest('RSVP to event', async () => {
      await this.navigateTo('/events');
      await this.sleep(2000);
      
      const eventItems = await this.page.$$('[data-testid="event-item"]');
      
      if (eventItems.length > 0) {
        await eventItems[0].click();
        await this.sleep(2000);
        
        const rsvpButton = await this.page.$('[data-testid="rsvp-button"]') ||
                          await this.findButtonByText('RSVP') ||
                          await this.findButtonByText('Attend');
        
        if (rsvpButton) {
          await rsvpButton.click();
          await this.sleep(1000);
          await this.takeScreenshot('rsvp-confirmed');
        }
      }
      
      logger.info(`[${this.name}] RSVP to event test completed`);
    });
  }

  async testCancelRSVP() {
    await this.runTest('Cancel RSVP', async () => {
      const cancelButton = await this.page.$('[data-testid="cancel-rsvp"]') ||
                          await this.findButtonByText('Cancel RSVP');
      
      if (cancelButton) {
        await cancelButton.click();
        await this.sleep(500);
        
        const confirmButton = await this.findButtonByText('Confirm') ||
                             await this.findButtonByText('Yes');
        
        if (confirmButton) {
          await confirmButton.click();
          await this.sleep(1000);
          await this.takeScreenshot('rsvp-cancelled');
        }
      }
      
      logger.info(`[${this.name}] Cancel RSVP test completed`);
    });
  }

  async testEventNotifications() {
    await this.runTest('Event notifications', async () => {
      const notificationBell = await this.page.$('[data-testid="notifications"]') ||
                              await this.page.$('button[aria-label*="notification"]');
      
      if (notificationBell) {
        await notificationBell.click();
        await this.sleep(1000);
        await this.takeScreenshot('event-notifications');
      }
      
      logger.info(`[${this.name}] Event notifications test completed`);
    });
  }

  async testUpcomingEvents() {
    await this.runTest('Upcoming events', async () => {
      await this.navigateTo('/events');
      await this.sleep(2000);
      
      const upcomingTab = await this.page.$('[data-testid="upcoming-tab"]') ||
                         await this.findButtonByText('Upcoming');
      
      if (upcomingTab) {
        await upcomingTab.click();
        await this.sleep(1000);
        await this.takeScreenshot('upcoming-events');
      }
      
      logger.info(`[${this.name}] Upcoming events test completed`);
    });
  }
}

module.exports = BusinessEventsAgent;
