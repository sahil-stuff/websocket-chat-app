# Dating Chat Integration - Implementation Plan
## Date: March 11, 2026

---

## Problem Statement

The dating system backend is complete with match creation and chat services, but:

1. **Chat Model Validation Error:** Dating chats can't be created because 'dating' is not in the Chat type enum
2. **No UI Integration:** Matched profiles can't message each other through the UI
3. **Wrong Navigation:** Matches page "Message" button uses wrong user IDs and routes
4. **Missing Chat List:** Dating chats don't appear in the main chat interface

---

## Current State Analysis

### ✅ What Exists (Backend):

**Dating Chat Service** (`src/services/datingChatService.js`):
- `createDatingChat(matchId)` - Creates chat for match
- `getDatingChats(datingProfileId)` - Gets all dating chats
- `sendDatingMessage()` - Sends message in dating chat
- `getDatingMessages()` - Retrieves messages
- `deleteDatingChat()` - Removes chat on unmatch

**Auto-Chat Creation:**
```javascript
// In matchEngineService.js - when match is created
if (isMutual) {
  match = await matchEngineService.createMatch(
    likerProfileId,
    likedProfileId,
    compatibilityScore
  );
  // Chat is auto-created in discoveryService.js
}
```

### ❌ What's Broken:

**1. Chat Model Validation Error:**
```javascript
// Current Chat.js model
type: {
  type: String,
  enum: ['individual', 'group', 'community'], // ← 'dating' missing!
  required: true
}

// But datingChatService.js tries to create:
await Chat.create({
  type: 'dating', // ← Will fail validation!
  matchId: matchId,
  participants: match.datingProfiles
});
```

**2. Wrong User IDs in Matches Page:**
```javascript
// client/src/pages/discovery/Matches.jsx
<button
  onClick={() => navigate(`/chat?user=${otherProfile._id || otherProfile.mainProfile}`)}
>
  Message
</button>

// Problems:
// - Uses main profile ID, not dating profile ID
// - Navigates to general chat, not dating chat
// - Doesn't use matchId
```

**3. No Dating Chat UI:**
- No component to display dating chats
- No route for dating chat
- No integration in main chat list

---

## Implementation Plan

### Phase 1: Fix Chat Model (CRITICAL - 15 minutes)

**File:** `src/models/Chat.js`

**Change:**
```javascript
// BEFORE
type: {
  type: String,
  enum: ['individual', 'group', 'community'],
  required: true
}

// AFTER
type: {
  type: String,
  enum: ['individual', 'group', 'community', 'dating'],
  required: true
}
```

**Also Add:**
```javascript
// Add matchId field for dating chats
matchId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: 'Match',
  default: null,
  index: true
}
```

**Test:**
```bash
# Restart server
node index.js

# Test match creation
# Should auto-create dating chat without errors
```

---

### Phase 2: Fix Matches Page Navigation (30 minutes)

**File:** `client/src/pages/discovery/Matches.jsx`

**Current Code:**
```javascript
const otherProfile = match.otherProfile || match.user;
// ...
<button
  onClick={() => navigate(`/chat?user=${otherProfile._id || otherProfile.mainProfile}`)}
>
  Message
</button>
```

**Fixed Code:**
```javascript
// Get the dating profile ID (not main profile ID)
const otherDatingProfileId = match.datingProfiles?.find(id => 
  id !== currentUserDatingProfileId
);

<button
  onClick={() => navigate(`/dating/chat/${match._id}`)}
  className="..."
>
  <span className="material-symbols-outlined text-sm">send</span>
  Message
</button>
```

**Why This Works:**
- Uses `match._id` to identify the conversation
- Routes to dating-specific chat page
- Backend can look up chat by matchId

---

### Phase 3: Create Dating Chat Component (2-3 hours)

**New File:** `client/src/pages/dating/DatingChat.jsx`

