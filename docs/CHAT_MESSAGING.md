# Chat & Messaging System

## Overview

One-to-one personal messaging with real-time delivery, read receipts, media sharing, reactions, replies, and presence indicators. Built on Socket.IO for instant delivery with REST API fallback.

---

## Architecture

```
Frontend (React)                  Backend (Node.js/Express)             Database (MongoDB)
├── ChatList                      ├── Routes (REST API)                 ├── Chat Model
├── ChatWindow                    ├── Controllers                       ├── Message Model
├── MessageBubble                 ├── Services (business logic)         └── User Model
├── MessageInput                  └── WebSocket Handlers (Socket.IO)
├── Redux Store (chatSlice,
│   messageSlice)
└── Socket Service
```

---

## Data Models

### Chat Schema

| Field | Type | Description |
|-------|------|-------------|
| `participants` | ObjectId[] | Array of user IDs in this chat |
| `type` | String | `individual`, `group`, `community`, `dating` |
| `lastMessage` | ObjectId | Reference to most recent message |
| `lastMessageAt` | Date | Timestamp for chat list sorting |
| `typingUsers` | Array | Users currently typing (with timestamp) |
| `onlineUsers` | Array | Currently online participants |
| `unreadCount` | Map | Per-user unread counts `{ userId: count }` |
| `mutedBy` | Map | Users who muted + mute expiry |
| `archivedBy` | ObjectId[] | Users who archived this chat |
| `deletedFor` | ObjectId[] | Users who deleted this chat |
| `pinnedMessages` | ObjectId[] | Pinned message references |
| `disappearingMessages` | Object | `{ enabled, duration }` for auto-delete |
| `encryptionEnabled` | Boolean | E2E encryption flag |
| `theme` | String | Chat theme customization |
| `wallpaper` | String | Chat background |

### Message Schema

| Field | Type | Description |
|-------|------|-------------|
| `chat` | ObjectId | Reference to parent chat |
| `sender` | ObjectId | Message author |
| `content` | String | Text content (max 10,000 chars) |
| `type` | String | `text`, `image`, `video`, `audio`, `file`, `location`, `contact`, `poll`, `system`, `call` |
| `mediaUrl` | String | Single media URL |
| `attachments` | Array | `[{ name, size, path, type, url }]` |
| `thumbnailUrl` | String | Media preview thumbnail |
| `status` | String | `sending` → `sent` → `delivered` → `read` |
| `deliveredTo` | Array | `[{ user, timestamp }]` |
| `readBy` | Array | `[{ user, timestamp }]` |
| `reactions` | Array | `[{ user, emoji, timestamp }]` |
| `mentions` | ObjectId[] | Mentioned user IDs |
| `replyTo` | ObjectId | Quoted message reference |
| `forwardedFrom` | Object | Original message info if forwarded |
| `isEdited` | Boolean | Edit flag |
| `editHistory` | Array | `[{ content, editedAt }]` |
| `isDeleted` | Boolean | Soft delete flag |
| `deletedForEveryone` | Boolean | Global delete |
| `deletedFor` | ObjectId[] | Per-user delete |
| `isPinned` | Boolean | Pin flag |
| `isStarred` | ObjectId[] | Users who starred |
| `expiresAt` | Date | TTL for disappearing messages |
| `poll` | Object | Poll data with options and votes |
| `location` | Object | `{ latitude, longitude, address, name }` |
| `contact` | Object | Shared contact card |
| `metadata` | Object | Call metadata (callId, type, status, duration) |

---

## REST API Endpoints

### Chat Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/chats` | Get user's chats (sorted by lastMessageAt) |
| GET | `/api/chats/search?q=query` | Search chats by name/content |
| GET | `/api/chats/unread/count` | Total unread chat count |
| POST | `/api/chats/individual` | Get or create 1-on-1 chat |
| GET | `/api/chats/:chatId` | Get specific chat |
| PATCH | `/api/chats/:chatId` | Update chat settings |
| POST | `/api/chats/:chatId/mute` | Mute chat notifications |
| DELETE | `/api/chats/:chatId/mute` | Unmute chat |
| POST | `/api/chats/:chatId/archive` | Archive chat |
| POST | `/api/chats/:chatId/read` | Mark chat as read |
| DELETE | `/api/chats/:chatId` | Delete chat |
| DELETE | `/api/chats/:chatId/clear` | Clear all messages |

