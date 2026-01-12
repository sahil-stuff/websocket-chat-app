describe('Stories E2E', () => {
  beforeEach(() => {
    cy.login('test@example.com', 'Password123!');
    cy.visit('/stories');
  });

  it('should display stories page', () => {
    cy.url().should('include', '/stories');
    cy.get('[data-testid="stories-container"]').should('exist');
  });

  it('should create a new story', () => {
    cy.get('[data-testid="create-story-button"]').click();
    
    // Add text to story
    cy.get('[data-testid="story-text-input"]').type('My test story!');
    
    // Publish story
    cy.get('[data-testid="publish-story-button"]').click();
    
    // Should return to stories view
    cy.url().should('include', '/stories');
  });

  it('should view a story', () => {
    cy.get('[data-testid="story-item"]').first().click();
    cy.get('[data-testid="story-viewer"]').should('be.visible');
  });

  it('should navigate through multiple stories', () => {
    cy.get('[data-testid="story-item"]').first().click();
    
    // Go to next story
    cy.get('[data-testid="next-story-button"]').click();
    
    // Story should change
    cy.get('[data-testid="story-viewer"]').should('be.visible');
  });
});
