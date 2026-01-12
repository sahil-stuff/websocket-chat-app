describe('Profile E2E', () => {
  beforeEach(() => {
    cy.login('test@example.com', 'Password123!');
  });

  it('should view own profile', () => {
    cy.visit('/profile');
    cy.get('[data-testid="profile-container"]').should('be.visible');
  });

  it('should edit profile', () => {
    cy.visit('/profile/edit');
    
    const newBio = `Updated bio ${Date.now()}`;
    cy.get('textarea[name="bio"]').clear().type(newBio);
    cy.get('button[type="submit"]').click();
    
    // Should show success message
    cy.contains(/saved|updated|success/i).should('be.visible');
  });

  it('should follow another user', () => {
    // Search for a user
    cy.get('[data-testid="search-input"]').type('another user');
    cy.get('[data-testid="user-result"]').first().click();
    
    // Click follow button
    cy.get('[data-testid="follow-button"]').click();
    
    // Button should change to following
    cy.get('[data-testid="following-button"]').should('exist');
  });

  it('should view followers and following', () => {
    cy.visit('/profile');
    cy.get('[data-testid="followers-count"]').click();
    cy.get('[data-testid="followers-list"]').should('be.visible');
    
    cy.go('back');
    cy.get('[data-testid="following-count"]').click();
    cy.get('[data-testid="following-list"]').should('be.visible');
  });
});
