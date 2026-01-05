/**
 * Global Profile Navigation Helper
 * Makes usernames clickable throughout the app
 */

// Global function to navigate to any user's profile
window.viewUserProfile = function(handle) {
    if (!handle) {
        console.error('No handle provided to viewUserProfile');
        return;
    }
    console.log('Navigating to profile:', handle);
    window.location.href = `profile-social.html?user=${handle}`;
};

// Make any element with user handle clickable
function makeProfileClickable(element, handle) {
    if (!element || !handle) return;
    
    element.style.cursor = 'pointer';
    element.style.textDecoration = 'underline';
    element.onclick = () => viewUserProfile(handle);
    element.title = `View ${handle}'s profile`;
}

// Auto-detect and make usernames clickable
function enableProfileNavigation() {
    // Find all elements with @username pattern
    const elements = document.querySelectorAll('[data-user-handle]');
    elements.forEach(el => {
        const handle = el.getAttribute('data-user-handle');
        if (handle) {
            makeProfileClickable(el, handle);
        }
    });
    
    // Find all elements with class 'username' or 'user-handle'
    const userElements = document.querySelectorAll('.username, .user-handle, .profile-link');
    userElements.forEach(el => {
        const handle = el.textContent.replace('@', '').trim();
        if (handle && handle !== 'undefined') {
            makeProfileClickable(el, handle);
        }
    });
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', enableProfileNavigation);
} else {
    enableProfileNavigation();
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { viewUserProfile, makeProfileClickable, enableProfileNavigation };
}