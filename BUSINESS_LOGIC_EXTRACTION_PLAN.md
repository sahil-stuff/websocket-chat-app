# Business Logic Extraction Plan

**Status:** 🔄 In Progress  
**Created:** January 16, 2026  
**Purpose:** Extract business logic from React components into reusable hooks for React Native compatibility

---

## Overview

To support React Native, we need to separate **business logic** (state management, API calls, socket events) from **UI components** (JSX, styling). This allows us to share hooks between React Web and React Native while maintaining platform-specific UI.

### Architecture Pattern

```
┌─────────────────────────────────────────┐
│         Shared Hooks (/shared/hooks)    │
│  - useAuth.js                           │
│  - useChat.js                           │
│  - useChatLogic.js (✅ exists)          │
│  - useProfileLogic.js (✅ exists)       │
│  - useGroupChatLogic.js (✅ exists)     │
│  - useVoiceRoom.js (✅ exists)          │
└─────────────────────────────────────────┘
              ↓ ↓ ↓
    ┌─────────┴─┴─────────┐
    ↓                      ↓
┌──────────────┐    ┌──────────────┐
│  React Web   │    │ React Native │
│  (client/)   │    │   (mobile/)  │
│              │    │              │
│  UI Layer    │    │  UI Layer    │
│  - JSX       │    │  - JSX       │
│  - CSS       │    │  - Styles    │
│  - Tailwind  │    │  - Native    │
└──────────────┘    └──────────────┘
```

---

## Current Status

### ✅ Already Extracted (4 hooks)

1. **useChatLogic.js** (247 lines)
   - Direct chat message handling
   - Typing indicators
   - Socket room management
   - Message sending/receiving
   
2. **useGroupChatLogic.js**
   - Group chat messages
   - Member management
   - Multi-user typing
   
3. **useProfileLogic.js**
   - Profile data loading
   - Posts CRUD
   - Friends management
   - Follow/unfollow logic
   
4. **useVoiceRoom.js**
   - Voice room state
   - Participant management
   - Audio controls

### 🔄 In Progress (2 hooks)

1. **useAuth.js** - Authentication business logic
2. **useChat.js** - Chat list and management

---

## Components Needing Extraction

### Priority 1: Core Features (High Impact)

#### 1. Authentication Components ✅

**Source:** `client/src/pages/Auth/`
- `Login.jsx` - Login form logic
- `Register.jsx` - Registration logic

**Extract to:** `/shared/hooks/useAuth.js`

**Business Logic:**
- Login flow (email/password validation)
- Registration flow (form validation)
- Token management
- Auto-login after registration
- Session persistence
- Logout logic
- Password reset flow

**Before:**
```jsx
// Login.jsx - Mixed business logic and UI
function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await authService.login({ email, password });
      localStorage.setItem('token', response.token);
      navigate('/home');
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <form onSubmit={handleLogin}>
      {/* JSX */}
    </form>
  );
}
```

**After:**
```jsx
// Login.jsx - Clean UI component
function Login() {
  const { login, isLoading, error } = useAuth();
  
  const handleSubmit = async (formData) => {
    await login(formData);
  };
  
  return (
    <LoginForm onSubmit={handleSubmit} loading={isLoading} error={error} />
  );
}
```

---

#### 2. Chat List Components ✅

**Source:** `client/src/pages/Messages/`
- `MessageList.jsx` - Chat list display
- `ChatWindow.jsx` - Active chat (partially extracted)

**Extract to:** `/shared/hooks/useChat.js`

**Business Logic:**
- Fetch user chats
- Create new chat/group
- Search/filter chats
- Mark as read
- Delete chat
- Archive chat
- Pin/unpin chat
- Mute notifications

**Before:**
```jsx
// MessageList.jsx
function MessageList() {
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const fetchChats = async () => {
      const data = await chatService.getUserChats(handle);
      setChats(data.chats);
      setLoading(false);
    };
    fetchChats();
  }, [handle]);
  
  const handleDeleteChat = async (chatId) => {
    await chatService.deleteChat(chatId);
    setChats(prev => prev.filter(c => c._id !== chatId));
  };
  
  return (/* JSX */);
}
```

**After:**
```jsx
// MessageList.jsx
function MessageList() {
  const { 
    chats, 
    loading, 
    deleteChat, 
    pinChat, 
    archiveChat 
  } = useChat();
  
  return (/* JSX - just UI */);
}
```

---

