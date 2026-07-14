# FR-01 API CONTRACT AUDIT

## 1. Original Controller Response Shape

### `getFriends`
**URL:** `GET /api/friends`
```json
{
  "success": true,
  "data": {
    "friends": [
      {
        "_id": "60a...",
        "handle": "john",
        "name": "John Doe",
        "photo": undefined
      }
    ]
  }
}
```
*(Note: `photo` was requested in the `.select()` clause, but the User schema uses `avatar`, resulting in `undefined`.)*

### `getFriendRequests`
**URL:** `GET /api/friends/requests`
```json
{
  "success": true,
  "data": {
    "requests": [
      {
        "_id": "60b...",
        "from": {
          "_id": "60a...",
          "handle": "john",
          "name": "John Doe",
          "photo": undefined
        },
        "to": "jane",
        "status": "pending",
        "createdAt": "2026-06-29T10:00:00Z"
      }
    ]
  }
}
```

---

## 2. Current friendService Response Shape

### `getFriends`
```json
[
  {
    "_id": "60a...",
    "handle": "john",
    "name": "John Doe",
    "avatar": "https://...",
    "isOnline": true,
    "friendsSince": "2026-06-25T10:00:00Z"
  }
]
```

### `getFriendRequests`
```json
[
  {
    "_id": "60b...",
    "sender": {
      "_id": "60a...",
      "handle": "john",
      "name": "John Doe",
      "avatar": "https://..."
    },
    "receiver": {
      "_id": "60c...",
      "handle": "jane",
      "name": "Jane Doe",
      "avatar": "https://..."
    },
    "status": "pending",
    "createdAt": "2026-06-29T10:00:00Z"
  }
]
```

---

## 3. Properties Renamed / Restructured

| Endpoint | Original API Property | Service Property | Impact |
|---|---|---|---|
| `getFriends` | `photo` | `avatar` | **None/Positive.** `photo` was undefined anyway. Frontend `getAvatarUrl` expects `avatar`. |
| `getFriendRequests` | `from` | `sender` | **CRITICAL.** Frontend expects `request.from` to hold the populated User object. |
| `getFriendRequests` | `to` | `receiver` | **CRITICAL.** Frontend API contract specifies `to`. |

---

## 4. Frontend Consumers

- **File:** `client/src/pages/Friends.jsx`
- **Logic:** `const person = item.from || item`
- **Dependency:** The UI explicitly expects `item.from` when rendering pending friend requests to display the requester's name, handle, and avatar. Because `item.from` is missing, the fallback `item` is used, causing `item.name` to be undefined.

---

## 5. The Canonical API Contract

The controller must act as the translation layer between the internal `friendService` (which correctly uses schema names `sender` and `receiver`) and the stable public API (which expects `from` and `to`).

### Fix Required:
In `friendController.getFriendRequests`:
```javascript
const rawRequests = await friendService.getFriendRequests(handle, 'received');
const requests = rawRequests.map(req => {
    const r = req.toObject ? req.toObject() : req;
    return {
        ...r,
        from: r.sender,
        to: r.receiver
    };
});
```

This guarantees 100% backward compatibility with `client/src/pages/Friends.jsx` while maintaining the architectural correctness of `friendService`.
