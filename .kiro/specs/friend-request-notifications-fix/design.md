# Design Document: Friend Request Notifications Fix

## Overview

This design addresses the critical failure in the friend request notification system where notifications are not being created or delivered in real-time. The root cause analysis reveals that while the notification service code appears correct, there are potential issues with:

1. **Notification creation validation**: The `createNotification` function may be failing validation checks
2. **WebSocket room management**: Users may not be properly joined to their user-specific rooms
3. **Error handling**: Errors are being caught and logged but not properly propagated
4. **Frontend event listeners**: The Socket.IO event listeners may not be properly configured

The fix will ensure that:
- Notification records are successfully created in MongoDB
- WebSocket events are emitted to the correct user rooms
- Frontend components receive and display notifications in real-time
- Comprehensive error logging helps diagnose future issues

## Architecture

### System Components

```
┌─────────────────┐
│  Friend Service │
│                 │
│ sendFriendReq() │
└────────┬────────┘
         │
         │ calls
         ▼
┌─────────────────────────┐
│  Notification Service   │
│                         │
│ createFriendRequest     │
│ Notification()          │
│                         │
│ 1. Validate fields      │
│ 2. Create in DB         │
│ 3. Emit via WebSocket   │
└────────┬────────────────┘
         │
         │ emits to
         ▼
┌─────────────────────────┐
│   WebSocket Server      │
│                         │
│ io.to(`user:${id}`)     │
│   .emit('notification   │
│         :new', data)    │
└────────┬────────────────┘
         │
         │ delivers to
         ▼
┌─────────────────────────┐
│   Socket Service        │
│   (Frontend)            │
│                         │
│ on('notification:new')  │
│   → dispatch to Redux   │
└────────┬────────────────┘
         │
         │ updates
         ▼
┌─────────────────────────┐
│   Notification Bell     │
│   Component             │
│                         │
│ - Shows red badge       │
│ - Displays count        │
│ - Opens dropdown        │
└─────────────────────────┘
```

### Data Flow

1. **Friend Request Sent**
   - User A sends friend request to User B
   - `friendService.sendFriendRequest(handleA, handleB)` is called
   - Friend request record created in database

2. **Notification Creation**
   - `notificationService.createFriendRequestNotification(recipientId, senderId, senderHandle)` is called
   - Notification data validated (recipient, type, title, message required)
   - Category determined from type ("friend_request" → "social")
   - Notification record created in MongoDB with all fields

3. **WebSocket Emission**
   - `global.io.to(`user:${recipientId}`).emit('notification:new', data)` is called
   - Event payload includes: id, type, category, title, message, sender, actionUrl, priority, icon, image, color, createdAt
   - Event delivered to all sockets in the user's room

4. **Frontend Reception**
   - Socket.IO client receives `notification:new` event
   - `socketService` dispatches `addNotification(notification)` to Redux
   - Redux store updates notifications array and unread count

5. **UI Update**
   - `NotificationBell` component reads unread count from Redux
   - Red badge appears with count
   - Pulse animation triggers
   - Dropdown shows notification when clicked

## Components and Interfaces

### Backend Components

#### NotificationService

**File**: `src/services/notificationService.js`

**Key Functions**:

```javascript
/**
 * Create a new notification
 * @param {Object} data - Notification data
 * @param {string} data.recipient - Recipient user ID (REQUIRED)
 * @param {string} data.sender - Sender user ID (optional)
 * @param {string} data.type - Notification type (REQUIRED)
 * @param {string} data.title - Notification title (REQUIRED)
 * @param {string} data.message - Notification message (REQUIRED)
 * @param {Object} data.actionUrl - Action URL (optional)
 * @param {string} data.priority - Priority level (optional, default: 'normal')
 * @returns {Promise<Object>} Created notification
 */
exports.createNotification = async (data) => {
  // 1. Validate required fields
  // 2. Determine category from type
  // 3. Create notification in database
  // 4. Emit WebSocket event
  // 5. Return notification object
}

/**
 * Create friend request notification
 * @param {string} recipientId - Recipient user ID
 * @param {string} senderId - Sender user ID
 * @param {string} senderHandle - Sender handle
 * @returns {Promise<Object>} Created notification
 */
exports.createFriendRequestNotification = async (recipientId, senderId, senderHandle) => {
  return exports.createNotification({
    recipient: recipientId,
    sender: senderId,
    type: 'friend_request',
    title: 'New Friend Request',
    message: `${senderHandle} sent you a friend request`,
    actionUrl: '/friends/requests',
    actionType: 'navigate',
    priority: 'normal',
    icon: 'user-plus',
    color: '#0d59f2'
  });
}
```

