/**
 * Maps & Location Agent
 * Tests location services, map rendering, markers, routes, and geofencing
 */

const BaseAgent = require('./base-agent');
const config = require('../config/test-config');
const logger = require('../utils/logger');

class MapsLocationAgent extends BaseAgent {
  constructor() {
    super('MapsLocationAgent');
  }

  async run() {
    logger.section(`[${this.name}] Starting Maps & Location Tests`);
    
    const tests = [
      () => this.testLocationPermission(),
      () => this.testMapPage(),
      () => this.testMapRendering(),
      () => this.testMarkerPlacement(),
      () => this.testLocationSharing(),
      () => this.testRoutePlanner(),
      () => this.testRouteCalculation(),
      () => this.testLocationBookmarks(),
      () => this.testAddBookmark(),
      () => this.testGeofenceManager(),
      () => this.testCreateGeofence(),
      () => this.testPrivacySettings(),
      () => this.testLocationHistory(),
      () => this.testLocationAnalytics(),
      () => this.test3DLocationView(),
      () => this.testMapLayers(),
      () => this.testMapSearch(),
    ];
    
    for (const test of tests) {
      await test();
      await this.sleep(1000);
    }
    
    logger.section(`[${this.name}] Maps & Location Tests Complete`);
    return this.getSummary();
  }

  async testLocationPermission() {
    await this.runTest('Location permission', async () => {
      await this.login(config.testUsers.user1.email, config.testUsers.user1.password);
      await this.sleep(2000);
      
      await this.navigateTo('/location');
      await this.sleep(3000);
      await this.takeScreenshot('location-page');
      
      // Check if location permission was requested
      const hasMap = await this.elementExists('[data-testid="map-container"]') ||
                    await this.elementExists('.leaflet-container') ||
                    await this.elementExists('[class*="map"]');
      
      if (!hasMap) {
        logger.warn(`[${this.name}] Map container not found`);
      }
      
      logger.info(`[${this.name}] Location permission test completed`);
    });
  }

  async testMapPage() {
    await this.runTest('Map page', async () => {
      await this.navigateTo('/map');
      await this.sleep(3000);
      await this.takeScreenshot('map-page');
      
      const hasMap = await this.elementExists('[data-testid="map"]') ||
                    await this.elementExists('.leaflet-container');
      
      if (!hasMap) {
        throw new Error('Map not rendered');
      }
      
      logger.info(`[${this.name}] Map page test completed`);
    });
  }

  async testMapRendering() {
    await this.runTest('Map rendering', async () => {
      // Wait for map tiles to load
      await this.sleep(3000);
      
      const mapTiles = await this.page.$$('.leaflet-tile');
      
      if (mapTiles.length > 0) {
        logger.info(`[${this.name}] Map tiles loaded: ${mapTiles.length}`);
        await this.takeScreenshot('map-rendered');
      } else {
        logger.warn(`[${this.name}] No map tiles found`);
      }
      
      logger.info(`[${this.name}] Map rendering test completed`);
    });
  }

  async testMarkerPlacement() {
    await this.runTest('Marker placement', async () => {
      const markers = await this.page.$$('.leaflet-marker-icon') ||
                     await this.page.$$('[data-testid="map-marker"]');
      
      if (markers.length > 0) {
        logger.info(`[${this.name}] Markers found: ${markers.length}`);
        await markers[0].click();
        await this.sleep(1000);
        await this.takeScreenshot('marker-clicked');
      } else {
        logger.warn(`[${this.name}] No markers found on map`);
      }
      
      logger.info(`[${this.name}] Marker placement test completed`);
    });
  }

  async testLocationSharing() {
    await this.runTest('Location sharing', async () => {
      const shareButton = await this.page.$('[data-testid="share-location"]') ||
                         await this.findButtonByText('Share Location');
      
      if (shareButton) {
        await shareButton.click();
        await this.sleep(1000);
        await this.takeScreenshot('location-sharing');
      }
      
      logger.info(`[${this.name}] Location sharing test completed`);
    });
  }

