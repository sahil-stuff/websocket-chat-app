/**
 * LS2-144: E2E Test — Navigation Flow Verification
 *
 * Verifies end-to-end navigation flows:
 * - Search Address → Navigate (geocode nav button)
 * - Search Place → Navigate (geocode result click)
 * - Marker → Navigate (friend, event, business via bottom sheet)
 *
 * For each flow verifies:
 * - Route generated (polyline visible on map)
 * - Route info visible (distance in km, ETA in min)
 * - Travel mode selector visible
 * - No console errors / uncaught exceptions
 *
 * Tested at desktop (1280x720) and mobile (375x667) viewports.
 */

const ROUTE_API_RESPONSE = {
  success: true,
  data: {
    geometry: {
      type: 'LineString',
      coordinates: [
        [77.209, 28.6139],
        [77.210, 28.615],
        [77.212, 28.617],
        [77.215, 28.618],
      ],
    },
    distance: 2450,
    duration: 1800,
  },
};

const GEOCODE_RESPONSE = {
  success: true,
  data: [
    {
      name: 'Connaught Place, New Delhi, India',
      lat: 28.6315,
      lng: 77.2167,
      address: 'Connaught Place, Central Delhi, New Delhi, India',
    },
    {
      name: 'India Gate, New Delhi, India',
      lat: 28.6129,
      lng: 77.2295,
      address: 'India Gate, New Delhi, India',
    },
  ],
};

function visitMapWithGeolocation(viewport) {
  const mockCoords = {
    latitude: 28.6139,
    longitude: 77.209,
    accuracy: 10,
    altitude: null,
    altitudeAccuracy: null,
    heading: null,
    speed: null,
  };

  cy.visit('/map', {
    onBeforeLoad(win) {
      const mockPosition = { coords: mockCoords, timestamp: Date.now() };
      cy.stub(win.navigator.geolocation, 'getCurrentPosition').callsFake((success) => {
        success(mockPosition);
      });
      cy.stub(win.navigator.geolocation, 'watchPosition').callsFake((success) => {
        success(mockPosition);
        return 1;
      });
      // Stub permissions API
      if (win.navigator.permissions) {
        cy.stub(win.navigator.permissions, 'query').resolves({
          state: 'granted',
          addEventListener: () => {},
        });
      }
    },
  });

  cy.get('.leaflet-container', { timeout: 10000 }).should('be.visible');
  cy.wait('@mapData');
}