**Issues to Fix**:
1. Ensure `global.io` is properly initialized before use
2. Add validation for ObjectId format on recipient/sender
3. Improve error messages for debugging
4. Add retry logic for WebSocket emission failures

#### FriendService

**File**: `src/services/friendService.js`

**Key Function**:

```javascript
exports.sendFriendRequest = async (senderHandle, receiverHandle) => {
  // ... existing friend request logic ...
  
  // Create notification for receiver
  try {
    await notificationService.createFriendRequestNotification(
      receiverId,
      senderId,
      senderHandle
    );
    logger.info('Friend request notification created', { receiverId, senderId });
  } catch (error) {
    logger.error('Failed to create friend request notification', { error: error.message });
    // Don't fail the friend request if notification fails
  }
  
  // ... WebSocket emission ...
}
```

**Issues to Fix**:
1. Ensure error is logged with full stack trace
2. Verify receiverId and senderId are valid ObjectIds
3. Add notification creation to transaction if using MongoDB transactions

#### WebSocket Server

**File**: `src/websocket/index.js`

**Key Logic**:

```javascript
io.on('connection', (socket) => {
  console.log(`User connected: ${socket.userId}`);
  
  // Join user room for notifications
  socket.join(`user:${socket.userId}`);
  
  // ... other handlers ...
});
```

**Issues to Fix**:
1. Verify `socket.userId` is properly set during authentication
2. Add logging for room join operations
3. Ensure room persistence across reconnections
4. Add health check endpoint for WebSocket status

### Frontend Components

#### SocketService

**File**: `client/src/services/socketService.js`

**Key Event Listeners**:

```javascript
setupEventListeners() {
  // Listen for new notifications
  this.socket.on('notification:new', (notification) => {
    console.log('[SocketService] Received notification:new:', notification);
    store.dispatch(addNotification(notification));
  });
  
  // Also listen for generic 'notification' event (legacy support)
  this.socket.on('notification', (notification) => {
    console.log('[SocketService] Received notification:', notification);
    store.dispatch(addNotification(notification));
  });
}
```

**Issues to Fix**:
1. Ensure event listeners are registered before connection
2. Add reconnection logic to re-fetch missed notifications
3. Add error handling for malformed notification data
4. Verify Redux dispatch is working correctly

#### NotificationBell Component

**File**: `client/src/components/notifications/NotificationBell.jsx`

**Key Features**:
- Displays bell icon with unread badge
- Shows count from Redux store
- Animates on new notifications
- Opens dropdown on click

**Issues to Fix**:
1. Verify Redux selector is reading correct state path
2. Add loading state while fetching initial notifications
3. Add error boundary for notification rendering failures

## Data Models

### Notification Model

**File**: `src/models/Notification.js`

**Schema**:

```javascript
{
  recipient: ObjectId (required, indexed),
  sender: ObjectId (optional),
  type: String (required, enum),
  category: String (required, enum),
  title: String (required, max 200),
  message: String (required, max 500),
  reference: {
    model: String (enum),
    id: ObjectId
  },
  actionUrl: String,
  actionType: String (enum),
  actionData: Mixed,
  priority: String (enum, default: 'normal'),
  isRead: Boolean (default: false, indexed),
  readAt: Date,
  isDelivered: Boolean (default: false),
  deliveredAt: Date,
  channels: {
    inApp: Boolean (default: true),
    push: Boolean (default: false),
    email: Boolean (default: false),
    sms: Boolean (default: false)
  },
  icon: String,
  image: String,
  color: String (default: '#0d59f2'),
  isDeleted: Boolean (default: false),
  expiresAt: Date (default: 30 days),
  timestamps: true
}
```

