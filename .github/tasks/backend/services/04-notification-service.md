# Notification Service Migration Tasks

**Category:** Backend > Services > Notification
**Total Tasks:** 130
**Priority:** HIGH
**Assigned Agent:** Agent Team 12
**Estimated Time:** 7.5 hours

---

## File Creation Tasks (10 tasks)

- [ ] Create `/src/services/notificationService.js` file
- [ ] Set up required imports (Notification, User models)
- [ ] Define service class or exported functions structure
- [ ] Add error handling utilities
- [ ] Add configuration imports (Firebase, OneSignal)
- [ ] Add JSDoc documentation header
- [ ] Create service test setup file
- [ ] Set up logging utilities
- [ ] Add push notification SDK integration
- [ ] Add email service integration

## Notification Creation Services (35 tasks)

### Create Like Notification (7 tasks)
- [ ] Implement `createLikeNotification` service
- [ ] Validate post/comment exists
- [ ] Check user preferences (likes notifications enabled)
- [ ] Create notification document
- [ ] Set notification type to 'like'
- [ ] Queue for delivery
- [ ] Return created notification

### Create Comment Notification (7 tasks)
- [ ] Implement `createCommentNotification` service
- [ ] Validate comment and post
- [ ] Check user preferences
- [ ] Create notification with comment preview
- [ ] Set action URL to post
- [ ] Queue for delivery
- [ ] Return notification

### Create Follow Notification (6 tasks)
- [ ] Implement `createFollowNotification` service
- [ ] Validate follower and following users
- [ ] Create notification
- [ ] Set type to 'follow'
- [ ] Queue for delivery
- [ ] Return notification

### Create Mention Notification (7 tasks)
- [ ] Implement `createMentionNotification` service
- [ ] Extract mentioned user
- [ ] Validate mention context (post, comment, story)
- [ ] Create notification with context
- [ ] Set action URL
- [ ] Queue for delivery
- [ ] Return notification

### Create Message Notification (8 tasks)
- [ ] Implement `createMessageNotification` service
- [ ] Check chat is not muted by recipient
- [ ] Create notification with message preview
- [ ] Respect privacy (don't show content if requested)
- [ ] Set action URL to chat
- [ ] Set high priority for direct messages
- [ ] Queue for delivery
- [ ] Return notification

## Notification Delivery Services (30 tasks)

### Send Push Notification (12 tasks)
- [ ] Implement `sendPushNotification` service
- [ ] Fetch user's device tokens
- [ ] Check user has push enabled
- [ ] Format notification payload for FCM/OneSignal
- [ ] Add custom data (action URLs, entity IDs)
- [ ] Set notification priority
- [ ] Add badge count
- [ ] Send to push notification service
- [ ] Handle delivery failures
- [ ] Remove invalid device tokens
- [ ] Log delivery status
- [ ] Return delivery results

### Send Email Notification (10 tasks)
- [ ] Implement `sendEmailNotification` service
- [ ] Check user has email notifications enabled
- [ ] Check notification type is email-worthy
- [ ] Fetch user email address
- [ ] Format email content
- [ ] Use email template
- [ ] Send via email service
- [ ] Handle delivery failures
- [ ] Log email sent
- [ ] Return success status

### Send SMS Notification (8 tasks)
- [ ] Implement `sendSMSNotification` service
- [ ] Check SMS enabled for notification type
- [ ] Validate user phone number
- [ ] Format SMS content (limited chars)
- [ ] Send via SMS gateway (Twilio)
- [ ] Handle delivery failures
- [ ] Log SMS sent
- [ ] Return delivery status

## Notification Retrieval Services (15 tasks)

### Get User Notifications (8 tasks)
- [ ] Implement `getUserNotifications` service
- [ ] Fetch notifications for user
- [ ] Filter by read/unread status
- [ ] Filter by notification type
- [ ] Sort by timestamp (newest first)
- [ ] Add pagination
- [ ] Include sender details
- [ ] Return notifications array

### Get Unread Count (4 tasks)
- [ ] Implement `getUnreadCount` service
- [ ] Count unread notifications for user
- [ ] Group by category if requested
- [ ] Return count

### Get Notification by ID (3 tasks)
- [ ] Implement `getNotificationById` service
- [ ] Validate notification exists and belongs to user
- [ ] Return notification

## Notification Update Services (20 tasks)

### Mark as Read (5 tasks)
- [ ] Implement `markNotificationAsRead` service
- [ ] Update isRead flag
- [ ] Set readAt timestamp
- [ ] Emit socket event to update UI
- [ ] Return success response

### Mark All as Read (6 tasks)
- [ ] Implement `markAllAsRead` service
- [ ] Update all user's unread notifications
- [ ] Set readAt timestamps
- [ ] Emit socket event
- [ ] Update badge count
- [ ] Return success response

### Delete Notification (5 tasks)
- [ ] Implement `deleteNotification` service
- [ ] Soft delete notification
- [ ] Set deletedAt timestamp
- [ ] Emit socket event
- [ ] Return success response

### Delete All Read (4 tasks)
- [ ] Implement `deleteAllRead` service
- [ ] Delete all read notifications
- [ ] Keep unread ones
- [ ] Return deleted count

## Notification Settings Services (15 tasks)

### Update Notification Preferences (8 tasks)
- [ ] Implement `updateNotificationPreferences` service
- [ ] Validate preference options
- [ ] Update user notification settings
- [ ] Support granular controls (likes, comments, follows, etc.)
- [ ] Update push subscriptions if needed
- [ ] Save to user document
- [ ] Send confirmation
- [ ] Return updated preferences

### Subscribe to Push Notifications (4 tasks)
- [ ] Implement `subscribeToPush` service
- [ ] Validate device token
- [ ] Add token to user's devices array
- [ ] Return success response

### Unsubscribe from Push (3 tasks)
- [ ] Implement `unsubscribeFromPush` service
- [ ] Remove device token from user
- [ ] Return success response

## Background Jobs & Cleanup (5 tasks)

### Cleanup Expired Notifications (5 tasks)
- [ ] Implement `cleanupExpiredNotifications` cron job
- [ ] Find notifications older than 30 days
- [ ] Delete old read notifications
- [ ] Keep unread and important ones
- [ ] Log cleanup results

---

**Last Updated:** January 8, 2026
**Status:** Not Started
**Depends On:** Notification Model, User Model, Email Service, Socket Service