### Priority 2: Social Features (Medium Impact)

#### 3. Stories Components

**Source:** `client/src/pages/Stories/`
- `StoriesPage.jsx`
- `StoryViewer.jsx`
- `StoryCreator.jsx`

**Extract to:** `/shared/hooks/useStories.js`

**Business Logic:**
- Fetch stories
- Create story (image/video/text)
- View story (increment view count)
- Story privacy controls
- Story reactions/replies
- Story deletion
- Story expiration logic

---

#### 4. Profile Components (Partial)

**Source:** `client/src/pages/Profile/`
- `ProfilePage.jsx` (uses useProfileLogic ✅)
- `ProfileEdit.jsx`
- `Settings.jsx`

**Extract to:** Enhance `/shared/hooks/useProfileLogic.js`

**Additional Logic Needed:**
- Update profile picture
- Update cover photo
- Edit bio/details
- Privacy settings
- Account settings
- Security settings

---

#### 5. Social Feed Components

**Source:** `client/src/pages/Home/`
- `HomePage.jsx`
- `PostCard.jsx`
- `CreatePost.jsx`

**Extract to:** `/shared/hooks/useFeed.js`

**Business Logic:**
- Fetch feed posts
- Create post
- Like/unlike post
- Comment on post
- Share post
- Delete post
- Report post
- Load more pagination

---

### Priority 3: Communication Features (Medium Impact)

#### 6. Voice Room Components (Partial)

**Source:** `client/src/pages/VoiceRooms/`
- `VoiceRoomPage.jsx` (uses useVoiceRoom ✅)
- `VoiceRoomList.jsx`

**Extract to:** Enhance `/shared/hooks/useVoiceRoom.js`

**Additional Logic:**
- Join/leave voice room
- Mute/unmute microphone
- Speaker controls
- Hand raise
- Participant list updates

---

#### 7. Video Call Components

**Source:** `client/src/pages/VideoCall/`
- `VideoCallPage.jsx`
- `IncomingCall.jsx`

**Extract to:** `/shared/hooks/useVideoCall.js`

**Business Logic:**
- Initiate call
- Accept/reject call
- End call
- WebRTC connection
- Camera toggle
- Microphone toggle
- Screen share
- Call notifications

---

### Priority 4: Secondary Features (Low Impact)

#### 8. Communities/Groups

**Source:** `client/src/pages/Communities/`

**Extract to:** `/shared/hooks/useCommunities.js`

**Business Logic:**
- Fetch communities
- Join/leave community
- Create community
- Community posts
- Community members

---

#### 9. Notifications

**Source:** `client/src/components/common/NotificationPanel.jsx`

**Extract to:** `/shared/hooks/useNotifications.js`

**Business Logic:**
- Fetch notifications
- Mark as read
- Delete notification
- Real-time notification updates

---

#### 10. Search

**Source:** `client/src/pages/Search/`

**Extract to:** `/shared/hooks/useSearch.js`

**Business Logic:**
- Search users
- Search chats
- Search posts
- Search communities
- Search history

---

## Extraction Guidelines

### 1. Hook Structure Pattern

```javascript
/**
 * useFeature Hook
 * 
 * Business logic for [Feature Name]
 * Platform-agnostic - works with React Web & React Native
 */
export const useFeature = (params) => {
  // 1. State
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // 2. API Calls
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await apiService.getData(params);
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [params]);
  
  // 3. Socket Events
  useEffect(() => {
    socketService.on('event', handleEvent);
    return () => socketService.off('event', handleEvent);
  }, []);
  
  // 4. Business Logic Functions
  const createItem = useCallback(async (itemData) => {
    // Logic here
  }, []);
  
  // 5. Return API
  return {
    // State
    data,
    loading,
    error,
    // Actions
    fetchData,
    createItem,
  };
};
```

### 2. What to Extract

**✅ DO Extract:**
- State management (useState, useReducer)
- API calls (fetch, axios)
- Socket.IO events
- Form validation logic
- Data transformations
- Business rules
- Side effects (useEffect)
- Computed values (useMemo)

**❌ DON'T Extract:**
- JSX/rendering logic
- CSS classes/styling
- UI-specific state (modal open/closed, dropdown expanded)
- Animation logic
- Platform-specific code (DOM manipulation)

### 3. Testing Strategy

