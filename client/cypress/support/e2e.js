Cypress.Commands.add('mockAuth', () => {
  const mockUser = {
    _id: '507f1f77bcf86cd799439011',
    name: 'Test User',
    handle: 'testuser',
    email: 'test@example.com',
    avatar: null,
    bio: 'Test user for E2E',
  };
  const mockToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjUwN2YxZjc3YmNmODZjZDc5OTQzOTAxMSIsImVtYWlsIjoidGVzdEBleGFtcGxlLmNvbSIsImlhdCI6OTk5OTk5OTk5OSwiZXhwIjo5OTk5OTk5OTk5fQ.fake-signature-for-e2e';

  window.localStorage.setItem('user', JSON.stringify(mockUser));
  window.localStorage.setItem('token', mockToken);
});

Cypress.Commands.add('mockGeolocation', (lat = 28.6139, lng = 77.209) => {
  cy.window().then((win) => {
    const mockPosition = {
      coords: {
        latitude: lat,
        longitude: lng,
        accuracy: 10,
        altitude: null,
        altitudeAccuracy: null,
        heading: null,
        speed: null,
      },
      timestamp: Date.now(),
    };

    cy.stub(win.navigator.geolocation, 'getCurrentPosition').callsFake((success) => {
      success(mockPosition);
    });

    cy.stub(win.navigator.geolocation, 'watchPosition').callsFake((success) => {
      success(mockPosition);
      return 1;
    });
  });
});

Cypress.Commands.add('mockMapAPI', () => {
  cy.intercept('GET', '**/api/map/data*', {
    statusCode: 200,
    body: {
      success: true,
      data: {
        friends: [
          {
            _id: 'friend-1',
            name: 'Alice Johnson',
            handle: 'alice',
            avatar: null,
            location: { coordinates: [77.215, 28.618] },
            isOnline: true,
          },
          {
            _id: 'friend-2',
            name: 'Bob Smith',
            handle: 'bob',
            avatar: null,
            location: { coordinates: [77.205, 28.610] },
            isOnline: false,
          },
        ],
        events: [
          {
            _id: 'event-1',
            title: 'Tech Meetup',
            location: { coordinates: [77.220, 28.625] },
            date: new Date(Date.now() + 86400000).toISOString(),
            attendees: 42,
          },
        ],
        businesses: [
          {
            _id: 'biz-1',
            name: 'Coffee House',
            category: 'cafe',
            location: { coordinates: [77.212, 28.612] },
            rating: 4.5,
          },
        ],
        groups: [
          {
            _id: 'group-1',
            name: 'Running Club',
            location: { coordinates: [77.200, 28.620] },
            memberCount: 15,
          },
        ],
      },
    },
  }).as('mapData');
});

Cypress.Commands.add('mockSocketIO', () => {
  cy.intercept('GET', '**/socket.io/*', { statusCode: 200, body: '' });
  cy.intercept('POST', '**/socket.io/*', { statusCode: 200, body: '' });
});
