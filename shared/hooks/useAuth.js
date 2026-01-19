import { useState, useEffect, useCallback } from 'react';

/**
 * useAuth - Authentication Business Logic Hook
 * 
 * Platform-agnostic authentication logic for React Web & React Native
 * Handles login, registration, logout, token management, and session persistence
 * 
 * @returns {Object} Authentication state and methods
 * @property {Object|null} user - Current authenticated user
 * @property {string|null} token - JWT authentication token
 * @property {boolean} isAuthenticated - Whether user is logged in
 * @property {boolean} loading - Loading state for auth operations
 * @property {string|null} error - Error message if any
 * @property {Function} login - Login with email/password
 * @property {Function} register - Register new user
 * @property {Function} logout - Logout current user
 * @property {Function} refreshToken - Refresh authentication token
 * @property {Function} checkAuth - Check if user is authenticated
 * @property {Function} clearError - Clear error state
 * 
 * @example
 * ```javascript
 * function LoginScreen() {
 *   const { login, loading, error, isAuthenticated } = useAuth();
 *   
 *   const handleLogin = async (credentials) => {
 *     const success = await login(credentials);
 *     if (success) navigate('/home');
 *   };
 *   
 *   return (
 *     <LoginForm onSubmit={handleLogin} loading={loading} error={error} />
 *   );
 * }
 * ```
 */
export const useAuth = () => {
  // State
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [initializing, setInitializing] = useState(true);

  // API URL - works for both web and mobile
  const API_URL = typeof process !== 'undefined' && process.env?.REACT_APP_API_URL 
    ? process.env.REACT_APP_API_URL 
    : 'http://localhost:3000';

  /**
   * Storage abstraction - works with localStorage (web) and AsyncStorage (React Native)
   */
  const storage = {
    getItem: async (key) => {
      if (typeof localStorage !== 'undefined') {
        return localStorage.getItem(key);
      }
      // React Native AsyncStorage will be injected here
      return null;
    },
    setItem: async (key, value) => {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, value);
      }
      // React Native AsyncStorage will be injected here
    },
    removeItem: async (key) => {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(key);
      }
      // React Native AsyncStorage will be injected here
    }
  };

  /**
   * Initialize auth state from storage on mount
   */
  useEffect(() => {
    const initAuth = async () => {
      try {
        const storedToken = await storage.getItem('token');
        const storedUser = await storage.getItem('user');

        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
          setIsAuthenticated(true);
        }
      } catch (err) {
        console.error('Failed to initialize auth:', err);
      } finally {
        setInitializing(false);
      }
    };

    initAuth();
  }, []);

  /**
   * Login with email and password
   * 
   * @param {Object} credentials - Login credentials
   * @param {string} credentials.email - User email
   * @param {string} credentials.password - User password
   * @returns {Promise<boolean>} Success status
   */
  const login = useCallback(async (credentials) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/api/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }

      if (data.success && data.token) {
        // Store token and user
        await storage.setItem('token', data.token);
        await storage.setItem('user', JSON.stringify(data.user));

        // Update state
        setToken(data.token);
        setUser(data.user);
        setIsAuthenticated(true);

        return true;
      } else {
        throw new Error('Invalid response from server');
      }
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setLoading(false);
    }
  }, [API_URL]);

  /**
   * Register new user
   * 
   * @param {Object} userData - Registration data
   * @param {string} userData.name - User's full name
   * @param {string} userData.email - User's email
   * @param {string} userData.password - User's password
   * @param {string} userData.handle - User's unique handle
   * @param {string} userData.dateOfBirth - User's date of birth
   * @param {File} [userData.profilePicture] - Optional profile picture
   * @returns {Promise<boolean>} Success status
   */
  const register = useCallback(async (userData) => {
    setLoading(true);
    setError(null);

    try {
      // Create FormData for file upload support
      const formData = new FormData();
      Object.keys(userData).forEach(key => {
        if (userData[key] !== null && userData[key] !== undefined) {
          formData.append(key, userData[key]);
        }
      });

      const response = await fetch(`${API_URL}/api/register`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Registration failed');
      }

      if (data.success) {
        // If backend returns token (auto-login)
        if (data.token) {
          await storage.setItem('token', data.token);
          await storage.setItem('user', JSON.stringify(data.user));
          setToken(data.token);
          setUser(data.user);
          setIsAuthenticated(true);
        }

        return true;
      } else {
        throw new Error('Invalid response from server');
      }
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setLoading(false);
    }
  }, [API_URL]);

  /**
   * Logout current user
   * 
   * @returns {Promise<boolean>} Success status
   */
  const logout = useCallback(async () => {
    setLoading(true);

    try {
      // Call logout API if token exists
      if (token) {
        await fetch(`${API_URL}/api/auth/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });
      }

      // Clear storage
      await storage.removeItem('token');
      await storage.removeItem('user');

      // Clear state
      setToken(null);
      setUser(null);
      setIsAuthenticated(false);

      return true;
    } catch (err) {
      console.error('Logout error:', err);
      // Still clear local state even if API call fails
      await storage.removeItem('token');
      await storage.removeItem('user');
      setToken(null);
      setUser(null);
      setIsAuthenticated(false);
      return true;
    } finally {
      setLoading(false);
    }
  }, [API_URL, token]);

  /**
   * Refresh authentication token
   * 
   * @param {string} refreshToken - Refresh token
   * @returns {Promise<boolean>} Success status
   */
  const refreshToken = useCallback(async (refreshToken) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/api/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Token refresh failed');
      }

      if (data.success && data.data.token) {
        // Update token
        await storage.setItem('token', data.data.token);
        setToken(data.data.token);

        // Update refresh token if provided
        if (data.data.refreshToken) {
          await storage.setItem('refreshToken', data.data.refreshToken);
        }

        return true;
      } else {
        throw new Error('Invalid refresh response');
      }
    } catch (err) {
      setError(err.message);
      // If refresh fails, logout user
      await logout();
      return false;
    } finally {
      setLoading(false);
    }
  }, [API_URL, logout]);

  /**
   * Check if user is authenticated
   * 
   * @returns {boolean} Authentication status
   */
  const checkAuth = useCallback(() => {
    return isAuthenticated && !!token && !!user;
  }, [isAuthenticated, token, user]);

  /**
   * Update user data in state and storage
   * 
   * @param {Object} updates - User data updates
   * @returns {Promise<void>}
   */
  const updateUser = useCallback(async (updates) => {
    if (!user) return;

    const updatedUser = { ...user, ...updates };
    await storage.setItem('user', JSON.stringify(updatedUser));
    setUser(updatedUser);
  }, [user]);

  /**
   * Clear error state
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Get authentication headers for API requests
   * 
   * @returns {Object} Headers object
   */
  const getAuthHeaders = useCallback(() => {
    if (!token) return {};
    
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
  }, [token]);

  return {
    // State
    user,
    token,
    isAuthenticated,
    loading,
    error,
    initializing,
    
    // Methods
    login,
    register,
    logout,
    refreshToken,
    checkAuth,
    updateUser,
    clearError,
    getAuthHeaders,
  };
};

export default useAuth;
