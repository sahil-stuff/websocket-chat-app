# Message Delete Endpoints - Added ✅

## Issue
Frontend was calling delete endpoints that didn't exist:
- `DELETE /api/messages/:messageId/delete-for-me` → 404
- `DELETE /api/messages/:messageId/delete-for-everyone` → 404

## Solution
Added two new specific endpoints to match frontend expectations.

## Endpoints Added

### 1. Delete Message For Me
**Endpoint:** `DELETE /api/messages/:messageId/delete-for-me`

**Description:** Deletes message from current user's view only. Other users can still see it.

**Implementation:**
- Adds user ID to message's `deletedFor` array
- Message hidden only for requesting user
- Broadcasts deletion event to user's socket only
- No permission check needed (anyone can delete for themselves)

**Response:**
```json
{
  "success": true,
  "message": "Message deleted for you"
}
```

### 2. Delete Message For Everyone
**Endpoint:** `DELETE /api/messages/:messageId/delete-for-everyone`

**Description:** Deletes message for all participants in the chat.

**Implementation:**
- Sets `deletedForEveryone` flag to true
- Sets `deletedAt` timestamp
- Broadcasts deletion event to all users in chat
- Permission check: Only message sender or chat admin can delete

**Response:**
```json
{
  "success": true,
  "message": "Message deleted for everyone"
}
```

**Error (if not sender):**
```json
{
  "success": false,
  "message": "You can only delete your own messages for everyone"
}
```

## WebSocket Events

### message:deleted-for-me
Emitted to specific user when they delete a message for themselves.
```javascript
{
  messageId: "...",
  chatId: "..."
}
```

### message:deleted-for-everyone
Emitted to all users in chat when message is deleted for everyone.
```javascript
{
  messageId: "...",
  chatId: "..."
}
```

## Files Modified

### 1. src/routes/message.routes.js
Added two new routes:
```javascript
// Delete message for me
router.delete('/:messageId/delete-for-me',
    authenticate,
    [param('messageId').isMongoId()],
    validate,
    messageController.deleteMessageForMe
);

// Delete message for everyone
router.delete('/:messageId/delete-for-everyone',
    authenticate,
    [param('messageId').isMongoId()],
    validate,
    messageController.deleteMessageForEveryone
);
```

### 2. src/controllers/messageController.js
Added two new controller functions:
- `deleteMessageForMe()` - Handles delete for current user
- `deleteMessageForEveryone()` - Handles delete for all users

## Model Methods Used

Both endpoints use existing Message model methods:
- `message.deleteForUser(userId)` - Adds user to deletedFor array
- `message.deleteForEveryone()` - Sets deletedForEveryone flag

## Testing

### Test Delete For Me
```bash
curl -X DELETE http://localhost:4000/api/messages/MESSAGE_ID/delete-for-me \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Test Delete For Everyone
```bash
curl -X DELETE http://localhost:4000/api/messages/MESSAGE_ID/delete-for-everyone \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Frontend Integration

Frontend already calls these endpoints correctly:
```javascript
// Delete for me
await api.delete(`/messages/${message._id}/delete-for-me`);

// Delete for everyone
await api.delete(`/messages/${message._id}/delete-for-everyone`);
```

## Status: ✅ COMPLETE

**Backend restart required** to apply the new routes and controllers.

Run: `npm start` or restart your backend server.