### Message Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/messages/:chatId` | Get messages (paginated, default 50) |
| GET | `/api/messages/:chatId/search?q=q` | Search within chat |
| GET | `/api/messages/:chatId/media` | Get media messages |
| GET | `/api/messages/starred` | Get starred messages |
| POST | `/api/messages` | Send message |
| PATCH | `/api/messages/:messageId` | Edit message |
| DELETE | `/api/messages/:messageId` | Soft delete |
| DELETE | `/api/messages/:messageId/delete-for-me` | Delete for self |
| DELETE | `/api/messages/:messageId/delete-for-everyone` | Delete for all |
| POST | `/api/messages/:messageId/react` | Add emoji reaction |
| DELETE | `/api/messages/:messageId/react` | Remove reaction |
| POST | `/api/messages/:messageId/read` | Mark as read |
| POST | `/api/messages/:messageId/pin` | Pin message |
| DELETE | `/api/messages/:messageId/pin` | Unpin message |
| POST | `/api/messages/:messageId/star` | Star message |

---

## WebSocket Events

### Client → Server

| Event | Payload | Description |
|-------|---------|-------------|
| `chat:join` | `{ chatId }` | Join chat room |
| `chat:leave` | `{ chatId }` | Leave chat room |
| `chat:typing` | `{ chatId, isTyping, typingType }` | Typing indicator |
| `chat:message` | `{ chatId, content, type, media, replyTo }` | Send message |
| `message:read` | `{ messageId, chatId }` | Mark message read |
| `message:react` | `{ messageId, chatId, emoji }` | Add reaction |
| `message:delete` | `{ messageId, chatId }` | Delete message |

### Server → Client

| Event | Payload | Description |
|-------|---------|-------------|
| `chat:joined` | `{ chatId }` | Room join confirmed |
| `chat:message` | `{ chatId, message }` | New message received |
| `message:read` | `{ messageId, chatId, userId, readAt }` | Read receipt |
| `message:reaction` | `{ messageId, chatId, userId, emoji, timestamp }` | Reaction added |
| `message:deleted` | `{ messageId, chatId, timestamp }` | Message deleted |
| `chat:typing` | `{ chatId, userId, userName, isTyping, typingType }` | Typing status |
| `message:deleted-for-everyone` | `{ messageId, chatId }` | Global delete |

### Presence Events

| Event | Payload | Description |
|-------|---------|-------------|
| `user:online` | `{ userId }` | User came online |
| `user:offline` | `{ userId, lastSeen }` | User went offline (30s grace) |
| `presence:heartbeat` | `{}` | Keep-alive ping (every 15s) |

---

## Features

### Text Messaging
- Send/receive text up to 10,000 characters
- Hashtag and @mention detection
- Link preview extraction (url, title, description, image)

### Media Sharing
- **Images**: JPG, PNG, GIF, WebP — with thumbnail preview
- **Videos**: MP4, WebM — with duration/dimensions metadata
- **Audio**: MP3, WAV — voice messages with duration
- **Files**: PDF, Word, ZIP, etc. — generic attachments
- **Location**: Share coordinates, address, place name
- **Contacts**: Share contact cards
- **Polls**: Create polls with multiple options and voting
- **Limits**: 10MB per file, up to 10 files per message

### Read Receipts (Checkmarks)
- Single check: Message sent to server
- Double check: Message delivered to recipient
- Blue double check: Message read by recipient
- Tracked via `deliveredTo[]` and `readBy[]` arrays with timestamps

### Typing Indicators
- Real-time "User is typing..." display with animated dots
- Auto-clears after 3 seconds idle (frontend) / 5 seconds (backend)
- Supports typing type context: `text`, `voice`, `video`

### Emoji Reactions
- Add emoji reactions to any message
- Multiple users can react with same emoji (shows count)
- Toggle behavior: same emoji removes, different emoji replaces
- Displayed as pill badges below message

### Message Replies
- Quote any message with `replyTo` reference
- Shows original message preview above reply bubble
- Works across all message types

### Message Editing
- Sender can edit message text
- Full edit history tracked with timestamps
- "Edited" indicator displayed on message

### Message Deletion
- **Delete for me**: Removes from your view only
- **Delete for everyone**: Removes for all (sender only)
- Shows "This message was deleted" placeholder

