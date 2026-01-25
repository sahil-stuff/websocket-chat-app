# React Hooks Error Fix

## Error
```
Uncaught Error: Rendered more hooks than during the previous render.
```

## Root Cause
The ChatWindow component had an early return (`if (!chatId)`) **before** calling hooks, which violates React's Rules of Hooks.

### Rules of Hooks
1. **Only call hooks at the top level** - Don't call hooks inside loops, conditions, or nested functions
2. **Call hooks in the same order** - Every render must call the same hooks in the same order

### The Problem
```javascript
// BEFORE - WRONG ❌
export default function ChatWindow() {
  const { chatId } = useParams()
  // ... some state hooks
  
  // Early return BEFORE hooks
  if (!chatId) {
    return <div>No chat selected</div>
  }
  
  // These hooks are called conditionally!
  useChatRoom(chatId)  // ❌ Not called when !chatId
  useTypingIndicator(chatId)  // ❌ Not called when !chatId
  useSocketEvent(...)  // ❌ Not called when !chatId
  useEffect(...)  // ❌ Not called when !chatId
}
```

When `chatId` changes from a value to `null` (or vice versa), the number of hooks changes, causing React to throw an error.

## Solution
Move all hooks **before** any early returns:

```javascript
// AFTER - CORRECT ✅
export default function ChatWindow() {
  const { chatId } = useParams()
  // ... state hooks
  
  // ALL hooks called first
  useChatRoom(chatId)  // ✅ Always called
  useTypingIndicator(chatId)  // ✅ Always called
  useSocketEvent(...)  // ✅ Always called
  useEffect(...)  // ✅ Always called
  
  // Early return AFTER all hooks
  if (!chatId) {
    return <div>No chat selected</div>
  }
  
  // Rest of component logic
}
```

## Additional Fixes
- Added optional chaining (`user?._id`) to prevent errors when user is undefined
- Ensured all hooks are called in the same order on every render

## Files Modified
- `client/src/components/chat/ChatWindow.jsx`

## Testing
1. Hard refresh browser (Ctrl+Shift+R)
2. Navigate to `/chat` (no chatId)
3. **Expected**: "No Chat Selected" message appears without errors
4. Click on a chat
5. **Expected**: Chat window loads without errors
6. Navigate back to `/chat`
7. **Expected**: No errors in console

## Status
✅ Fixed - Chat window now follows React's Rules of Hooks
