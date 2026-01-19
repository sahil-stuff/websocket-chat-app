# Shared Hooks

Business logic hooks extracted from UI components for React Native compatibility.

## Overview

This directory contains custom React hooks that encapsulate all business logic for core features:
- **Authentication** - Login, registration, session management
- **Chat Management** - Chat list, operations, search
- **Chat Messaging** - Direct chat functionality
- **Profile** - Profile management and interactions
- **Group Chat** - Group chat functionality
- **Voice Rooms** - Voice room features

## Core Hooks

### 1. `useAuth()`

**NEW** - Authentication business logic hook.

```javascript
import { useAuth } from '/shared/hooks';

function LoginScreen() {
  const { 
    user,
    isAuthenticated,
    loading,
    error,
    login,
    logout,
    register 
  } = useAuth();
  
  const handleLogin = async (credentials) => {
    const success = await login(credentials);
    if (success) navigate('/home');
  };
  
  return (
    <LoginForm onSubmit={handleLogin} loading={loading} error={error} />
  );
}
```

**Features:**
- Login with email/password
- User registration
- Auto-login after registration
- Session persistence (localStorage/AsyncStorage)
- Token management (JWT)
- Logout functionality
- Token refresh
- Auth state checking

**API:**
```typescript
{
  // State
  user: Object | null,
  token: string | null,
  isAuthenticated: boolean,
  loading: boolean,
  error: string | null,
  initializing: boolean,
  
  // Methods
  login: (credentials) => Promise<boolean>,
  register: (userData) => Promise<boolean>,
  logout: () => Promise<boolean>,
  refreshToken: (refreshToken) => Promise<boolean>,
  checkAuth: () => boolean,
  updateUser: (updates) => Promise<void>,
  clearError: () => void,
  getAuthHeaders: () => Object
}
```

---

### 2. `useChat(userHandle, token)`

**NEW** - Chat list management hook.

```javascript
import { useChat } from '/shared/hooks';

function ChatListScreen() {
  const { user, token } = useAuth();
  const { 
    chats,
    filteredChats,
    loading,
    fetchChats,
    createChat,
    deleteChat,
    searchChats 
  } = useChat(user?.handle, token);
  
  useEffect(() => {
    fetchChats();
  }, [fetchChats]);
  
  return (
    <ChatList 
      chats={filteredChats} 
      onDelete={deleteChat}
      onSearch={searchChats}
    />
  );
}
```

**Features:**
- Fetch user's chats
- Create new chat/group
- Delete chat
- Archive/unarchive chat
- Pin/unpin chat
- Mute/unmute notifications
- Mark messages as read
- Search chats

**API:**
```typescript
{
  // State
  chats: Array,
  filteredChats: Array,
  loading: boolean,
  error: string | null,
  searchQuery: string,
  
  // Methods
  fetchChats: (withDetails) => Promise<void>,
  createChat: (chatData) => Promise<Object>,
  deleteChat: (chatId) => Promise<boolean>,
  archiveChat: (chatId, archive) => Promise<boolean>,
  pinChat: (chatId, pin) => Promise<boolean>,
  muteChat: (chatId, duration) => Promise<boolean>,
  markAsRead: (chatId) => Promise<boolean>,
  searchChats: (query) => void,
  updateChat: (chatId, updates) => void,
  clearError: () => void,
  refreshChats: () => Promise<void>
}
```

---

## Feature Hooks

### 3. `useChatLogic(chatId)`

Manages direct chat functionality.

```javascript
import { useChatLogic } from '/shared/hooks';

function ChatScreen({ chatId }) {
  const {
    chatMessages,
    isTyping,
    chatName,
    chatAvatar,
    handleTyping,
    sendMessage,
  } = useChatLogic(chatId);
  
  return (
    // Your UI here
  );
}
```

**Features:**
- Message state management
- Typing indicators
- Socket room management
- User online status
- Reply functionality

### 2. `useProfileLogic(userId)`

Manages user profile data and interactions.

```javascript
import { useProfileLogic } from '/shared/hooks';

function ProfileScreen({ userId }) {
  const {
    profileData,
    posts,
    friends,
    loading,
    handleLikePost,
    handleDeletePost,
  } = useProfileLogic(userId);
  
  return (
    // Your UI here
  );
}
```

**Features:**
- Profile data loading
- Posts CRUD operations
- Friends management
- Follow/unfollow
- Tab and view mode state