**Indexes**:
- `{ recipient: 1, isRead: 1, createdAt: -1 }`
- `{ recipient: 1, type: 1 }`
- `{ recipient: 1, category: 1 }`
- `{ expiresAt: 1 }` (TTL index)

**Validation Rules**:
- recipient: Required, must be valid ObjectId
- type: Required, must be in enum list
- category: Required, must be in enum list
- title: Required, max 200 characters
- message: Required, max 500 characters

### Friend Request Model

**File**: `src/models/FriendRequest.js`

**Relevant Fields**:
```javascript
{
  sender: ObjectId (required),
  receiver: ObjectId (required),
  status: String (enum: 'pending', 'accepted', 'rejected'),
  createdAt: Date,
  updatedAt: Date
}
```

## Error Handling

### Error Types

1. **ValidationError**: Missing or invalid required fields
   - Thrown when: recipient, type, title, or message is missing
   - Handling: Log error with field details, return 400 to client

2. **DatabaseError**: MongoDB operation fails
   - Thrown when: Notification.create() fails
   - Handling: Log error with stack trace, return 500 to client

3. **WebSocketError**: Socket emission fails
   - Thrown when: global.io is undefined or room doesn't exist
   - Handling: Log warning, continue execution (notification still saved)

4. **NotFoundError**: User not found
   - Thrown when: Sender or receiver handle doesn't exist
   - Handling: Log error, return 404 to client

### Error Handling Strategy

```javascript
// In notificationService.createNotification
try {
  // Validate required fields
  if (!data.recipient || !data.type || !data.title || !data.message) {
    throw new ValidationError('Missing required notification fields');
  }
  
  // Create notification
  const notification = await Notification.create({...});
  
  // Emit WebSocket event (non-blocking)
  try {
    if (global.io) {
      global.io.to(`user:${data.recipient}`).emit('notification:new', {...});
    } else {
      logger.warn('WebSocket server not available', { recipient: data.recipient });
    }
  } catch (wsError) {
    logger.error('WebSocket emission failed', { 
      error: wsError.message, 
      recipient: data.recipient 
    });
    // Don't throw - notification was created successfully
  }
  
  return notification;
} catch (error) {
  logger.error('Create notification error', { 
    error: error.message, 
    stack: error.stack,
    data 
  });
  throw error; // Re-throw to caller
}
```

### Logging Strategy

**Log Levels**:
- `logger.info`: Successful operations (notification created, WebSocket emitted)
- `logger.warn`: Non-critical failures (WebSocket unavailable, user offline)
- `logger.error`: Critical failures (validation error, database error)
- `logger.debug`: Detailed debugging info (field values, state changes)