Each extracted hook should have:
```javascript
// useFeature.test.js
describe('useFeature', () => {
  it('should fetch data on mount', async () => {
    const { result } = renderHook(() => useFeature(params));
    await waitFor(() => expect(result.current.data).toBeTruthy());
  });
  
  it('should handle errors', async () => {
    // Test error scenarios
  });
});
```

---

## Implementation Timeline

### Phase 1: Core Auth & Chat (Week 1) ✅
- [x] Create `/shared/hooks/useAuth.js`
- [x] Create `/shared/hooks/useChat.js`
- [x] Document extraction pattern
- [x] Create `/shared/hooks/index.js` barrel export

### Phase 2: Social Features (Week 2)
- [ ] Extract stories logic → `useStories.js`
- [ ] Extract feed logic → `useFeed.js`
- [ ] Enhance profile logic in `useProfileLogic.js`

### Phase 3: Communication (Week 3)
- [ ] Enhance voice room logic in `useVoiceRoom.js`
- [ ] Extract video call logic → `useVideoCall.js`
- [ ] Extract notifications → `useNotifications.js`

### Phase 4: Secondary Features (Week 4)
- [ ] Extract communities → `useCommunities.js`
- [ ] Extract search → `useSearch.js`
- [ ] Extract settings → `useSettings.js`

---

## Metrics & Success Criteria

### Current Metrics
- **Total Components:** ~50
- **Components with Extracted Logic:** 4 (8%)
- **Shared Hooks:** 4
- **Code Reusability:** 8%

### Target Metrics
- **Total Components:** ~50
- **Components with Extracted Logic:** 40 (80%)
- **Shared Hooks:** 15+
- **Code Reusability:** 80%
- **React Native Ready:** Yes

### Success Criteria
- ✅ All business logic in `/shared/hooks/`
- ✅ UI components are < 100 lines
- ✅ No API calls in components
- ✅ No socket event handlers in components
- ✅ 80%+ test coverage for hooks
- ✅ React Native can import and use all hooks

---

## Documentation

Each hook must have:

1. **JSDoc Comments**
```javascript
/**
 * useAuth - Authentication business logic
 * 
 * Handles login, registration, logout, and session management
 * Platform-agnostic hook for React Web & React Native
 * 
 * @returns {Object} Auth state and methods
 * @property {Object|null} user - Current user object
 * @property {boolean} isAuthenticated - Auth status
 * @property {boolean} loading - Loading state
 * @property {Function} login - Login function
 * @property {Function} logout - Logout function
 * @property {Function} register - Register function
 */
```

2. **Usage Examples**
```javascript
// In documentation
function LoginScreen() {
  const { login, loading, error } = useAuth();
  
  const handleLogin = async (credentials) => {
    const success = await login(credentials);
    if (success) navigate('/home');
  };
  
  return <LoginForm onSubmit={handleLogin} />;
}
```

3. **README Entry**
- Hook purpose
- Parameters
- Return values
- Usage example
- Related hooks

---

## Benefits of Extraction

### For Development
- ✅ **Code Reusability**: Write once, use in web + mobile
- ✅ **Easier Testing**: Test business logic independently
- ✅ **Better Organization**: Clear separation of concerns
- ✅ **Maintainability**: Change logic in one place

### For React Native
- ✅ **Platform Agnostic**: Same hooks work everywhere
- ✅ **Consistent Behavior**: Same logic, different UI
- ✅ **Faster Development**: Just build UI layer
- ✅ **Shared Types**: TypeScript definitions work across platforms

### For Team
- ✅ **Clearer Components**: UI components < 100 lines
- ✅ **Easier Onboarding**: Standard hook pattern
- ✅ **Predictable**: Same pattern everywhere
- ✅ **Scalable**: Easy to add features

---

## Next Steps

1. ✅ Create initial hooks (useAuth, useChat)
2. ✅ Document pattern and guidelines
3. [ ] Extract Priority 1 components
4. [ ] Add comprehensive tests
5. [ ] Create React Native sample app
6. [ ] Verify cross-platform compatibility
7. [ ] Document all hooks in `/shared/hooks/README.md`
8. [ ] Create migration guide for developers

---

## Resources

- [React Hooks Documentation](https://react.dev/reference/react)
- [React Native Compatibility Guide](REACT_NATIVE_COMPATIBILITY.md)
- [Shared Hooks README](/shared/hooks/README.md)
- [Testing Hooks Guide](https://react-hooks-testing-library.com/)

---

**Status:** 🚀 Ready for Phase 1 Completion  
**Next Action:** Review and test useAuth + useChat hooks