describe('Navigation Flow Verification', () => {
  beforeEach(() => {
    cy.mockAuth();
    cy.mockMapAPI();
    cy.mockSocketIO();

    cy.intercept('GET', '**/api/location/privacy*', {
      statusCode: 200,
      body: { success: true, data: { ghostMode: false } },
    });

    cy.intercept('GET', '**/api/users/online*', {
      statusCode: 200,
      body: { success: true, data: [] },
    });

    cy.intercept('GET', '**/api/map/route*', {
      statusCode: 200,
      body: ROUTE_API_RESPONSE,
    }).as('routeApi');

    cy.intercept('GET', '**/api/location/search*', {
      statusCode: 200,
      body: GEOCODE_RESPONSE,
    }).as('geocodeApi');
  });

  describe('Desktop Viewport (1280x720)', () => {
    beforeEach(() => {
      cy.viewport(1280, 720);
    });

    it('Search Address → Navigate: route generated with ETA and distance', () => {
      visitMapWithGeolocation();

      // Type in search to trigger geocoding
      cy.get('.v2-floating-search-input').type('Connaught Place');

      // Wait for geocode results
      cy.get('.v2-floating-search-dropdown', { timeout: 5000 }).should('be.visible');
      cy.get('.v2-floating-search-geocode', { timeout: 5000 }).should('exist');

      // Click navigate button on geocode result
      cy.get('.v2-geocode-nav-btn').first().click({ force: true });

      // Verify route is generated
      cy.wait('@routeApi');

      // Verify route info visible (distance + ETA)
      cy.contains('km', { timeout: 5000 }).should('be.visible');
      cy.contains('min', { timeout: 5000 }).should('be.visible');

      // Verify polyline rendered on map
      cy.get('.leaflet-overlay-pane svg path, .leaflet-overlay-pane canvas', { timeout: 5000 })
        .should('exist');

      // Verify travel mode selector visible
      cy.get('[aria-label="Walk"]', { timeout: 5000 }).should('exist');
      cy.get('[aria-label="Cycle"]').should('exist');
      cy.get('[aria-label="Drive"]').should('exist');
    });

    it('Search Place → Navigate: geocode result triggers fly-to', () => {
      visitMapWithGeolocation();

      // Type in search
      cy.get('.v2-floating-search-input').type('India Gate');

      // Wait for geocode results
      cy.get('.v2-floating-search-dropdown', { timeout: 5000 }).should('be.visible');
      cy.get('.v2-floating-search-geocode', { timeout: 5000 }).should('exist');

      // Click the geocode result main button (fly-to)
      cy.get('.v2-geocode-item-main').first().click({ force: true });

      // Dropdown should close
      cy.get('.v2-floating-search-dropdown').should('not.exist');
    });

    it('Friend Marker → Navigate: route visible with distance and ETA', () => {
      visitMapWithGeolocation();

      // Click a friend marker on the map
      cy.get('.leaflet-marker-icon', { timeout: 10000 }).first().click({ force: true });

      // Bottom sheet should appear with actions
      cy.get('.v2-bottom-sheet-actions', { timeout: 5000 }).should('be.visible');

      // Click Navigate/Route button
      cy.get('.v2-bottom-sheet-action-btn').contains(/Navigate|Route/).click({ force: true });

      // Verify route is generated
      cy.wait('@routeApi');

      // Verify route info visible
      cy.contains('km', { timeout: 5000 }).should('be.visible');
      cy.contains('min', { timeout: 5000 }).should('be.visible');

      // Verify polyline rendered
      cy.get('.leaflet-overlay-pane svg path, .leaflet-overlay-pane canvas', { timeout: 5000 })
        .should('exist');
    });

    it('Event Marker → Navigate: route generated', () => {
      visitMapWithGeolocation();

      // Search for event to select it
      cy.get('.v2-floating-search-input').type('Tech Meetup');

      cy.get('.v2-floating-search-dropdown', { timeout: 5000 }).should('be.visible');
      cy.get('.v2-floating-search-item', { timeout: 5000 }).first().click({ force: true });

      // Bottom sheet should appear
      cy.get('.v2-bottom-sheet-actions', { timeout: 5000 }).should('be.visible');

      // Click Navigate
      cy.get('.v2-bottom-sheet-action-btn').contains(/Navigate|Route/).click({ force: true });

      // Verify route
      cy.wait('@routeApi');
      cy.contains('km', { timeout: 5000 }).should('be.visible');
      cy.contains('min', { timeout: 5000 }).should('be.visible');
    });

    it('Business Marker → Navigate: route generated', () => {
      visitMapWithGeolocation();

      // Search for business
      cy.get('.v2-floating-search-input').type('Coffee House');

      cy.get('.v2-floating-search-dropdown', { timeout: 5000 }).should('be.visible');
      cy.get('.v2-floating-search-item', { timeout: 5000 }).first().click({ force: true });

      // Bottom sheet should appear
      cy.get('.v2-bottom-sheet-actions', { timeout: 5000 }).should('be.visible');

      // Click Navigate
      cy.get('.v2-bottom-sheet-action-btn').contains(/Navigate|Route/).click({ force: true });

      // Verify route
      cy.wait('@routeApi');
      cy.contains('km', { timeout: 5000 }).should('be.visible');
      cy.contains('min', { timeout: 5000 }).should('be.visible');
    });

    it('Travel mode switch updates route', () => {
      visitMapWithGeolocation();

      // Trigger navigation via geocode nav button
      cy.get('.v2-floating-search-input').type('Connaught Place');
      cy.get('.v2-floating-search-geocode', { timeout: 5000 }).should('exist');
      cy.get('.v2-geocode-nav-btn').first().click({ force: true });
      cy.wait('@routeApi');

      // Verify walking mode is default
      cy.get('[aria-label="Walk"][aria-pressed="true"]').should('exist');

      // Switch to cycling
      cy.get('[aria-label="Cycle"]').click({ force: true });
      cy.wait('@routeApi');

      // Verify cycling is now active
      cy.get('[aria-label="Cycle"][aria-pressed="true"]').should('exist');

      // Switch to driving
      cy.get('[aria-label="Drive"]').click({ force: true });
      cy.wait('@routeApi');

      // Verify driving is now active
      cy.get('[aria-label="Drive"][aria-pressed="true"]').should('exist');
    });

    it('has no console errors during navigation', () => {
      const mockCoords = {
        latitude: 28.6139, longitude: 77.209, accuracy: 10,
        altitude: null, altitudeAccuracy: null, heading: null, speed: null,
      };

      cy.visit('/map', {
        onBeforeLoad(win) {
          cy.stub(win.console, 'error').as('consoleError');
          const mockPosition = { coords: mockCoords, timestamp: Date.now() };
          cy.stub(win.navigator.geolocation, 'getCurrentPosition').callsFake((success) => {
            success(mockPosition);
          });
          cy.stub(win.navigator.geolocation, 'watchPosition').callsFake((success) => {
            success(mockPosition);
            return 1;
          });
          if (win.navigator.permissions) {
            cy.stub(win.navigator.permissions, 'query').resolves({
              state: 'granted',
              addEventListener: () => {},
            });
          }
        },
      });

      cy.get('.leaflet-container', { timeout: 10000 }).should('be.visible');
      cy.wait('@mapData');

      // Trigger navigation
      cy.get('.v2-floating-search-input').type('Connaught Place');
      cy.get('.v2-floating-search-geocode', { timeout: 5000 }).should('exist');
      cy.get('.v2-geocode-nav-btn').first().click({ force: true });
      cy.wait('@routeApi');

      cy.contains('km', { timeout: 5000 }).should('be.visible');
      cy.wait(500);

      cy.get('@consoleError').then((stub) => {
        const criticalErrors = stub.args.filter((args) => {
          const msg = args.join(' ');
          if (msg.includes('socket') || msg.includes('Socket')) return false;
          if (msg.includes('favicon')) return false;
          if (msg.includes('ResizeObserver')) return false;
          if (msg.includes('net::ERR')) return false;
          if (msg.includes('AbortError')) return false;
          if (msg.includes('ECONNREFUSED')) return false;
          return true;
        });
        expect(criticalErrors.length).to.equal(0);
      });
    });

    it('has no uncaught exceptions during navigation', () => {
      cy.on('uncaught:exception', (err) => {
        if (err.message.includes('socket') || err.message.includes('Socket')) return false;
        if (err.message.includes('Network Error')) return false;
        if (err.message.includes('AbortError')) return false;
        if (err.message.includes('ECONNREFUSED')) return false;
        return true;
      });

      visitMapWithGeolocation();

      // Trigger navigation
      cy.get('.v2-floating-search-input').type('Connaught Place');
      cy.get('.v2-floating-search-geocode', { timeout: 5000 }).should('exist');
      cy.get('.v2-geocode-nav-btn').first().click({ force: true });
      cy.wait('@routeApi');

      cy.contains('km', { timeout: 5000 }).should('be.visible');
    });
  });

  describe('Mobile Viewport (375x667)', () => {
    beforeEach(() => {
      cy.viewport(375, 667);
    });

    it('Search Address → Navigate on mobile', () => {
      visitMapWithGeolocation();

      cy.get('.v2-floating-search-input').type('Connaught Place');
      cy.get('.v2-floating-search-geocode', { timeout: 5000 }).should('exist');
      cy.get('.v2-geocode-nav-btn').first().click({ force: true });

      cy.wait('@routeApi');
      cy.contains('km', { timeout: 5000 }).should('be.visible');
      cy.contains('min', { timeout: 5000 }).should('be.visible');
    });

    it('Friend Marker → Navigate on mobile', () => {
      visitMapWithGeolocation();

      // Click a marker
      cy.get('.leaflet-marker-icon', { timeout: 10000 }).first().click({ force: true });

      // Bottom sheet should appear
      cy.get('.v2-bottom-sheet-actions', { timeout: 5000 }).should('be.visible');

      // Click Navigate/Route
      cy.get('.v2-bottom-sheet-action-btn').contains(/Navigate|Route/).click({ force: true });

      cy.wait('@routeApi');
      cy.contains('km', { timeout: 5000 }).should('be.visible');
      cy.contains('min', { timeout: 5000 }).should('be.visible');
    });

    it('Travel mode selector works on mobile', () => {
      visitMapWithGeolocation();

      cy.get('.v2-floating-search-input').type('Connaught Place');
      cy.get('.v2-floating-search-geocode', { timeout: 5000 }).should('exist');
      cy.get('.v2-geocode-nav-btn').first().click({ force: true });
      cy.wait('@routeApi');

      // Verify travel mode buttons exist on mobile
      cy.get('[aria-label="Walk"]').should('exist');
      cy.get('[aria-label="Cycle"]').should('exist');
      cy.get('[aria-label="Drive"]').should('exist');

      // Switch mode
      cy.get('[aria-label="Drive"]').click({ force: true });
      cy.wait('@routeApi');
      cy.get('[aria-label="Drive"][aria-pressed="true"]').should('exist');
    });

    it('has no console errors on mobile navigation', () => {
      const mockCoords = {
        latitude: 28.6139, longitude: 77.209, accuracy: 10,
        altitude: null, altitudeAccuracy: null, heading: null, speed: null,
      };

      cy.visit('/map', {
        onBeforeLoad(win) {
          cy.stub(win.console, 'error').as('consoleError');
          const mockPosition = { coords: mockCoords, timestamp: Date.now() };
          cy.stub(win.navigator.geolocation, 'getCurrentPosition').callsFake((success) => {
            success(mockPosition);
          });
          cy.stub(win.navigator.geolocation, 'watchPosition').callsFake((success) => {
            success(mockPosition);
            return 1;
          });
          if (win.navigator.permissions) {
            cy.stub(win.navigator.permissions, 'query').resolves({
              state: 'granted',
              addEventListener: () => {},
            });
          }
        },
      });

      cy.get('.leaflet-container', { timeout: 10000 }).should('be.visible');
      cy.wait('@mapData');

      cy.get('.v2-floating-search-input').type('Connaught Place');
      cy.get('.v2-floating-search-geocode', { timeout: 5000 }).should('exist');
      cy.get('.v2-geocode-nav-btn').first().click({ force: true });
      cy.wait('@routeApi');

      cy.contains('km', { timeout: 5000 }).should('be.visible');
      cy.wait(500);

      cy.get('@consoleError').then((stub) => {
        const criticalErrors = stub.args.filter((args) => {
          const msg = args.join(' ');
          if (msg.includes('socket') || msg.includes('Socket')) return false;
          if (msg.includes('favicon')) return false;
          if (msg.includes('ResizeObserver')) return false;
          if (msg.includes('net::ERR')) return false;
          if (msg.includes('AbortError')) return false;
          if (msg.includes('ECONNREFUSED')) return false;
          return true;
        });
        expect(criticalErrors.length).to.equal(0);
      });
    });
  });
});