**Features:**
```javascript
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import MainLayout from '../../components/layouts/MainLayout';
import api from '../../services/api';
import { socketService } from '../../services/socketService';

export default function DatingChat() {
  const { matchId } = useParams();
  const [match, setMatch] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMatchAndChat();
  }, [matchId]);

  const loadMatchAndChat = async () => {
    try {
      // Get match details
      const matchRes = await api.get(`/dating/matches/${matchId}`);
      setMatch(matchRes.data.match);

      // Get or create chat
      const chatRes = await api.post('/dating/chats', { matchId });
      const chatId = chatRes.data.chat._id;

      // Load messages
      const messagesRes = await api.get(`/dating/chats/${chatId}/messages`);
      setMessages(messagesRes.data.messages);

      // Listen for new messages
      socketService.on('dating:message', handleNewMessage);
    } catch (error) {
      console.error('Failed to load chat:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNewMessage = (message) => {
    if (message.matchId === matchId) {
      setMessages(prev => [...prev, message]);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim()) return;

    try {
      await api.post(`/dating/chats/${match.chatId}/messages`, {
        content: newMessage,
        type: 'text'
      });
      setNewMessage('');
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  return (
    <MainLayout>
      <div className="flex flex-col h-screen">
        {/* Chat Header */}
        <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg border-b border-slate-200/50 dark:border-white/10 p-4">
          <div className="flex items-center gap-3">
            <img
              src={match?.otherProfile?.photos[0]?.url}
              alt={match?.otherProfile?.displayName}
              className="w-12 h-12 rounded-full"
            />
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {match?.otherProfile?.displayName}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {match?.compatibilityScore}% Match
              </p>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map(msg => (
            <div key={msg._id} className={`flex ${msg.sender === currentUserId ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-xs px-4 py-2 rounded-xl ${
                msg.sender === currentUserId 
                  ? 'bg-pink-500 text-white' 
                  : 'bg-white/70 dark:bg-white/5 text-slate-900 dark:text-white'
              }`}>
                {msg.content}
              </div>
            </div>
          ))}
        </div>

        {/* Message Input */}
        <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg border-t border-slate-200/50 dark:border-white/10 p-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Type a message..."
              className="flex-1 px-4 py-2 rounded-xl bg-white/70 dark:bg-white/5 border border-slate-200/50 dark:border-white/10"
            />
            <button
              onClick={sendMessage}
              className="px-6 py-2 bg-gradient-to-r from-pink-500 to-purple-500 text-white rounded-xl"
            >
              Send
            </button>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
```

**Add Route:**
```javascript
// In client/src/App.jsx
<Route path="/dating/chat/:matchId" element={<DatingChat />} />
```

---

### Phase 4: Integrate Dating Chats in Main Chat List (1-2 hours)

**File:** `client/src/components/chat/ChatList.jsx`

**Add Dating Chats Section:**
```javascript
const [datingChats, setDatingChats] = useState([]);

useEffect(() => {
  loadDatingChats();
}, []);

const loadDatingChats = async () => {
  try {
    // Get user's dating profile
    const profileRes = await api.get('/dating/profile');
    if (profileRes.data.profile) {
      // Get dating chats
      const chatsRes = await api.get(`/dating/chats?profileId=${profileRes.data.profile._id}`);
      setDatingChats(chatsRes.data.chats);
    }
  } catch (error) {
    console.error('Failed to load dating chats:', error);
  }
};

// In render:
<div className="space-y-2">
  {/* Dating Chats Section */}
  {datingChats.length > 0 && (
    <>
      <div className="px-4 py-2 text-sm font-semibold text-slate-600 dark:text-slate-400">
        Dating Matches
      </div>
      {datingChats.map(chat => (
        <div
          key={chat.matchId}
          onClick={() => navigate(`/dating/chat/${chat.matchId}`)}
          className="flex items-center gap-3 p-3 hover:bg-white/10 cursor-pointer rounded-xl"
        >
          <div className="relative">
            <img
              src={chat.profile.photos[0]?.url}
              alt={chat.profile.displayName}
              className="w-12 h-12 rounded-full"
            />
            <div className="absolute -top-1 -right-1 w-4 h-4 bg-pink-500 rounded-full flex items-center justify-center">
              <span className="material-symbols-outlined text-white text-xs">favorite</span>
            </div>
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              {chat.profile.displayName}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 truncate">
              {chat.lastMessage?.content || 'Start chatting!'}
            </p>
          </div>
          {chat.unreadCount > 0 && (
            <div className="w-6 h-6 bg-pink-500 rounded-full flex items-center justify-center">
              <span className="text-white text-xs font-bold">{chat.unreadCount}</span>
            </div>
          )}
        </div>
      ))}
      <div className="border-t border-slate-200/50 dark:border-white/10 my-2"></div>
    </>
  )}

  {/* Regular Chats */}
  <div className="px-4 py-2 text-sm font-semibold text-slate-600 dark:text-slate-400">
    Messages
  </div>
  {/* ... existing chat list ... */}
</div>
```

---

### Phase 5: Add Dating Chat API Routes (30 minutes)

**New File:** `src/routes/dating.routes.js`

**Add Chat Routes:**
```javascript
const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const datingChatService = require('../services/datingChatService');

// Get all dating chats for a profile
router.get('/chats', requireAuth, async (req, res, next) => {
  try {
    const { profileId } = req.query;
    const chats = await datingChatService.getDatingChats(profileId);
    res.json({ success: true, chats });
  } catch (error) {
    next(error);
  }
});

// Create or get dating chat for a match
router.post('/chats', requireAuth, async (req, res, next) => {
  try {
    const { matchId } = req.body;
    const chat = await datingChatService.createDatingChat(matchId);
    res.json({ success: true, chat });
  } catch (error) {
    next(error);
  }
});

// Get messages for a dating chat
router.get('/chats/:chatId/messages', requireAuth, async (req, res, next) => {
  try {
    const { chatId } = req.params;
    const { page, limit } = req.query;
    const result = await datingChatService.getDatingMessages(chatId, { page, limit });
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
});

// Send message in dating chat
router.post('/chats/:chatId/messages', requireAuth, async (req, res, next) => {
  try {
    const { chatId } = req.params;
    const { content, type } = req.body;
    const senderProfileId = req.user.datingProfileId; // Assuming this is set
    
    const message = await datingChatService.sendDatingMessage(
      chatId,
      senderProfileId,
      { content, type }
    );
    
    res.json({ success: true, message });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
```

**Register Routes:**
```javascript
// In index.js or main routes file
const datingRoutes = require('./routes/dating.routes');
app.use('/api/dating', datingRoutes);
```

---

## Testing Plan

### 1. Backend Testing:

```bash
# Test 1: Create match and verify chat auto-creation
POST /api/dating/swipe/like
{
  "targetProfileId": "dating_profile_id"
}

# Expected: If mutual like, match created with chat

# Test 2: Get dating chats
GET /api/dating/chats?profileId=dating_profile_id

# Expected: Returns list of dating chats

# Test 3: Send message
POST /api/dating/chats/chat_id/messages
{
  "content": "Hello!",
  "type": "text"
}

# Expected: Message sent successfully
```

### 2. Frontend Testing:

**Test Flow:**
1. Login as User A
2. Go to Discovery Feed
3. Swipe right on User B
4. Login as User B (different browser/incognito)
5. Swipe right on User A
6. Both users should see match notification
7. Click "Message" button on Matches page
8. Should navigate to `/dating/chat/match_id`
9. Send messages back and forth
10. Check main chat list - dating chat should appear
11. Verify real-time message delivery

---

## Success Criteria

### ✅ Phase 1 Complete When:
- Chat model accepts 'dating' type
- No validation errors on chat creation
- Server restarts without errors

### ✅ Phase 2 Complete When:
- "Message" button navigates to correct route
- Uses matchId instead of user IDs
- No console errors on click

### ✅ Phase 3 Complete When:
- Dating chat page loads
- Shows match info in header
- Messages display correctly
- Can send and receive messages
- Real-time updates work

### ✅ Phase 4 Complete When:
- Dating chats appear in main chat list
- Separated from regular chats
- Shows match badge/indicator
- Unread counts display
- Clicking navigates to dating chat

### ✅ Phase 5 Complete When:
- All API routes respond correctly
- Authentication works
- Error handling in place
- Returns proper data format

---

## Timeline Estimate

- **Phase 1:** 15 minutes (critical fix)
- **Phase 2:** 30 minutes (navigation fix)
- **Phase 3:** 2-3 hours (dating chat component)
- **Phase 4:** 1-2 hours (chat list integration)
- **Phase 5:** 30 minutes (API routes)

**Total:** 4-6 hours of development time

---

## Priority Order

1. **CRITICAL:** Phase 1 (Chat model fix) - Do this FIRST
2. **HIGH:** Phase 5 (API routes) - Needed for frontend
3. **HIGH:** Phase 2 (Navigation fix) - User-facing issue
4. **MEDIUM:** Phase 3 (Dating chat component) - Core feature
5. **MEDIUM:** Phase 4 (Chat list integration) - Discoverability

---

## Notes

- All dating chats use dating profile IDs, not main profile IDs
- Match ID is the key to linking chat to match
- WebSocket events need to be properly connected
- Consider adding typing indicators for dating chats
- May want to add "icebreaker" prompts for first messages
- Consider showing shared interests in chat header
