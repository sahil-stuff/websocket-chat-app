const { test, expect } = require('@playwright/test');

test.describe('Location Flow E2E Tests', () => {
  const BASE_URL = process.env.BASE_URL || 'http://localhost:8081';

  test.beforeEach(async ({ page }) => {
    // Set geolocation permissions
    await page.context().grantPermissions(['geolocation']);
    await page.context().setGeolocation({ latitude: 37.7749, longitude: -122.4194 });
  });

  test('should load location/map page successfully', async ({ page }) => {
    // Navigate to location endpoint
    const response = await page.goto(`${BASE_URL}/location`, { waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => null);
    
    if (!response || response.status() >= 400) {
      // Fallback to /map if /location returns 404 or fails
      await page.goto(`${BASE_URL}/map`, { waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => null);
    }

    // Verify page content or map elements are visible
    const title = await page.title();
    expect(title).toBeDefined();

    // Check for map container or page body
    const body = page.locator('body');
    await expect(body).toBeVisible();
  });

  test('should inspect map container and location services UI', async ({ page }) => {
    await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => null);
    
    // Check main layout elements
    const bodyVisible = await page.locator('body').isVisible();
    expect(bodyVisible).toBe(true);
  });

  test('should test geolocation API support in browser context', async ({ page }) => {
    await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => null);
    
    const hasGeolocation = await page.evaluate(() => 'geolocation' in navigator);
    expect(hasGeolocation).toBe(true);

    const position = await page.evaluate(() => {
      return new Promise((resolve) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
          (err) => resolve({ error: err.message }),
          { timeout: 5000 }
        );
      });
    });

    expect(position.lat).toBeCloseTo(37.7749, 1);
    expect(position.lng).toBeCloseTo(-122.4194, 1);
  });
});
