# RUNTIME VERIFICATION WORKSHEET: FR-01

**Milestone:** FR-01 (friendController bypasses friendService)
**Status:** IMPLEMENTED (Pending Human Verification)

## Objective
Verify that `friendController.js` correctly utilizes `friendService.js` for all friend-related endpoints, eliminating the Mongoose Validation Errors and successfully emitting WebSocket events for real-time updates.

## Verification Checklist

### 1. Send Friend Request
- [ ] Open two separate browser windows/sessions (User A and User B).
- [ ] Log in as User A in Window 1 and User B in Window 2.
- [ ] As User A, navigate to User B's profile and click "Add Friend" (or equivalent action).
- [ ] **Expected Result (User A):** The UI should indicate the request was sent successfully without any 500 errors.
- [ ] **Expected Result (User B):** Window 2 should immediately receive a real-time notification/update indicating a friend request was received (via the `friend:request-received` socket event).

### 2. Database Verification (Send Request)
- [ ] Check the MongoDB `friendrequests` collection.
- [ ] **Expected Result:** A new document should exist where `sender` and `receiver` are valid ObjectIds (not string handles), and `status` is `'pending'`.

### 3. Accept Friend Request
- [ ] As User B, navigate to the Friend Requests page.
- [ ] Click "Accept" on User A's request.
- [ ] **Expected Result (User B):** The UI should reflect the acceptance successfully.
- [ ] **Expected Result (User A):** Window 1 should receive a real-time notification/update indicating the friend request was accepted (via the `friend:request-accepted` socket event).

### 4. Database Verification (Accept Request)
- [ ] Check the MongoDB `friendrequests` collection.
- [ ] **Expected Result:** The `status` of the request should now be `'accepted'`.
- [ ] Check the MongoDB `friendships` collection.
- [ ] **Expected Result:** A new document should exist where `user1` and `user2` are valid ObjectIds linking User A and User B.

### 5. Get Friends / Friend Requests
- [ ] As User A or B, refresh the Friends List page.
- [ ] **Expected Result:** Both users should appear in each other's friends list without backend errors.

## Notes for Human Tester
If any step fails, or if a 500 Internal Server Error occurs on the backend during these actions, the milestone is not verified and requires further debugging.
