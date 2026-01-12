describe('Authentication E2E', () => {
  beforeEach(() => {
    cy.visit('/');
  });

  it('should redirect to login when not authenticated', () => {
    cy.url().should('include', '/login');
  });

  it('should register a new user', () => {
    cy.visit('/register');
    
    const userData = {
      name: 'Test User',
      email: `test${Date.now()}@example.com`,
      handle: `testuser${Date.now()}`,
      password: 'Password123!',
      dateOfBirth: '1990-01-01'
    };

    cy.register(userData);
    
    // Should redirect to home/chat after registration
    cy.url().should('not.include', '/register');
  });

  it('should login with valid credentials', () => {
    cy.login('test@example.com', 'Password123!');
    
    // Should see user dashboard/chat
    cy.get('[data-testid="chat-container"]', { timeout: 10000 }).should('exist');
  });

  it('should show error with invalid credentials', () => {
    cy.visit('/login');
    cy.get('input[name="email"]').type('invalid@example.com');
    cy.get('input[name="password"]').type('wrongpassword');
    cy.get('button[type="submit"]').click();
    
    // Should show error message
    cy.contains(/invalid|incorrect|wrong/i).should('be.visible');
  });

  it('should logout successfully', () => {
    cy.login('test@example.com', 'Password123!');
    cy.logout();
    cy.url().should('include', '/login');
  });
});