### Online Status & Presence
- Real-time online/offline badges
- 30-second grace period before marking offline (prevents flapping)
- Last seen timestamps
- Heartbeat every 15 seconds

### Message Pinning
- Pin important messages to chat
- Tracks who pinned and when

### Message Starring
- Star/favorite messages for quick access
- Retrieve all starred messages via API

### Chat Muting
- Mute notifications with optional duration
- Mute expiry auto-unmutes

### Chat Archiving
- Archive chats (per-user, hidden from main list)
- Separate archived list, easy unarchive

### Disappearing Messages
- Enable per-chat with configurable duration
- Messages auto-delete after TTL via `expiresAt`

### Search
- Full-text search within chat
- Search across all chats
- Results paginated (default 50)

---

## Frontend Components

| Component | Location | Description |
|-----------|----------|-------------|
| `Chat.jsx` | `pages/` | Main page layout (ChatList + ChatWindow) |
| `ChatList.jsx` | `components/chat/` | Sidebar with all chats, search, unread badges |
| `ChatWindow.jsx` | `components/chat/` | Active conversation view |
| `MessageBubble.jsx` | `components/chat/` | Individual message display with context menu |
| `MessageInput.jsx` | `components/chat/` | Text input, emoji picker, file upload, reply preview |
| `TypingIndicator.jsx` | `components/chat/` | Animated typing dots |
| `MessageContextMenu.jsx` | `components/chat/` | Right-click: reply, edit, delete, star, pin |
| `FilePreview.jsx` | `components/chat/` | Attachment previews |
| `EmojiPicker.jsx` | `components/chat/` | Emoji selection UI |
| `VoiceRecorder.jsx` | `components/chat/` | Record audio messages |
| `DateSeparator.jsx` | `components/chat/` | Date dividers between message groups |
| `CallMessage.jsx` | `components/chat/` | Call history display in chat |

---

## Redux State

### Chat Slice
```javascript
{
  chats: [],              // All user's chats
  activeChat: null,       // Currently selected chat object
  unreadCount: 0,         // Total unread
  typingUsers: [],        // { chatId, userId, userName }
  isLoading: false,
  error: null
}
```

### Message Slice
```javascript
{
  messages: {
    [chatId]: [message, message, ...]
  },
  isLoading: false,
  error: null
}
```

---

## Hooks

| Hook | Description |
|------|-------------|
| `useChatRoom(chatId)` | Auto join/leave socket room with retry |
| `useTypingIndicator(chatId)` | Returns `sendTyping()` function |
| `useOnlinePresence()` | Manages heartbeat + visibility API |
| `useReadReceipts(chatId, messages)` | Marks last unread message as read |
| `useSocketEvent(event, handler)` | Generic socket event listener |

---

## Message Flow

### Sending a Message
1. User types in `MessageInput`, triggers typing indicator
2. User hits Enter → Redux dispatches `sendMessage()`
3. `POST /api/messages` creates Message in DB
4. Backend increments `unreadCount` for recipient
5. Backend broadcasts `chat:message` via Socket.IO to room
6. Recipient's `ChatWindow` receives event → Redux `addMessage()`
7. Message appears in real-time
8. `ChatList` updates last message preview

### Reading a Message
1. Message enters viewport in `ChatWindow`
2. `useReadReceipts` hook marks last unread via socket `message:read`
3. Backend updates `readBy[]` on message + clears `unreadCount`
4. Backend broadcasts `message:read` event to sender
5. Sender sees double checkmark turn blue

---

## Key File Paths

### Backend
- **Models**: `src/models/Chat.js`, `src/models/Message.js`
- **Routes**: `src/routes/chat.routes.js`, `src/routes/message.routes.js`
- **Controllers**: `src/controllers/chatController.js`, `src/controllers/messageController.js`
- **Services**: `src/services/chatService.js`, `src/services/messageService.js`
- **WebSocket**: `src/websocket/chatHandlers.js`, `src/websocket/presenceHandlers.js`

### Frontend
- **Page**: `client/src/pages/Chat.jsx`
- **Components**: `client/src/components/chat/`
- **Services**: `client/src/services/socketService.js`, `messageService.js`, `chatService.js`
- **Hooks**: `client/src/hooks/useSocket.js`
- **Redux**: `client/src/store/slices/chatSlice.js`, `messageSlice.js`
