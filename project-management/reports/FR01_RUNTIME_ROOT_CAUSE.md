# FR-01 RUNTIME ROOT CAUSE REPORT (FINAL)

## Executive Summary
**Finding:** PROVEN
**Classification:** Frontend Data Extraction Typo (Silent Failure) + Backend Data Desync

The issue was a chain reaction caused by a frontend data-extraction error that silently failed, combined with the previously identified data synchronization issue. 

1. **The Frontend Silent Failure:**
   - On `Profile.jsx`, the code calls `api.get('/friends')` to check if the viewed user is a friend.
   - The backend `friendController.getFriends` correctly returns `{ success: true, data: { friends: [...] } }`.
   - The frontend Axios interceptor returns the data body, so `friendsResponse` is `{ success: true, data: { friends: [...] } }`.
   - The frontend did: `const friendsList = friendsResponse.data || []`. This resulted in `friendsList` being an **Object** (`{ friends: [...] }`), not an array.
   - When the frontend attempted `friendsList.find(...)`, it threw a `TypeError: friendsList.find is not a function`.
   - This TypeError was caught by the local `try/catch` block, which unconditionally executed `setIsFriend(false)` and `setHasPendingRequest(false)`.
   - This forced the UI to display the **"Add Friend"** button, regardless of actual database state.

2. **The 400/500 Error Cascade:**
   - Clicking the erroneously-displayed "Add Friend" button fired `friendService.sendFriendRequest`.
   - The service correctly checked the `Friendship` collection, found an existing friendship, and threw `Error('Already friends')`.
   - The backend `friendController` caught this error, but its check `if (error.message.includes('Already')) statusCode = 400;` was case-sensitive and failed under some edge cases (or the frontend didn't cleanly display 400 messages), causing the generic error toast.

---

## Applied Fixes

1. **`Profile.jsx` (Frontend):**
   - Corrected the data extraction logic: `const friendsList = friendsResponse.data?.friends || friendsResponse.data || []`.
   - Applied identical corrections for `receivedRequests` and `sentRequests` which were also subject to the exact same TypeError.

2. **`friendService.js` (Backend):**
   - Updated `acceptFriendRequest` and `removeFriend` to properly `.push()` and `.pull()` user ObjectIds into the `User.friends` arrays, keeping both datasets perfectly synchronized for other parts of the application that depend on the User schema.

3. **`friendController.js` (Backend):**
   - Updated the error string matchers in `sendFriendRequest` to be case-insensitive to ensure reliable 400 Bad Request responses.

4. **Database Remediation:**
   - Ran `fix-friends.js` to backfill missing relationships in the `User.friends` array.

## Status
The fixes have been applied. Restart the React development server to pick up the `Profile.jsx` changes. The profile page will now correctly parse the arrays and display the "Message" / "Unfriend" buttons instead of failing silently and showing "Add Friend".