**Log Format**:
```javascript
logger.info('Notification created', {
  notificationId: notification._id,
  recipient: data.recipient,
  type: data.type,
  sender: data.sender
});

logger.error('Create notification error', {
  error: error.message,
  stack: error.stack,
  data: {
    recipient: data.recipient,
    type: data.type,
    title: data.title
  }
});
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Notification Creation and Persistence
*For any* friend request between two valid users, when the friend request is sent, a notification record SHALL be created in the database with all required fields (recipient, sender, type, title, message) and SHALL be retrievable from MongoDB.

**Validates: Requirements 1.1, 6.1**

### Property 2: Required Field Validation
*For any* notification data with missing required fields (recipient, type, title, or message), the Notification_Service SHALL throw a ValidationError and SHALL NOT create a database record.

**Validates: Requirements 1.2, 5.4**

### Property 3: Error Propagation
*For any* notification creation that fails due to validation or database errors, the Notification_Service SHALL throw an error with a descriptive message that includes the failure reason.

**Validates: Requirements 1.3**

### Property 4: Default Value Assignment
*For any* notification created without optional fields (category, priority, color, icon, isRead, isDeleted), the Notification_Model SHALL automatically assign default values (category from type mapping, priority='normal', color='#0d59f2', isRead=false, isDeleted=false).

**Validates: Requirements 1.5, 6.2, 6.3**

### Property 5: Timestamp Generation
*For any* notification persisted to the database, the Notification_Model SHALL automatically generate createdAt and updatedAt timestamps.

**Validates: Requirements 6.4**

### Property 6: User Room Joining
*For any* user that successfully authenticates and connects via WebSocket, the WebSocket_Server SHALL join that user to their User_Room with format `user:${userId}`.

**Validates: Requirements 2.1**

### Property 7: WebSocket Event Emission with Complete Payload
*For any* notification successfully created in the database, the Notification_Service SHALL emit a `notification:new` event to the recipient's User_Room containing all required fields (id, type, category, title, message, sender, actionUrl, priority, icon, image, color, createdAt).

**Validates: Requirements 2.2, 2.3**

### Property 8: Graceful WebSocket Degradation
*For any* notification creation when global.io is undefined or unavailable, the Notification_Service SHALL log a warning, continue execution, and successfully create the notification record without throwing an error.

**Validates: Requirements 2.4, 5.5**

### Property 9: Room Persistence on Reconnection
*For any* user that disconnects and reconnects to the WebSocket server, the WebSocket_Server SHALL automatically rejoin them to their User_Room.

**Validates: Requirements 2.5**

### Property 10: Frontend Event Dispatch
*For any* `notification:new` event received by the Socket_Service, the Socket_Service SHALL dispatch the notification to the Redux_Store via the addNotification action.

**Validates: Requirements 3.1**

### Property 11: UI State Reactivity
*For any* notification added to the Redux_Store, the Notification_Bell component SHALL update its unread count badge to reflect the new total, and the badge SHALL be visible when count > 0.

**Validates: Requirements 3.2, 3.3, 7.3**

### Property 12: Friend Request Notification Structure
*For any* friend request notification created, the notification SHALL have type='friend_request', SHALL include the sender's handle in the message, SHALL include the sender's user ID in the sender field, and SHALL have actionUrl='/friends/requests'.

**Validates: Requirements 4.1, 4.2, 4.3, 4.4**

### Property 13: Notification Message Display
*For any* notification displayed in the Notification_Bell dropdown, the rendered message SHALL contain the sender's handle when a sender is present.

**Validates: Requirements 4.5**

### Property 14: Sender Population
*For any* notification query, the Notification_Service SHALL populate the sender field with handle, name, and avatar fields.

**Validates: Requirements 6.5**

### Property 15: Dropdown Display
*For any* notification in the Redux_Store, when the notification bell is clicked, the Notification_Bell SHALL display that notification in the dropdown.

**Validates: Requirements 7.5**

### Property 16: Service Integration
*For any* call to Friend_Service.sendFriendRequest, the Friend_Service SHALL call Notification_Service.createFriendRequestNotification with recipientId, senderId, and senderHandle parameters.

**Validates: Requirements 8.1, 8.2**

### Property 17: Error Isolation
*For any* friend request where notification creation fails, the Friend_Service SHALL log the error but SHALL NOT fail the friend request operation (friend request record SHALL still be created).

**Validates: Requirements 8.3**

### Property 18: Friend Acceptance Notification
*For any* friend request that is accepted, the Friend_Service SHALL create a notification with type='friend_accepted' for the original sender.

**Validates: Requirements 8.4**

### Property 19: Friend Rejection No Notification
*For any* friend request that is rejected, the Friend_Service SHALL NOT create any notification for either party.

**Validates: Requirements 8.5**

## Testing Strategy

### Dual Testing Approach

This fix requires both **unit tests** and **property-based tests** to ensure comprehensive coverage:

**Unit Tests** will focus on:
- Specific examples of notification creation with known data
- Edge cases (e.g., unread count > 99 displays "99+")
- Error conditions (e.g., missing required fields, invalid ObjectIds)
- Integration points (e.g., WebSocket emission, Redux dispatch)
- Logging behavior verification

**Property-Based Tests** will focus on:
- Universal properties across all valid inputs (e.g., all notifications have required fields)
- Randomized notification data to catch edge cases
- Database persistence verification with random data
- WebSocket event emission with various notification types
- Redux state updates with random notification counts

### Property-Based Testing Configuration

**Library**: Use `fast-check` for JavaScript/TypeScript property-based testing

**Configuration**:
- Minimum 100 iterations per property test
- Each property test must reference its design document property
- Tag format: `// Feature: friend-request-notifications-fix, Property N: [property text]`

