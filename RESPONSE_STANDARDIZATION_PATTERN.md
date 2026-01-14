# API Response Standardization Pattern

This document provides code examples and patterns for standardizing API responses across the WebSocket Chat Application.

---

## Table of Contents
1. [Response Helper Functions](#response-helper-functions)
2. [Backend Pattern Examples](#backend-pattern-examples)
3. [Frontend Pattern Examples](#frontend-pattern-examples)
4. [Common Scenarios](#common-scenarios)
5. [Migration Checklist](#migration-checklist)

---

## Response Helper Functions

### Create Helper File

Create `/home/shahid/projects/WebSocket/utils/responseHelpers.js`:

```javascript
/**
 * API Response Helpers
 * Standardizes all API responses to consistent format
 */

/**
 * Send standardized success response
 * @param {Object} res - Express response object
 * @param {Object} data - Response data (optional)
 * @param {number} statusCode - HTTP status code (default 200)
 */
function sendSuccess(res, data = null, statusCode = 200) {
  const response = { success: true };
  
  // Only include data key if data is provided
  if (data !== null) {
    response.data = data;
  }
  
  return res.status(statusCode).json(response);
}

/**
 * Send standardized error response
 * @param {Object} res - Express response object
 * @param {string} message - Human-readable error message
 * @param {string} code - Error code from ERROR_CODES.md
 * @param {number} statusCode - HTTP status code (default 400)
 * @param {Object} details - Additional error details (optional)
 */
function sendError(res, message, code, statusCode = 400, details = null) {
  const response = {
    success: false,
    error: message,
    code: code
  };
  
  // Include details if provided
  if (details !== null) {
    response.details = details;
  }
  
  return res.status(statusCode).json(response);
}

/**
 * Send paginated success response
 * @param {Object} res - Express response object
 * @param {Array} items - Array of items
 * @param {Object} pagination - Pagination metadata
 */
function sendPaginated(res, items, pagination = {}) {
  return sendSuccess(res, {
    items,
    pagination: {
      total: pagination.total || items.length,
      hasMore: pagination.hasMore || false,
      page: pagination.page || 1,
      limit: pagination.limit || items.length
    }
  });
}

module.exports = {
  sendSuccess,
  sendError,
  sendPaginated
};
```

---

## Backend Pattern Examples

### Pattern 1: Simple Success Response

```javascript
const { sendSuccess, sendError } = require('./utils/responseHelpers');

// ❌ BEFORE
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: Date.now()
  });
});

// ✅ AFTER
app.get('/api/health', (req, res) => {
  sendSuccess(res, {
    status: 'ok',
    timestamp: Date.now(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0'
  });
});
```

### Pattern 2: Success with Data

```javascript
// ❌ BEFORE
app.get('/api/friends', authenticateToken, async (req, res) => {
  try {
    const friends = await getFriends(req.user.handle);
    res.json({ success: true, friends });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Failed to get friends' 
    });
  }
});

// ✅ AFTER
app.get('/api/friends', authenticateToken, async (req, res) => {
  try {
    const friends = await getFriends(req.user.handle);
    sendSuccess(res, { friends });
  } catch (error) {
    console.error('Get friends error:', error);
    sendError(res, 'Failed to get friends', 'SERVER_ERROR', 500);
  }
});
```

### Pattern 3: Validation Errors

```javascript
// ❌ BEFORE
app.post('/api/register', async (req, res) => {
  const { email, password, handle } = req.body;
  
  if (!email || !password || !handle) {
    return res.status(400).json({ 
      success: false, 
      message: 'All fields required' 
    });
  }
  // ... rest of code
});

// ✅ AFTER
app.post('/api/register', async (req, res) => {
  const { email, password, handle } = req.body;
  
  if (!email || !password || !handle) {
    return sendError(
      res, 
      'All fields required', 
      'VALIDATION_MISSING_FIELD', 
      400
    );
  }
  // ... rest of code
});
```

### Pattern 4: Resource Not Found

```javascript
// ❌ BEFORE
app.get('/api/profile/:handle', authenticateToken, async (req, res) => {
  try {
    const user = await User.findOne({ handle: req.params.handle });
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching profile' 
    });
  }
});

// ✅ AFTER
app.get('/api/profile/:handle', authenticateToken, async (req, res) => {
  try {
    const user = await User.findOne({ handle: req.params.handle });
    if (!user) {
      return sendError(res, 'User not found', 'USER_NOT_FOUND', 404);
    }
    sendSuccess(res, { user });
  } catch (err) {
    console.error('Get profile error:', err);
    sendError(res, 'Error fetching profile', 'SERVER_ERROR', 500);
  }
});
```

### Pattern 5: Authorization Errors

```javascript
// ❌ BEFORE
app.post('/api/posts/delete', authenticateToken, async (req, res) => {
  const post = await Post.findById(req.body.postId);
  
  if (post.author !== req.user.handle) {
    return res.status(403).json({ 
      success: false, 
      message: 'Not authorized to delete this post' 
    });
  }
  // ... delete logic
});

// ✅ AFTER
app.post('/api/posts/delete', authenticateToken, async (req, res) => {
  const post = await Post.findById(req.body.postId);
  
  if (post.author !== req.user.handle) {
    return sendError(
      res, 
      'Not authorized to delete this post', 
      'PERMISSION_NOT_OWNER', 
      403
    );
  }
  // ... delete logic
});
```

### Pattern 6: Duplicate/Conflict Errors

```javascript
// ❌ BEFORE
app.post('/api/register', async (req, res) => {
  const existingEmail = await User.findOne({ email: req.body.email });
  if (existingEmail) {
    return res.status(409).json({ 
      success: false, 
      message: 'Email already registered' 
    });
  }
  // ... rest of registration
});

// ✅ AFTER
app.post('/api/register', async (req, res) => {
  const existingEmail = await User.findOne({ email: req.body.email });
  if (existingEmail) {
    return sendError(
      res, 
      'Email already registered', 
      'USER_EMAIL_EXISTS', 
      409
    );
  }
  // ... rest of registration
});
```

### Pattern 7: No Content Success

```javascript
// ❌ BEFORE
app.post('/api/stories/:storyId/view', authenticateToken, async (req, res) => {
  // Update view count
  await Story.findByIdAndUpdate(req.params.storyId, {
    $inc: { views: 1 }
  });
  res.json({ success: true });
});

// ✅ AFTER
app.post('/api/stories/:storyId/view', authenticateToken, async (req, res) => {
  // Update view count
  await Story.findByIdAndUpdate(req.params.storyId, {
    $inc: { views: 1 }
  });
  sendSuccess(res); // No data needed
});
```

### Pattern 8: Paginated Responses

```javascript
const { sendPaginated } = require('./utils/responseHelpers');

// ❌ BEFORE
app.get('/api/messages/:chatId', authenticateToken, async (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  const skip = parseInt(req.query.skip) || 0;
  
  const msgs = await Message.find({ chatId: req.params.chatId })
    .sort({ timestamp: -1 })
    .limit(limit)
    .skip(skip);
  
  const total = await Message.countDocuments({ chatId: req.params.chatId });
  
  res.json({ 
    success: true, 
    messages: msgs.reverse(),
    hasMore: skip + msgs.length < total,
    total
  });
});

// ✅ AFTER
app.get('/api/messages/:chatId', authenticateToken, async (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  const skip = parseInt(req.query.skip) || 0;
  
  const msgs = await Message.find({ chatId: req.params.chatId })
    .sort({ timestamp: -1 })
    .limit(limit)
    .skip(skip);
  
  const total = await Message.countDocuments({ chatId: req.params.chatId });
  
  sendPaginated(res, msgs.reverse(), {
    total,
    hasMore: skip + msgs.length < total,
    page: Math.floor(skip / limit) + 1,
    limit
  });
});
```

---

## Frontend Pattern Examples

### Pattern 1: Update API Service Functions

```javascript
// ❌ BEFORE - services/userService.js
export const getFriends = () => {
  return api.get('/friends')
    .then(response => {
      if (response.data.success) {
        return response.data.friends; // Direct access
      }
      throw new Error(response.data.message);
    });
};

// ✅ AFTER - services/userService.js
export const getFriends = () => {
  return api.get('/friends')
    .then(response => {
      if (response.data.success) {
        return response.data.data.friends; // Access via .data
      }
      throw new Error(response.data.error);
    });
};
```

### Pattern 2: Centralized Response Handler

```javascript
// Create utils/apiResponseHandler.js
export function handleApiResponse(response) {
  if (response.data.success) {
    return response.data.data; // Return just the data
  }
  throw {
    message: response.data.error,
    code: response.data.code,
    details: response.data.details
  };
}

// Usage in service
import { handleApiResponse } from '../utils/apiResponseHandler';

export const getFriends = () => {
  return api.get('/friends').then(handleApiResponse);
};

// Now returns directly: { friends: [...] }
```

### Pattern 3: Error Handler

```javascript
// Create utils/apiErrorHandler.js
export function handleApiError(error, navigate, showNotification) {
  const { code, error: message } = error.response?.data || {};
  
  // Handle auth errors
  if (code === 'AUTH_INVALID_TOKEN' || code === 'AUTH_TOKEN_EXPIRED') {
    showNotification('Session expired. Please log in again.', 'error');
    localStorage.removeItem('token');
    navigate('/login');
    return;
  }
  
  // Handle specific errors
  const errorMessages = {
    'USER_NOT_FOUND': 'User not found',
    'PERMISSION_DENIED': 'You do not have permission for this action',
    'VALIDATION_MISSING_FIELD': 'Please fill in all required fields',
    'USER_EMAIL_EXISTS': 'This email is already registered',
    'STATE_ALREADY_FRIENDS': 'You are already friends with this user'
  };
  
  const displayMessage = errorMessages[code] || message || 'An error occurred';
  showNotification(displayMessage, 'error');
}

// Usage in component
import { handleApiError } from '../utils/apiErrorHandler';

const handleFriendRequest = async (userHandle) => {
  try {
    await sendFriendRequest(userHandle);
    showNotification('Friend request sent!', 'success');
  } catch (error) {
    handleApiError(error, navigate, showNotification);
  }
};
```

### Pattern 4: Component Example

```javascript
// ❌ BEFORE - pages/Friends.jsx
const loadFriends = async () => {
  try {
    const response = await axios.get(`${API_URL}/api/friends`, { headers });
    if (response.data.success) {
      setFriends(response.data.friends); // Direct access
    }
  } catch (error) {
    console.error('Error loading friends:', error);
    setError(error.response?.data?.message || 'Failed to load friends');
  }
};

// ✅ AFTER - pages/Friends.jsx
const loadFriends = async () => {
  try {
    const response = await axios.get(`${API_URL}/api/friends`, { headers });
    if (response.data.success) {
      setFriends(response.data.data.friends); // Access via .data
    }
  } catch (error) {
    console.error('Error loading friends:', error);
    const errorMessage = error.response?.data?.error || 'Failed to load friends';
    const errorCode = error.response?.data?.code;
    setError(errorMessage);
    
    // Handle specific error codes
    if (errorCode === 'AUTH_INVALID_TOKEN') {
      navigate('/login');
    }
  }
};
```

---

## Common Scenarios

### Scenario 1: Empty Results

```javascript
// ✅ Return empty array wrapped in data
app.get('/api/restricted', authenticateToken, async (req, res) => {
  try {
    const user = await User.findOne({ handle: req.query.handle });
    if (!user) {
      return sendSuccess(res, { restrictedUsers: [] });
    }
    const restrictedUsers = user.blockedUsers || [];
    sendSuccess(res, { restrictedUsers });
  } catch (err) {
    sendError(res, 'Failed to get restricted users', 'SERVER_ERROR', 500);
  }
});
```

### Scenario 2: Multiple Data Fields

```javascript
// ✅ Include all data in data object
app.get('/api/profile-social/:handle', authenticateToken, async (req, res) => {
  try {
    const user = await User.findOne({ handle: req.params.handle });
    if (!user) {
      return sendError(res, 'User not found', 'USER_NOT_FOUND', 404);
    }
    
    const friendshipStatus = await getFriendshipStatus(
      req.user.handle, 
      req.params.handle
    );
    
    sendSuccess(res, { 
      profile: user,
      friendshipStatus 
    });
  } catch (error) {
    sendError(res, 'Failed to get profile', 'SERVER_ERROR', 500);
  }
});
```

### Scenario 3: File Upload Success

```javascript
// ✅ Return upload details
app.post('/api/upload-audio', authenticateToken, uploadAudio.single('audio'), 
  async (req, res) => {
    try {
      if (!req.file) {
        return sendError(
          res, 
          'No audio file uploaded', 
          'UPLOAD_NO_FILE', 
          400
        );
      }
      
      sendSuccess(res, {
        audioPath: 'uploads/' + req.file.filename,
        duration: parseFloat(req.body.duration) || 0
      });
    } catch (err) {
      sendError(res, 'Error uploading audio', 'UPLOAD_FAILED', 500);
    }
  }
);
```

### Scenario 4: Login/Register Success

```javascript
// ✅ Include token and user data
app.post('/api/login', async (req, res) => {
  try {
    const user = await authenticateUser(req.body.email, req.body.password);
    
    if (!user) {
      return sendError(
        res, 
        'Invalid credentials', 
        'AUTH_INVALID_CREDENTIALS', 
        401
      );
    }
    
    const token = generateToken(user);
    
    sendSuccess(res, {
      token,
      user: {
        handle: user.handle,
        name: user.name,
        email: user.email,
        photo: user.photo
      }
    });
  } catch (err) {
    sendError(res, 'Error logging in', 'SERVER_ERROR', 500);
  }
});
```

---

## Migration Checklist

### For Each Route:

#### Backend Changes:
- [ ] Import `sendSuccess` and `sendError` from utils
- [ ] Replace `res.json({ success: true, ... })` with `sendSuccess(res, { ... })`
- [ ] Replace `res.json({ success: false, message: ... })` with `sendError(res, message, code, status)`
- [ ] Add appropriate error codes from ERROR_CODES.md
- [ ] Wrap data in `data` object for success responses
- [ ] Use `error` instead of `message` for errors
- [ ] Test the route with Postman/curl

#### Frontend Changes:
- [ ] Update service functions to access `response.data.data` instead of direct fields
- [ ] Update error handling to use `error` field instead of `message`
- [ ] Add error code handling where appropriate
- [ ] Update component state parsing
- [ ] Test the feature in browser

#### Testing:
- [ ] Test success response format
- [ ] Test error response format
- [ ] Test error codes are correct
- [ ] Test frontend displays data correctly
- [ ] Test frontend handles errors correctly
- [ ] Test edge cases (empty results, missing fields, etc.)

---

## Quick Reference

### Success Response Template
```javascript
sendSuccess(res, {
  // Your data here
  user: userData,
  friends: friendsList
});
```

### Error Response Template
```javascript
sendError(
  res, 
  'Human-readable message', 
  'ERROR_CODE', 
  statusCode
);
```

### Common Error Codes Quick List
- `AUTH_INVALID_TOKEN` (403)
- `USER_NOT_FOUND` (404)
- `VALIDATION_MISSING_FIELD` (400)
- `PERMISSION_NOT_OWNER` (403)
- `SERVER_ERROR` (500)

See [ERROR_CODES.md](./ERROR_CODES.md) for complete list.

---

**Document Version:** 1.0  
**Created:** January 14, 2026  
**Last Updated:** January 14, 2026
