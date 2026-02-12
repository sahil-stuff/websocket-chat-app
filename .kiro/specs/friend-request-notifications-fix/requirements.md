# Requirements Document

## Introduction

This specification addresses the critical issue where friend request notifications are not being created or delivered in real-time to users. The friend request system is functional (users can send, accept, and reject requests), but the notification layer fails silently, preventing users from receiving real-time alerts when they receive friend requests. Backend logs show "Create notification error" and "Failed to create friend request notification" errors during friend request operations.

The system must reliably create notification records in the database and deliver them via WebSocket to the recipient's notification bell UI component in real-time, without requiring page refresh.

## Glossary

- **Notification_Service**: Backend service responsible for creating and managing notification records
- **Friend_Service**: Backend service that handles friend request operations and triggers notifications
- **Notification_Model**: MongoDB schema defining notification data structure
- **WebSocket_Server**: Socket.IO server managing real-time communication
- **User_Room**: WebSocket room with format `user:${userId}` for user-specific events
- **Notification_Bell**: Frontend UI component displaying notification count and dropdown
- **Socket_Service**: Frontend service managing WebSocket connection and event listeners
- **Redux_Store**: Frontend state management storing notifications and unread count

## Requirements

### Requirement 1: Notification Creation

**User Story:** As a user, I want notifications to be created when someone sends me a friend request, so that I am aware of pending requests.

#### Acceptance Criteria

1. WHEN a friend request is sent, THE Notification_Service SHALL create a notification record in the database with all required fields
2. WHEN creating a notification, THE Notification_Service SHALL validate that recipient, type, title, and message fields are present
3. IF notification creation fails, THEN THE Notification_Service SHALL throw an error with descriptive message
4. WHEN a notification is created, THE Notification_Service SHALL log the notification ID, recipient, and type
5. WHEN a notification is created, THE Notification_Model SHALL automatically set default values for optional fields (category, priority, color, icon)

### Requirement 2: WebSocket Room Management

**User Story:** As a user, I want to receive notifications in real-time, so that I can respond to friend requests immediately.

#### Acceptance Criteria

1. WHEN a user connects via WebSocket, THE WebSocket_Server SHALL join the user to their User_Room
2. WHEN a notification is created, THE Notification_Service SHALL emit a `notification:new` event to the recipient's User_Room
3. WHEN emitting notification events, THE WebSocket_Server SHALL include notification ID, type, category, title, message, sender, and timestamp
4. IF the WebSocket server is unavailable, THEN THE Notification_Service SHALL log a warning but not fail notification creation
5. WHEN a user disconnects and reconnects, THE WebSocket_Server SHALL automatically rejoin them to their User_Room

### Requirement 3: Frontend Notification Reception

**User Story:** As a user, I want to see a red badge on the notification bell when I receive a friend request, so that I know I have unread notifications.

#### Acceptance Criteria

1. WHEN the Socket_Service receives a `notification:new` event, THE Socket_Service SHALL dispatch the notification to the Redux_Store
2. WHEN a notification is added to the Redux_Store, THE Notification_Bell SHALL update the unread count badge
3. WHEN the unread count is greater than zero, THE Notification_Bell SHALL display a red badge with the count
4. WHEN the unread count exceeds 99, THE Notification_Bell SHALL display "99+" in the badge
5. WHEN a new notification arrives, THE Notification_Bell SHALL animate the badge with pulse effect

### Requirement 4: Notification Content

**User Story:** As a user, I want to see who sent me a friend request, so that I can decide whether to accept or decline.

#### Acceptance Criteria

1. WHEN a friend request notification is created, THE Notification_Service SHALL include the sender's handle in the message
2. WHEN a friend request notification is created, THE Notification_Service SHALL set the type to "friend_request"
3. WHEN a friend request notification is created, THE Notification_Service SHALL set the actionUrl to "/friends/requests"
4. WHEN a friend request notification is created, THE Notification_Service SHALL include the sender's user ID
5. WHEN displaying a notification, THE Notification_Bell SHALL show the formatted message with sender handle

### Requirement 5: Error Handling and Logging

**User Story:** As a developer, I want detailed error logs when notification creation fails, so that I can diagnose and fix issues quickly.

#### Acceptance Criteria

1. WHEN notification creation fails, THE Notification_Service SHALL log the error message and notification data
2. WHEN WebSocket emission fails, THE Notification_Service SHALL log a warning with the recipient ID
3. WHEN a user is not found during friend request, THE Friend_Service SHALL throw an error with "User not found" message
4. WHEN notification validation fails, THE Notification_Service SHALL throw a ValidationError with specific missing fields
5. IF the global.io object is undefined, THEN THE Notification_Service SHALL log a warning but continue execution

### Requirement 6: Database Persistence

**User Story:** As a user, I want my notifications to be saved, so that I can view them later even if I'm offline when they arrive.

#### Acceptance Criteria

1. WHEN a notification is created, THE Notification_Model SHALL persist it to MongoDB
2. WHEN persisting a notification, THE Notification_Model SHALL set isRead to false by default
3. WHEN persisting a notification, THE Notification_Model SHALL set isDeleted to false by default
4. WHEN persisting a notification, THE Notification_Model SHALL automatically generate createdAt and updatedAt timestamps
5. WHEN querying notifications, THE Notification_Service SHALL populate the sender field with handle, name, and avatar

### Requirement 7: Real-Time Delivery Verification

**User Story:** As a developer, I want to verify that notifications are delivered in real-time, so that I can ensure the system works correctly.

#### Acceptance Criteria

1. WHEN a friend request is sent, THE WebSocket_Server SHALL emit `notification:new` within 100ms of notification creation
2. WHEN the Socket_Service receives `notification:new`, THE Socket_Service SHALL log the event with notification details
3. WHEN a notification is added to Redux, THE Redux_Store SHALL update the unread count immediately
4. WHEN testing with two users, THE recipient SHALL see the notification badge update without page refresh
5. WHEN the notification bell is clicked, THE Notification_Bell SHALL display the new notification in the dropdown

### Requirement 8: Friend Request Integration

**User Story:** As a user, I want the friend request system to trigger notifications automatically, so that I don't miss any requests.

#### Acceptance Criteria

1. WHEN Friend_Service.sendFriendRequest is called, THE Friend_Service SHALL call Notification_Service.createFriendRequestNotification
2. WHEN creating a friend request notification, THE Friend_Service SHALL pass recipientId, senderId, and senderHandle
3. IF notification creation fails, THEN THE Friend_Service SHALL log the error but not fail the friend request operation
4. WHEN a friend request is accepted, THE Friend_Service SHALL create a "friend_accepted" notification for the original sender
5. WHEN a friend request is rejected, THE Friend_Service SHALL NOT create any notification
