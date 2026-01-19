/**
 * Shared Application Constants
 * 
 * Platform-agnostic constants for React Web and React Native
 */

// ==========================================
// API Configuration
// ==========================================

/**
 * Base API URL
 * 
 * Development: http://localhost:3000
 * Production: Set via environment variable
 */
export const API_URL = process.env.REACT_APP_API_URL || 
                       process.env.API_URL || 
                       'http://localhost:3000';

/**
 * WebSocket URL
 * 
 * Development: ws://localhost:3000
 * Production: Set via environment variable
 */
export const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 
                          process.env.SOCKET_URL || 
                          'ws://localhost:3000';

/**
 * API Endpoints
 */
export const API_ENDPOINTS = {
  // Authentication
  AUTH: {
    LOGIN: '/api/auth/login',
    REGISTER: '/api/auth/register',
    LOGOUT: '/api/auth/logout',
    VERIFY_EMAIL: '/api/auth/verify-email',
    RESEND_VERIFICATION: '/api/auth/resend-verification',
    REFRESH_TOKEN: '/api/auth/refresh',
  },

  // User
  USER: {
    PROFILE: '/api/user/profile',
    UPDATE_PROFILE: '/api/user/profile',
    UPLOAD_AVATAR: '/api/user/avatar',
    SEARCH: '/api/user/search',
    SUGGESTIONS: '/api/user/suggestions',
  },

  // Posts
  POSTS: {
    CREATE: '/api/posts',
    GET_ALL: '/api/posts',
    GET_ONE: '/api/posts/:id',
    UPDATE: '/api/posts/:id',
    DELETE: '/api/posts/:id',
    LIKE: '/api/posts/:id/like',
    UNLIKE: '/api/posts/:id/unlike',
    COMMENT: '/api/posts/:id/comments',
  },

  // Stories
  STORIES: {
    CREATE: '/api/stories',
    GET_ALL: '/api/stories',
    GET_ONE: '/api/stories/:id',
    DELETE: '/api/stories/:id',
    VIEW: '/api/stories/:id/view',
  },

  // Chat
  CHAT: {
    CONVERSATIONS: '/api/chat/conversations',
    MESSAGES: '/api/chat/messages',
    SEND_MESSAGE: '/api/chat/messages',
    MARK_READ: '/api/chat/messages/:id/read',
  },

  // Notifications
  NOTIFICATIONS: {
    GET_ALL: '/api/notifications',
    MARK_READ: '/api/notifications/:id/read',
    MARK_ALL_READ: '/api/notifications/read-all',
    DELETE: '/api/notifications/:id',
  },

  // Groups
  GROUPS: {
    GET_ALL: '/api/groups',
    CREATE: '/api/groups',
    GET_ONE: '/api/groups/:id',
    UPDATE: '/api/groups/:id',
    DELETE: '/api/groups/:id',
    JOIN: '/api/groups/:id/join',
    LEAVE: '/api/groups/:id/leave',
  },
};

// ==========================================
// File Upload Limits
// ==========================================

/**
 * Maximum file sizes (in bytes)
 */
export const FILE_SIZE_LIMITS = {
  AVATAR: 5 * 1024 * 1024,        // 5 MB
  POST_IMAGE: 10 * 1024 * 1024,   // 10 MB
  POST_VIDEO: 50 * 1024 * 1024,   // 50 MB
  STORY_IMAGE: 10 * 1024 * 1024,  // 10 MB
  STORY_VIDEO: 30 * 1024 * 1024,  // 30 MB
  CHAT_FILE: 20 * 1024 * 1024,    // 20 MB
};

/**
 * Allowed file types
 */
export const ALLOWED_FILE_TYPES = {
  IMAGES: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'],
  VIDEOS: ['video/mp4', 'video/webm', 'video/quicktime'],
  DOCUMENTS: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
};

// ==========================================
// Pagination
// ==========================================

export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
  POSTS_PER_PAGE: 10,
  MESSAGES_PER_PAGE: 50,
  NOTIFICATIONS_PER_PAGE: 20,
};

// ==========================================
// Time Constants
// ==========================================

export const TIME_CONSTANTS = {
  STORY_DURATION: 24 * 60 * 60 * 1000,    // 24 hours in milliseconds
  TOKEN_REFRESH_INTERVAL: 14 * 60 * 1000,  // 14 minutes in milliseconds
  TYPING_TIMEOUT: 3000,                    // 3 seconds
  DEBOUNCE_DELAY: 300,                     // 300ms
};

// ==========================================
// WebSocket Events
// ==========================================

export const SOCKET_EVENTS = {
  // Connection
  CONNECT: 'connect',
  DISCONNECT: 'disconnect',
  ERROR: 'error',

  // Authentication
  AUTHENTICATE: 'authenticate',
  AUTHENTICATED: 'authenticated',

  // Messages
  NEW_MESSAGE: 'new_message',
  MESSAGE_READ: 'message_read',
  TYPING_START: 'typing_start',
  TYPING_STOP: 'typing_stop',

  // Notifications
  NEW_NOTIFICATION: 'new_notification',

  // User Status
  USER_ONLINE: 'user_online',
  USER_OFFLINE: 'user_offline',

  // Calls
  INCOMING_CALL: 'incoming_call',
  CALL_ACCEPTED: 'call_accepted',
  CALL_REJECTED: 'call_rejected',
  CALL_ENDED: 'call_ended',
};

// ==========================================
// UI Constants
// ==========================================

export const UI_CONSTANTS = {
  MAX_CAPTION_LENGTH: 2200,
  MAX_BIO_LENGTH: 150,
  MAX_USERNAME_LENGTH: 30,
  MIN_PASSWORD_LENGTH: 6,
  STORY_VIEW_DURATION: 5000,  // 5 seconds per story
};

// ==========================================
// Status Codes
// ==========================================

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  INTERNAL_SERVER_ERROR: 500,
};

// ==========================================
// Error Messages
// ==========================================

export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network error. Please check your connection.',
  UNAUTHORIZED: 'Please log in to continue.',
  FORBIDDEN: 'You do not have permission to perform this action.',
  NOT_FOUND: 'The requested resource was not found.',
  FILE_TOO_LARGE: 'File size exceeds the maximum allowed limit.',
  INVALID_FILE_TYPE: 'Invalid file type. Please select a different file.',
  GENERIC_ERROR: 'Something went wrong. Please try again.',
};

// ==========================================
// Validation Patterns
// ==========================================

export const VALIDATION_PATTERNS = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  USERNAME: /^[a-zA-Z0-9_]{3,30}$/,
  PHONE: /^\+?[\d\s-()]+$/,
};

// ==========================================
// Storage Keys
// ==========================================

export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  USER_DATA: 'user_data',
  THEME: 'theme',
  LANGUAGE: 'language',
};

// ==========================================
// Default Values
// ==========================================

export const DEFAULTS = {
  AVATAR: '/img/default-avatar.png',
  COVER_PHOTO: '/img/default-cover.jpg',
  THEME: 'light',
  LANGUAGE: 'en',
};