### 3. `useGroupChatLogic(groupId)`

Manages group chat functionality.

```javascript
import { useGroupChatLogic } from '/shared/hooks';

function GroupChatScreen({ groupId }) {
  const {
    messages,
    members,
    isAdmin,
    handleSendMessage,
    handleTyping,
  } = useGroupChatLogic(groupId);
  
  return (
    // Your UI here
  );
}
```

**Features:**
- Group message handling
- Member management
- Multi-user typing indicators
- Admin permissions
- Reactions and replies

### 4. `useVoiceRoom(channelId)`

Manages WebRTC voice room connections.

```javascript
import { useVoiceRoom } from '/shared/hooks';

function VoiceRoomScreen({ channelId }) {
  const {
    participants,
    isMuted,
    toggleMute,
    joinRoom,
    leaveRoom,
  } = useVoiceRoom(channelId);
  
  return (
    // Your UI here
  );
}
```

**Features:**
- WebRTC peer connections
- Microphone management
- Speaking detection
- Participant tracking

**Note:** Requires `react-native-webrtc` for React Native.

## Architecture

```
Component (UI Layer)
    ↓
Custom Hook (Business Logic)
    ↓
Services (API/Socket)
    ↓
Backend API
```

## Benefits

✅ **Separation of Concerns:** UI and logic are separate  
✅ **Reusability:** Same hooks work in Web and Mobile  
✅ **Testability:** Business logic can be unit tested  
✅ **Maintainability:** Changes in one place affect all platforms  

## Usage Guidelines

### 1. Import from index
```javascript
import { useChatLogic, useProfileLogic } from '/shared/hooks';
```

### 2. Use in functional components
```javascript
function MyComponent() {
  const { data, actions } = useMyHook(id);
  // ... render UI
}
```

### 3. Don't call conditionally
```javascript
// ❌ Wrong
if (condition) {
  const hook = useMyHook();
}

// ✅ Correct
const hook = useMyHook();
if (condition) {
  // use hook.data
}
```

## React Native Setup

### Required Dependencies
```bash
npm install react-native-webrtc
npm install @react-native-community/netinfo
```

### Environment Variables
```javascript
// .env
REACT_APP_API_URL=https://your-api.com
REACT_APP_SOCKET_URL=wss://your-socket.com
```

### Socket Service
The hooks depend on socketService. For RN:
```javascript
// mobile/services/socketService.js
import io from 'socket.io-client';
// ... same implementation
```

## Testing

```javascript
import { renderHook } from '@testing-library/react-hooks';
import { useChatLogic } from '/shared/hooks';

test('useChatLogic loads messages', () => {
  const { result } = renderHook(() => useChatLogic('chat123'));
  
  expect(result.current.chatMessages).toBeDefined();
});
```

## Compatibility

| Feature | Web | React Native | Notes |
|---------|-----|--------------|-------|
| useAuth | ✅ | ✅ | Full support |
| useChat | ✅ | ✅ | Full support |
| useChatLogic | ✅ | ✅ | Full support |
| useProfileLogic | ✅ | ✅ | Full support |
| useGroupChatLogic | ✅ | ✅ | Full support |
| useVoiceRoom | ✅ | ⚠️ | Needs react-native-webrtc |

## File Structure

```
/shared/hooks/
├── index.js                 # Barrel exports
├── README.md                # This file
├── useAuth.js               # 🆕 Authentication logic
├── useChat.js               # 🆕 Chat list management
├── useChatLogic.js          # Chat business logic
├── useProfileLogic.js       # Profile business logic
├── useGroupChatLogic.js     # Group chat business logic
└── useVoiceRoom.js          # Voice room WebRTC logic
```

## What's New

### January 16, 2026 - Core Hooks Added
- ✅ **useAuth()** - Authentication and session management
- ✅ **useChat()** - Chat list operations and management
- 📝 Updated documentation with usage examples
- 📝 Created comprehensive extraction plan

These hooks extract business logic from authentication and chat list components, enabling full React Native compatibility.

## Migration Guide

See [BUSINESS_LOGIC_EXTRACTION_PLAN.md](../../BUSINESS_LOGIC_EXTRACTION_PLAN.md) for:
- Complete extraction plan
- Before/after examples
- Component-by-component breakdown
- Implementation timeline

## Support

For issues or questions, refer to:
- Main documentation
- Business logic extraction report
- React migration master plan
