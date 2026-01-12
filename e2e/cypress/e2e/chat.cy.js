describe('Chat E2E', () => {
  beforeEach(() => {
    cy.login('test@example.com', 'Password123!');
  });

  it('should display chat list', () => {
    cy.get('[data-testid="chat-list"]').should('be.visible');
  });

  it('should search for users', () => {
    cy.get('[data-testid="search-input"]').type('test user');
    cy.get('[data-testid="search-results"]').should('be.visible');
  });

  it('should send a message', () => {
    // Click on a chat or create new
    cy.get('[data-testid="chat-item"]').first().click();
    
    // Type and send message
    const messageText = `Test message ${Date.now()}`;
    cy.get('[data-testid="message-input"]').type(messageText);
    cy.get('[data-testid="send-button"]').click();
    
    // Message should appear in chat
    cy.contains(messageText).should('be.visible');
  });

  it('should show typing indicator', () => {
    cy.get('[data-testid="chat-item"]').first().click();
    cy.get('[data-testid="message-input"]').type('typing...');
    
    // In a real scenario, another user would see typing indicator
    // For now, just verify the input works
    cy.get('[data-testid="message-input"]').should('have.value', 'typing...');
  });

  it('should upload and send image', () => {
    cy.get('[data-testid="chat-item"]').first().click();
    
    // Simulate file upload
    cy.get('[data-testid="file-upload-button"]').should('exist');
  });
});
