# Component Refactoring Checklist

Components that need to be updated to use the new business logic hooks.

## Priority Components (Using New Hooks)

### 🔴 High Priority - Core Features

#### 1. ChatWindow Component
**File:** `/client/src/components/chat/ChatWindow.jsx`  
**Hook:** `useChatLogic(chatId)`  
**Status:** ⏳ Pending Refactor

**Changes Needed:**
```diff
- import { useEffect, useRef, useState } from 'react'
+ import { useChatLogic } from '/shared/hooks/useChatLogic'
- // Remove all useState and useEffect for business logic
+ const { chatMessages, chatName, chatAvatar, isTyping, handleTyping, ... } = useChatLogic(chatId)
```

**Benefits:**
- Reduce component from ~200 lines to ~100 lines
- Business logic reusable in React Native
- Easier testing

---

#### 2. Profile Component
**File:** `/client/src/pages/Profile.jsx`  
**Hook:** `useProfileLogic(userId)`  
**Status:** ⏳ Pending Refactor

**Changes Needed:**
```diff
- import { useState, useEffect } from 'react'
+ import { useProfileLogic } from '/shared/hooks/useProfileLogic'
- // Remove all business logic
+ const { profileData, posts, friends, handleLikePost, handleDeletePost, ... } = useProfileLogic(userId)
```

**Benefits:**
- Reduce component from 339 lines to ~200 lines
- Centralize profile logic
- Share with mobile app

---

#### 3. GroupChat Component
**File:** `/client/src/pages/groups/GroupChat.jsx`  
**Hook:** `useGroupChatLogic(groupId)`  
**Status:** ⏳ Pending Refactor

**Changes Needed:**
```diff
- import { useEffect, useRef, useState } from 'react'
+ import { useGroupChatLogic } from '/shared/hooks/useGroupChatLogic'
- // Remove all useState, socket listeners, etc.
+ const { messages, members, isAdmin, handleSendMessage, handleTyping, ... } = useGroupChatLogic(groupId)
```

**Benefits:**
- Reduce component from 622 lines to ~350 lines
- Clean separation of UI and logic
- Easier to maintain

---

#### 4. Voice Room Components
**Files:** Any components using voice rooms  
**Hook:** `useVoiceRoom(channelId)` (already in `/shared/hooks/`)  
**Status:** ⏳ Update Imports

**Changes Needed:**
```diff
- import useVoiceRoom from '../hooks/useVoiceRoom'
+ import { useVoiceRoom } from '/shared/hooks'
```

---

## 🟡 Medium Priority - Supporting Features

### 5. ChatList Component
**File:** `/client/src/components/chat/ChatList.jsx`  
**Potential Hook:** `useChatListLogic()`  
**Status:** 📋 Analyze

**Functionality to Extract:**
- Chat list loading
- Search/filter logic
- Unread count
- Last message tracking

---

### 6. Post Components
**Files:** `/client/src/components/posts/*`  
**Potential Hook:** `usePostLogic(postId)`  
**Status:** 📋 Analyze

**Functionality to Extract:**
- Like/unlike
- Comment handling
- Share functionality
- Media upload

---

### 7. Story Components
**Files:** Story viewer/creator components  
**Potential Hook:** `useStoryLogic()`  
**Status:** 📋 Analyze

**Functionality to Extract:**
- Story creation
- Story viewing
- Story progress
- Reactions

---

## 🟢 Low Priority - UI-Heavy Components

### 8. Navigation Components
**Files:** Sidebar, Header, etc.  
**Status:** ✅ Mostly UI-only

**Note:** These are primarily presentational and may not need hooks.

---

## Implementation Strategy

### Phase 1: Refactor Core Components ⏳
1. Update ChatWindow to use `useChatLogic` ✅
2. Update Profile to use `useProfileLogic` ✅
3. Update GroupChat to use `useGroupChatLogic` ✅
4. Update voice room imports ✅

### Phase 2: Test Web App ⏳
1. Run development server
2. Test all chat functionality
3. Test profile features
4. Test group chats
5. Test voice rooms

### Phase 3: Extract Additional Hooks 📋
1. Create `useChatListLogic`
2. Create `usePostLogic`
3. Create `useStoryLogic`
4. Create other specialized hooks as needed

### Phase 4: React Native Migration 📋
1. Setup RN project structure
2. Import shared hooks
3. Build RN-specific UI components
4. Test on iOS/Android

---

## Example Refactor

### Before:
```jsx
export default function ChatWindow() {
  const { chatId } = useParams();
  const [activeChat, setActiveChat] = useState(null);
  const [typingUsers, setTypingUsers] = useState([]);
  const { user, token } = useSelector((state) => state.auth);
  
  useEffect(() => {
    loadChatDetails();
  }, [chatId]);
  
  const loadChatDetails = async () => {
    // ... 30 lines of code
  };
  
  const handleTyping = (isTyping) => {
    // ... 10 lines of code
  };
  
  // ... more business logic
  
  return (
    <div>
      {/* UI rendering */}
    </div>
  );
}
```

### After:
```jsx
import { useChatLogic } from '/shared/hooks';

export default function ChatWindow() {
  const { chatId } = useParams();
  const {
    activeChat,
    chatMessages,
    typingUsers,
    chatName,
    chatAvatar,
    status,
    isTyping,
    handleTyping,
    setReplyTo,
    messagesEndRef,
  } = useChatLogic(chatId);
  
  return (
    <div>
      {/* UI rendering using hook values */}
    </div>
  );
}
```

**Lines Reduced:** ~200 → ~100 (50% reduction)  
**Business Logic:** Moved to reusable hook  
**UI Code:** Clean and focused  

---

## Testing Checklist

After refactoring each component:

- [ ] Component renders without errors
- [ ] All features work as before
- [ ] Socket events are handled correctly
- [ ] State updates properly
- [ ] No console errors or warnings
- [ ] Performance is maintained or improved
- [ ] TypeScript types (if applicable)

---

## Notes

1. **Backward Compatibility:** Keep old components working during migration
2. **Incremental Migration:** Refactor one component at a time
3. **Testing:** Test thoroughly after each refactor
4. **Documentation:** Update component docs after changes

---

## Success Metrics

- ✅ Reduced component complexity
- ✅ Improved code reusability
- ✅ Better testability
- ✅ React Native ready
- ✅ Easier maintenance

---

**Last Updated:** January 15, 2026  
**Status:** Hooks created, ready for component refactoring
