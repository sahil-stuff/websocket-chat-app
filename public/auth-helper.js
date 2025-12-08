/**
 * Authentication Helper Utility
 * Provides functions for JWT-authenticated API calls
 */

// Get JWT token from localStorage
function getToken() {
    return localStorage.getItem('token');
}

// Check if user is authenticated
function isAuthenticated() {
    return !!getToken();
}

// Redirect to login if not authenticated
function requireAuth() {
    if (!isAuthenticated()) {
        window.location.href = '/login.html';
        return false;
    }
    return true;
}

// Logout function - clear token and redirect
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('chatHandle');
    window.location.href = '/login.html';
}

// Make authenticated fetch request with JWT token
async function fetchWithAuth(url, options = {}) {
    const token = getToken();
    
    // If no token and this isn't a public endpoint, redirect to login
    const publicEndpoints = ['/api/login', '/api/register', '/api/verify-email', '/api/validate-email', '/api/get-security-questions', '/api/reset-password-security'];
    const isPublic = publicEndpoints.some(endpoint => url.includes(endpoint));
    
    if (!token && !isPublic) {
        console.warn('No authentication token found, redirecting to login');
        logout();
        throw new Error('Authentication required');
    }
    
    // Add Authorization header if token exists
    const headers = options.headers || {};
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    
    // Merge headers
    options.headers = headers;
    
    try {
        const response = await fetch(url, options);
        
        // Handle 401 Unauthorized - token expired or invalid
        if (response.status === 401) {
            console.warn('Authentication failed, redirecting to login');
            logout();
            throw new Error('Authentication failed');
        }
        
        // Handle 403 Forbidden
        if (response.status === 403) {
            throw new Error('Access forbidden');
        }
        
        return response;
    } catch (error) {
        // Network error or other issues
        console.error('Fetch error:', error);
        throw error;
    }
}

// Make authenticated GET request
async function getWithAuth(url) {
    return fetchWithAuth(url, { method: 'GET' });
}

// Make authenticated POST request
async function postWithAuth(url, body) {
    const options = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    };
    return fetchWithAuth(url, options);
}

// Make authenticated POST request with FormData (for file uploads)
async function postFormDataWithAuth(url, formData) {
    const options = {
        method: 'POST',
        body: formData
        // Don't set Content-Type header - browser will set it with boundary
    };
    return fetchWithAuth(url, options);
}

// Make authenticated DELETE request
async function deleteWithAuth(url, body = null) {
    const options = {
        method: 'DELETE'
    };
    if (body) {
        options.headers = { 'Content-Type': 'application/json' };
        options.body = JSON.stringify(body);
    }
    return fetchWithAuth(url, options);
}

// Export functions for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        getToken,
        isAuthenticated,
        requireAuth,
        logout,
        fetchWithAuth,
        getWithAuth,
        postWithAuth,
        postFormDataWithAuth,
        deleteWithAuth
    };
}
