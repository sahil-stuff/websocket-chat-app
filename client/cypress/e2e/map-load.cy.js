/**
 * LS2-140: E2E Test — Map Load and Marker Display
 *
 * Verifies the foundational map experience:
 * - Map container renders (Leaflet)
 * - Markers display for multiple service types
 * - Search bar is accessible
 * - Layer controls are accessible
 * - No console errors
 *
 * Tested at both desktop (1280x720) and mobile (375x667) viewports.
 */

describe('Map Load and Marker Display', () => {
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
  });

  describe('Desktop Viewport (1280x720)', () => {
    beforeEach(() => {
      cy.viewport(1280, 720);
    });

    it('renders the map container', () => {
      cy.visit('/map');
      cy.get('.leaflet-container', { timeout: 10000 }).should('exist').and('be.visible');
    });

    it('displays markers after data loads', () => {
      cy.visit('/map');
      cy.wait('@mapData');
      cy.get('.leaflet-container', { timeout: 10000 }).should('be.visible');
      cy.get('.leaflet-marker-icon, .leaflet-marker-pane *', { timeout: 10000 })
        .should('have.length.greaterThan', 0);
    });

    it('renders the search bar', () => {
      cy.visit('/map');
      cy.get('.leaflet-container', { timeout: 10000 }).should('be.visible');
      cy.get('.v2-floating-search', { timeout: 5000 }).should('exist').and('be.visible');
      cy.get('.v2-floating-search input, .v2-floating-search-input', { timeout: 5000 })
        .should('exist');
    });

    it('renders layer/floating controls', () => {
      cy.visit('/map');
      cy.get('.leaflet-container', { timeout: 10000 }).should('be.visible');
      cy.get('.v2-floating-controls-wrap', { timeout: 5000 }).should('exist').and('be.visible');
      cy.get('.v2-floating-control-btn').should('have.length.greaterThan', 0);
    });

    it('renders the category hub', () => {
      cy.visit('/map');
      cy.get('.leaflet-container', { timeout: 10000 }).should('be.visible');
      cy.get('.v2-category-hub, .v2-category-pill-bar', { timeout: 5000 }).should('exist');
    });

    it('has no critical console errors', () => {
      cy.on('window:before:load', (win) => {
        cy.stub(win.console, 'error').as('consoleError');
      });
      cy.visit('/map');
      cy.get('.leaflet-container', { timeout: 10000 }).should('be.visible');
      cy.wait('@mapData');
      cy.wait(1000);
      cy.get('@consoleError').then((stub) => {
        const criticalErrors = stub.args.filter((args) => {
          const msg = args.join(' ');
          if (msg.includes('socket') || msg.includes('Socket')) return false;
          if (msg.includes('favicon')) return false;
          if (msg.includes('ResizeObserver')) return false;
          if (msg.includes('net::ERR')) return false;
          return true;
        });
        expect(criticalErrors.length).to.equal(0);
      });
    });
  });

  describe('Mobile Viewport (375x667)', () => {
    beforeEach(() => {
      cy.viewport(375, 667);
    });

    it('renders the map container at mobile size', () => {
      cy.visit('/map');
      cy.get('.leaflet-container', { timeout: 10000 }).should('exist').and('be.visible');
    });

    it('displays markers on mobile', () => {
      cy.visit('/map');
      cy.wait('@mapData');
      cy.get('.leaflet-container', { timeout: 10000 }).should('be.visible');
      cy.get('.leaflet-marker-icon, .leaflet-marker-pane *', { timeout: 10000 })
        .should('have.length.greaterThan', 0);
    });

    it('renders the search bar on mobile', () => {
      cy.visit('/map');
      cy.get('.leaflet-container', { timeout: 10000 }).should('be.visible');
      cy.get('.v2-floating-search', { timeout: 5000 }).should('exist');
    });

    it('renders controls on mobile', () => {
      cy.visit('/map');
      cy.get('.leaflet-container', { timeout: 10000 }).should('be.visible');
      cy.get('.v2-floating-controls-wrap, .v2-floating-control-btn', { timeout: 5000 })
        .should('exist');
    });

    it('has no critical console errors on mobile', () => {
      cy.on('window:before:load', (win) => {
        cy.stub(win.console, 'error').as('consoleError');
      });
      cy.visit('/map');
      cy.get('.leaflet-container', { timeout: 10000 }).should('be.visible');
      cy.wait('@mapData');
      cy.wait(1000);
      cy.get('@consoleError').then((stub) => {
        const criticalErrors = stub.args.filter((args) => {
          const msg = args.join(' ');
          if (msg.includes('socket') || msg.includes('Socket')) return false;
          if (msg.includes('favicon')) return false;
          if (msg.includes('ResizeObserver')) return false;
          if (msg.includes('net::ERR')) return false;
          return true;
        });
        expect(criticalErrors.length).to.equal(0);
      });
    });
  });
});
