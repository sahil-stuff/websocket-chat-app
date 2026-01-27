# Chat Header Display Issue

## Current Status
- ✅ Real-time messaging working
- ✅ Typing indicators working
- ❌ Chat header shows "Test Group" instead of user name
- ❌ Online/offline status not showing

## Problem
The chat header is displaying "Test Group" which suggests:
1. `activeChat.isGroup` is `true` (should be `false` for individual chat)
2. `activeChat.name` is "Test Group"
3. The chat details are not loading correctly

## What Should Display
For individual chat between hehe_beka and yo_aevin:
- **Name**: "Aevin Black" or "yo_aevin" (the other user's name/handle)
- **Status**: "Online" or "Offline" with green/gray badge
- **Avatar**: Other user's avatar

## Investigation Needed
Check browser console for:
```
[ChatWindow] Chat details response: ...
[ChatWindow] Chat details loaded successfully: ...
```

This will show what data the API is returning.

## Likely Causes
1. Chat type is set to 'group' instead of 'individual'
2. Chat participants not populated correctly
3. API response structure issue

## Next Steps
1. Check console logs for chat details loading
2. Verify chat document in database has correct type
3. Ensure participants are populated with user data
4. Fix chat type if needed

## Files to Check
- `client/src/components/chat/ChatWindow.jsx` - getChatName(), getStatus(), getChatAvatar()
- `src/controllers/chatController.js` - getChatById endpoint
- Database - chats collection document structure