**Example Property Test Structure**:

```javascript
const fc = require('fast-check');

describe('Notification Creation Properties', () => {
  it('Property 1: Notification Creation and Persistence', async () => {
    // Feature: friend-request-notifications-fix, Property 1: Notification Creation and Persistence
    
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          senderHandle: fc.string({ minLength: 3, maxLength: 20 }),
          receiverHandle: fc.string({ minLength: 3, maxLength: 20 })
        }),
        async ({ senderHandle, receiverHandle }) => {
          // Setup: Create test users
          // Action: Send friend request
          // Assert: Notification exists in database with required fields
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

### Unit Testing Focus Areas

1. **Notification Service**:
   - Test createNotification with valid data
   - Test validation errors with missing fields
   - Test WebSocket emission (mocked)
   - Test error logging

2. **Friend Service**:
   - Test sendFriendRequest creates notification
   - Test notification failure doesn't break friend request
   - Test acceptFriendRequest creates acceptance notification
   - Test rejectFriendRequest doesn't create notification

3. **WebSocket Server**:
   - Test user room joining on connection
   - Test room persistence on reconnection
   - Test event emission to correct rooms

4. **Frontend Socket Service**:
   - Test notification:new event listener
   - Test Redux dispatch on event
   - Test reconnection logic

5. **Notification Bell Component**:
   - Test badge display with various counts
   - Test "99+" display for count > 99
   - Test dropdown opening/closing
   - Test notification rendering

### Integration Testing

**Manual Testing Checklist**:
1. Start backend server with WebSocket enabled
2. Start frontend development server
3. Open two browser windows (User A and User B)
4. Log in as User A (bekajames@gmail.com)
5. Log in as User B (blackaevin@gmail.com)
6. User A sends friend request to User B
7. Verify User B sees red badge on notification bell (without refresh)
8. Click notification bell and verify friend request appears
9. Accept/reject request and verify notification for User A
10. Check backend logs for successful notification creation
11. Check MongoDB for notification records

**Automated Integration Test**:
```javascript
describe('Friend Request Notification Integration', () => {
  it('should deliver notification in real-time', async () => {
    // Setup: Two authenticated users with WebSocket connections
    // Action: User A sends friend request to User B
    // Assert: User B receives notification:new event within 500ms
    // Assert: User B's notification bell shows unread count = 1
    // Assert: Notification exists in database
  });
});
```

### Debugging Tools

**Backend Logging**:
```javascript
// Add detailed logging in notificationService.createNotification
logger.debug('Creating notification', {
  recipient: data.recipient,
  sender: data.sender,
  type: data.type,
  hasGlobalIo: !!global.io
});

logger.debug('Notification created in DB', {
  notificationId: notification._id,
  recipient: notification.recipient
});

logger.debug('Emitting WebSocket event', {
  room: `user:${data.recipient}`,
  event: 'notification:new',
  payload: { id: notification._id, type: notification.type }
});
```

**Frontend Logging**:
```javascript
// Add detailed logging in socketService
console.log('[SocketService] notification:new received', {
  notificationId: notification.id,
  type: notification.type,
  timestamp: new Date().toISOString()
});

console.log('[SocketService] Dispatching to Redux', {
  action: 'addNotification',
  notificationId: notification.id
});
```

**WebSocket Room Verification**:
```javascript
// Add endpoint to check room membership
io.on('connection', (socket) => {
  socket.on('debug:rooms', () => {
    const rooms = Array.from(socket.rooms);
    socket.emit('debug:rooms:result', { rooms });
    logger.debug('Socket rooms', { userId: socket.userId, rooms });
  });
});
```

### Performance Considerations

**Notification Creation Performance**:
- Target: < 50ms for database write
- Target: < 10ms for WebSocket emission
- Monitor: Database query time, WebSocket latency

**Frontend Performance**:
- Target: < 16ms for Redux state update (60fps)
- Target: < 100ms for UI re-render
- Monitor: React DevTools Profiler

**Scalability**:
- Use Redis for WebSocket room management in production
- Implement notification batching for high-volume scenarios
- Add database indexes for notification queries
- Consider notification aggregation for similar events

