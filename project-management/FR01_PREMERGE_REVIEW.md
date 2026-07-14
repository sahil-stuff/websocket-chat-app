# PRE-MERGE ARCHITECTURAL REVIEW: FR-01

## 1. Execution Path Comparison

### `getFriends`
**BEFORE:**
`friendController` → Queried `Friendship` with `$or: [{ user1: handle }, { user2: handle }]`, mapped string handles, queried `User` for `handle name photo`, returned flat array.
**AFTER:**
`friendController` → `friendService.getFriends(handle)` → Queries `Friendship` with `$or` on `user._id`, populates `user1` and `user2` with `handle name avatar isOnline`, returns array mapped with `friendsSince`.

### `getFriendRequests`
**BEFORE:**
`friendController` → Queried `FriendRequest` with `to: handle`, extracted `from` string handles, queried `User` for `handle name photo`, manually mapped the user objects to a `from` property on each request object.
**AFTER:**
`friendController` → `friendService.getFriendRequests(handle, 'received')` → Queries `FriendRequest` using `receiver: user._id`, populates `sender` and `receiver` with `handle name avatar`. Returns the array of Mongoose documents.

### `sendFriendRequest`
**BEFORE:**
`friendController` → Validated existence manually, checked existing friendship, created `FriendRequest` with `from` and `to` as strings (causing ValidationError).
**AFTER:**
`friendController` → `friendService.sendFriendRequest(from, to)` → Converts handles to `ObjectId`, validates, creates `FriendRequest`, creates notification, emits `friend:request-received` socket event.

### `acceptFriendRequest`
**BEFORE:**
`friendController` → Queried by `from` and `to` strings, set status, created `Friendship` using strings (ValidationError).
**AFTER:**
`friendController` → `friendService.acceptFriendRequest(from, to)` → Converts to `ObjectId`, updates request, creates `Friendship`, creates notification, emits `friend:request-accepted` socket event.

### `rejectFriendRequest`
**BEFORE:**
`friendController` → Queried by `from` and `to` strings, updated status.
**AFTER:**
`friendController` → `friendService.rejectFriendRequest(from, to)` → Converts to `ObjectId`, updates request status.

---

## 2. API Contract Validation

**DIFFERENCES FOUND:**

1. **`getFriends` Response Payload:**
   - **Old:** `friends: [{ _id, handle, name }]` (Note: `photo` was requested but schema uses `avatar`, so it was effectively undefined).
   - **New:** `friends: [{ _id, handle, name, avatar, isOnline, friendsSince }]`
   - *Assessment:* Additive change. Safe.

2. **`getFriendRequests` Response Payload (CRITICAL BREAKAGE):**
   - **Old:** The returned request objects contained a manually mapped `from` property containing the sender's user details (e.g., `request.from.name`).
   - **New:** The service uses Mongoose `.populate('sender')` and `.populate('receiver')`. It does **not** map this to a `from` property.
   - *Assessment:* The frontend `Friends.jsx` explicitly does `const person = item.from || item`. Because `item.from` is now undefined, it will fallback to `item`, and `item.name` will be undefined. This breaks the pending friend requests UI completely.

3. **HTTP Status Codes:**
   - Error handling mimics previous behavior (404 for not found, 400 for already friends / bad requests, 500 for generic). Safe.

---

## 3. Service Coverage

- **Coverage:** 100%. All five controller actions now completely delegate to `friendService`.
- **Remaining Logic:** None. The controller only extracts request body/params, calls the service, and handles HTTP response mapping.

---

## 4. Error Handling

- **Validation Errors:** Handled correctly.
- **Not Found Errors:** Controller string-matches "not found" from service errors to return 404 instead of 500.
- **Duplicate Requests:** Controller string-matches "Already" and "Cannot" to return 400.
- **Unexpected Exceptions:** Caught and wrapped in 500 responses.

*Note:* String-matching error messages is a slightly fragile pattern, but it preserves the exact original API contract behavior.

---

## 5. Regression Audit

- **Dependencies:** The frontend `Friends.jsx` relies on `request.from`, which is missing in the new service response.
- **Socket Events:** The `friendService` correctly broadcasts `friend:request-received` and `friend:request-accepted`, fixing the lack of real-time updates.
- **Notifications:** Notifications are now correctly created by the service, which the old controller missed entirely.

---

## 6. Runtime Test Matrix

If the API contract were fixed, the following matrix would apply:

| Test Case | PASS Criteria | FAIL Criteria | Artifacts |
|---|---|---|---|
| **1. Send Request** | User B receives real-time UI update; DB `status: 'pending'` | 500 error; No socket event received by User B | Network tab, DB state |
| **2. Accept Request** | User A receives real-time UI update; DB `status: 'accepted'`; `Friendship` created | UI does not update; `Friendship` missing | Console logs, DB state |
| **3. Reject Request** | DB `status: 'rejected'` | Error thrown; status stays pending | DB state |
| **4. Duplicate Request** | 400 Bad Request error returned | 500 error; duplicate document created | Network tab |
| **5. Self Request** | 400 Bad Request error returned | Request created to oneself | Network tab |
| **6. Friends List** | Both users appear in each other's lists with online status | List empty; 500 error | Screenshot |
| **7. Real-Time Update** | User B UI updates without page refresh | Page refresh required to see request | Video capture |

---

## Conclusion

**NOT READY FOR RUNTIME TESTING**

**Reason:** The implementation breaks the `getFriendRequests` API contract. The frontend `Friends.jsx` expects the sender's user object to be on the `from` property, but `friendService` returns it on the `sender` property via Mongoose population. The controller must map `sender` to `from` before returning the response to avoid breaking the UI.