  async testRoutePlanner() {
    await this.runTest('Route planner', async () => {
      await this.navigateTo('/maps/route-planner');
      await this.sleep(2000);
      await this.takeScreenshot('route-planner');
      
      const startInput = await this.page.$('input[name="start"]') ||
                        await this.page.$('input[placeholder*="start"]');
      
      if (startInput) {
        await startInput.type('New York, NY');
      }
      
      const endInput = await this.page.$('input[name="end"]') ||
                      await this.page.$('input[placeholder*="destination"]');
      
      if (endInput) {
        await endInput.type('Boston, MA');
      }
      
      await this.takeScreenshot('route-inputs-filled');
      
      logger.info(`[${this.name}] Route planner test completed`);
    });
  }

  async testRouteCalculation() {
    await this.runTest('Route calculation', async () => {
      const calculateButton = await this.page.$('[data-testid="calculate-route"]') ||
                             await this.findButtonByText('Calculate') ||
                             await this.findButtonByText('Get Directions');
      
      if (calculateButton) {
        await calculateButton.click();
        await this.sleep(3000);
        await this.takeScreenshot('route-calculated');
        
        const routeInfo = await this.page.$('[data-testid="route-info"]') ||
                         await this.page.$('[class*="route-info"]');
        
        if (routeInfo) {
          logger.info(`[${this.name}] Route information displayed`);
        }
      }
      
      logger.info(`[${this.name}] Route calculation test completed`);
    });
  }

  async testLocationBookmarks() {
    await this.runTest('Location bookmarks', async () => {
      await this.navigateTo('/maps/bookmarks');
      await this.sleep(2000);
      await this.takeScreenshot('location-bookmarks');
      
      const hasBookmarks = await this.elementExists('[data-testid="bookmark-list"]') ||
                          await this.elementExists('[class*="bookmark"]');
      
      if (hasBookmarks) {
        logger.info(`[${this.name}] Bookmarks page loaded`);
      }
      
      logger.info(`[${this.name}] Location bookmarks test completed`);
    });
  }

  async testAddBookmark() {
    await this.runTest('Add bookmark', async () => {
      const addButton = await this.page.$('[data-testid="add-bookmark"]') ||
                       await this.findButtonByText('Add Bookmark');
      
      if (addButton) {
        await addButton.click();
        await this.sleep(1000);
        
        const nameInput = await this.page.$('input[name="name"]');
        if (nameInput) {
          await nameInput.type('Test Bookmark');
        }
        
        const addressInput = await this.page.$('input[name="address"]');
        if (addressInput) {
          await addressInput.type('123 Test St, Test City');
        }
        
        await this.takeScreenshot('add-bookmark-form');
        
        const saveButton = await this.page.$('button[type="submit"]') ||
                          await this.findButtonByText('Save');
        
        if (saveButton) {
          await saveButton.click();
          await this.sleep(2000);
          await this.takeScreenshot('bookmark-added');
        }
      }
      
      logger.info(`[${this.name}] Add bookmark test completed`);
    });
  }

  async testGeofenceManager() {
    await this.runTest('Geofence manager', async () => {
      await this.navigateTo('/maps/geofences');
      await this.sleep(2000);
      await this.takeScreenshot('geofence-manager');
      
      const hasGeofences = await this.elementExists('[data-testid="geofence-list"]') ||
                          await this.elementExists('[class*="geofence"]');
      
      if (hasGeofences) {
        logger.info(`[${this.name}] Geofence manager loaded`);
      }
      
      logger.info(`[${this.name}] Geofence manager test completed`);
    });
  }

