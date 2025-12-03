# Real-Time Notifications System

## Overview
Complete real-time notification system for all events (messages, calls, status updates) without requiring page refresh.

## Features Implemented

### 1. Unified Notification Helper (`notification-helper.js`)
A comprehensive notification system that provides:

- **Multiple Notification Types**:
  - Toast notifications (bottom-right popup)
  - Desktop notifications (browser native)
  - Sound notifications (message and call sounds)
  
- **Event Types Supported**:
  - `message` - Incoming chat messages
  - `call` - Incoming voice/video calls
  - `success` - Successful operations
  - `error` - Failed operations
  - `warning` - Warning messages
  - `info` - Informational messages

- **Functions**:
  - `notify({title, message, type, sender, sound, desktop, toast})` - Main notification function
  - `playSound(type)` - Play notification sounds ('message' or 'call')
  - `stopCallSound()` - Stop call ringtone
  - `showToast(message, type, duration)` - Show toast notification
  - `showDesktopNotification(title, body, icon)` - Show desktop notification
  - `requestPermission()` - Request browser notification permission

### 2. Incoming Call Handler (`incoming-call-handler.js`)
Global handler for incoming calls across all pages:

- **Features**:
  - Full-screen overlay with Accept/Decline buttons
  - Call ringtone with fallback to Web Audio API
  - Works on ANY page (home, chat, settings, profile, etc.)
  - Desktop notifications for incoming calls
  - Integrated with NotificationHelper for unified notifications
  
- **Socket Events**:
  - `incomingCall` - Shows full-screen overlay with ringtone
  - `callAccepted` - Notifies caller when recipient accepts
  - `callDeclined` - Notifies caller when recipient declines
  - `callMissedNotification` - Notifies about missed calls
  - `recipientOffline` - Notifies when recipient is unavailable

### 3. Chat Real-Time Features (`chat.js`)
Enhanced with real-time notifications:

- **Message Notifications**:
  - Instant notification when receiving messages (no refresh needed)
  - Sound + desktop + toast notifications
  - Only notifies for messages from others (not self)
  
- **Sent Message Confirmation**:
  - Brief "Message sent" toast confirmation
  - 1-second duration (non-intrusive)
  
- **Call Status Notifications**:
  - Missed call notifications with sound and desktop alerts
  - Call status updates in real-time

### 4. Server-Side Socket Events (`index.js`)
All socket events properly configured:

- **Message Broadcasting**:
  - `socket.on('chat')` - Broadcasts messages to chat room participants
  - Real-time message delivery to all users in the chat
  
- **Call Events**:
  - `socket.on('initiateCall')` - Sends call notification to specific recipient
  - Uses `io.to(socketId)` for targeted emission
  - Checks online status before sending
  
- **User Registration**:
  - `socket.on('online')` - Registers users in onlineUsers map
  - Critical for targeted notifications

## How It Works

### Message Flow
1. User sends message via chat.js
2. Server receives via API endpoint `/api/messages/:chatId`
3. Server broadcasts to chat room via `socket.emit('chat', data)`
4. All participants receive real-time update
5. NotificationHelper shows notification (if sender !== current user)
6. Desktop notification + sound + toast displayed

### Call Flow
1. User initiates call via chat.js (`socket.emit('initiateCall')`)
2. Server finds recipient's socket ID from onlineUsers map
3. Server emits `incomingCall` to recipient's socket (`io.to(socketId).emit()`)
4. incoming-call-handler.js catches event on ANY page recipient is on
5. Full-screen overlay displayed with ringtone
6. Desktop notification sent
7. User can Accept (opens call window) or Decline

### Notification Hierarchy
All notifications go through NotificationHelper for consistency:
```javascript
window.NotificationHelper.notify({
    title: 'Title',
    message: 'Message text',
    type: 'message|call|success|error|warning|info',
    sender: 'username',
    sound: true,    // Play notification sound
    desktop: true,  // Show desktop notification
    toast: true     // Show toast popup
});
```

## Integration

### HTML Pages Updated
All main pages now include the notification system:
- index.html
- chat.html
- home.html
- chat-list.html
- settings.html
- profile.html

### Script Loading Order
Critical loading sequence:
```html
<script src="/socket.io/socket.io.js"></script>
<script src="/notification-helper.js"></script>
<script src="/incoming-call-handler.js"></script>
<script src="/page-specific-scripts.js"></script>
```

## User Experience

### No Page Refresh Required
- Messages appear instantly when received
- Calls alert immediately on any page
- Status updates show in real-time
- Sent messages confirmed immediately

### Multi-Modal Notifications
Each event can trigger:
1. **Sound** - Audio notification
2. **Desktop** - Browser native notification
3. **Toast** - In-app popup (bottom-right)

### Intelligent Notifications
- Won't notify user about their own messages
- Call ringtone uses NotificationHelper for consistency
- Fallback to local audio if NotificationHelper unavailable
- Auto-requests notification permission on first load

## Testing

### Test Functions Available
```javascript
// Test incoming call notification
window._incomingCallHandler.testIncomingCall('TestUser', 'video');

// Test message notification
window.NotificationHelper.notify({
    title: 'Test Message',
    message: 'This is a test',
    type: 'message',
    sender: 'TestUser',
    sound: true,
    desktop: true,
    toast: true
});
```

### Debug Endpoints
- `/api/debug/online-users` - Check registered online users
- Console logs with emojis for easy identification

## Browser Compatibility

### Required Permissions
- **Notification API** - For desktop notifications
- **Audio Playback** - For sounds (may require user interaction first)

### Supported Browsers
- Chrome/Edge 50+
- Firefox 45+
- Safari 12+
- Opera 37+

## Troubleshooting

### Notifications Not Showing
1. Check notification permission: `Notification.permission`
2. Verify user is registered as online: Check `/api/debug/online-users`
3. Check browser console for errors
4. Ensure scripts are loaded in correct order

### Sounds Not Playing
1. Check browser autoplay policy (may need user interaction first)
2. Verify audio files exist: `/ringtone.mp3`
3. Check browser console for audio errors
4. NotificationHelper uses Web Audio API fallback

### Calls Not Received
1. Verify recipient is online (check debug endpoint)
2. Check server logs for socket events
3. Verify incoming-call-handler.js is loaded
4. Check socket.io connection status: `socket.connected`

## Configuration

### Notification Settings
Modify in notification-helper.js:
```javascript
const config = {
    sound: true,        // Enable/disable sounds
    desktop: true,      // Enable/disable desktop notifications
    toast: true,        // Enable/disable toast popups
    messageSound: '/notification.mp3',
    callSound: '/ringtone.mp3'
};
```

### Sound Files
Place in `/public/` directory:
- `/notification.mp3` - Message notification sound
- `/ringtone.mp3` - Call ringtone

## Performance

- Lightweight: ~200 lines per module
- No polling - uses Socket.io events
- Minimal DOM manipulation
- Automatic cleanup of notifications
- Efficient socket event handling

## Security

- Targeted emissions for private messages
- Socket room isolation for chats
- User authentication required for all events
- No client-side data exposure

## Future Enhancements

Potential additions:
- [ ] Notification preferences per user
- [ ] Custom notification sounds
- [ ] Do Not Disturb mode
- [ ] Notification history
- [ ] Group mention notifications
- [ ] Typing indicators with notifications
- [ ] Read receipts with notifications