  async testCreateGeofence() {
    await this.runTest('Create geofence', async () => {
      const createButton = await this.page.$('[data-testid="create-geofence"]') ||
                          await this.findButtonByText('Create Geofence');
      
      if (createButton) {
        await createButton.click();
        await this.sleep(1000);
        
        const nameInput = await this.page.$('input[name="name"]');
        if (nameInput) {
          await nameInput.type('Test Geofence');
        }
        
        const radiusInput = await this.page.$('input[name="radius"]');
        if (radiusInput) {
          await radiusInput.type('500');
        }
        
        await this.takeScreenshot('create-geofence-form');
        
        const saveButton = await this.page.$('button[type="submit"]') ||
                          await this.findButtonByText('Create');
        
        if (saveButton) {
          await saveButton.click();
          await this.sleep(2000);
          await this.takeScreenshot('geofence-created');
        }
      }
      
      logger.info(`[${this.name}] Create geofence test completed`);
    });
  }

  async testPrivacySettings() {
    await this.runTest('Privacy settings', async () => {
      await this.navigateTo('/privacy/settings');
      await this.sleep(2000);
      await this.takeScreenshot('privacy-settings');
      
      const locationToggle = await this.page.$('[data-testid="location-privacy"]') ||
                            await this.page.$('input[name="shareLocation"]');
      
      if (locationToggle) {
        await locationToggle.click();
        await this.sleep(1000);
        await this.takeScreenshot('privacy-toggled');
      }
      
      logger.info(`[${this.name}] Privacy settings test completed`);
    });
  }

  async testLocationHistory() {
    await this.runTest('Location history', async () => {
      await this.navigateTo('/privacy/history');
      await this.sleep(2000);
      await this.takeScreenshot('location-history');
      
      const hasHistory = await this.elementExists('[data-testid="location-history"]') ||
                        await this.elementExists('[class*="history"]');
      
      if (hasHistory) {
        logger.info(`[${this.name}] Location history loaded`);
      }
      
      logger.info(`[${this.name}] Location history test completed`);
    });
  }

  async testLocationAnalytics() {
    await this.runTest('Location analytics', async () => {
      await this.navigateTo('/analytics/location');
      await this.sleep(2000);
      await this.takeScreenshot('location-analytics');
      
      const hasAnalytics = await this.elementExists('[data-testid="analytics"]') ||
                          await this.elementExists('[class*="analytics"]');
      
      if (hasAnalytics) {
        logger.info(`[${this.name}] Location analytics loaded`);
      }
      
      logger.info(`[${this.name}] Location analytics test completed`);
    });
  }

  async test3DLocationView() {
    await this.runTest('3D location view', async () => {
      await this.navigateTo('/location');
      await this.sleep(2000);
      
      const view3DButton = await this.page.$('[data-testid="3d-view"]') ||
                          await this.findButtonByText('3D View');
      
      if (view3DButton) {
        await view3DButton.click();
        await this.sleep(3000);
        await this.takeScreenshot('3d-location-view');
      }
      
      logger.info(`[${this.name}] 3D location view test completed`);
    });
  }

  async testMapLayers() {
    await this.runTest('Map layers', async () => {
      await this.navigateTo('/map');
      await this.sleep(2000);
      
      const layersButton = await this.page.$('[data-testid="map-layers"]') ||
                          await this.page.$('button[aria-label*="layers"]') ||
                          await this.page.$('.leaflet-control-layers');
      
      if (layersButton) {
        await layersButton.click();
        await this.sleep(1000);
        await this.takeScreenshot('map-layers');
      }
      
      logger.info(`[${this.name}] Map layers test completed`);
    });
  }

  async testMapSearch() {
    await this.runTest('Map search', async () => {
      const searchInput = await this.page.$('input[placeholder*="search"]') ||
                         await this.page.$('[data-testid="map-search"]');
      
      if (searchInput) {
        await searchInput.type('Central Park, New York');
        await this.sleep(1000);
        await this.page.keyboard.press('Enter');
        await this.sleep(2000);
        await this.takeScreenshot('map-search-result');
      }
      
      logger.info(`[${this.name}] Map search test completed`);
    });
  }
}

module.exports = MapsLocationAgent;
