# Next Manual Test: Offline Message Queuing and Reconnection Delivery Test

**Test Name:** Offline Message Queuing and Reconnection Delivery Test (Scenario 1.3)

**Preconditions:**
* Backend running locally (`node index.js`).
* Frontend running locally (`npm run dev`).
* Two distinct users (e.g., User 1 and User 2) logged in on separate browser instances/profiles.
* Both users are successfully navigated to the same active chat room and can exchange messages.
* DevTools (F12) is open for User 1 with the Network tab selected.

**Step-by-step instructions:**
1. Send a baseline message from User 1 to User 2 to confirm normal real-time connectivity.
2. In User 1's browser, go to the Network tab and change throttling from "No throttling" to "Offline".
3. Type "Test offline message" in User 1's chat input and click Send.
4. Observe User 1's UI for any pending, queued, or offline indicator.
5. Verify that User 2 does NOT receive the message while User 1 is offline.
6. In User 1's browser, change network throttling back to "No throttling" (Online).
7. Observe User 1's UI and WebSocket frames as the connection is automatically re-established.
8. Verify that User 2 receives the exact message automatically without User 1 needing to manually retry.

**Expected result:**
* When offline, the message is seamlessly captured by the frontend queue instead of failing silently.
* The application does not crash or throw unhandled socket errors.
* Upon reconnection, the WebSocket automatically reconnects, rejoins the required room, and flushes the queued message via the acknowledgment protocol.
* User 2 receives the delayed message immediately upon User 1's successful reconnection.

**PASS criteria:**
* Message is gracefully queued without critical errors while offline.
* Message is delivered successfully exactly ONCE upon reconnection.
* User 2 sees the message in the correct chronological order alongside prior messages.

**FAIL criteria:**
* Application crashes or throws unhandled promise rejections/socket errors in the console.
* Message is lost completely (never arrives at User 2 after reconnection).
* Message arrives duplicated at User 2 due to multiple queue flushes.
* UI locks up or requires a hard page refresh to recover connectivity.

**Evidence to capture:**
* Screenshot of the Network tab showing the offline toggle, WebSocket disconnect, and subsequent reconnect.
* Screenshot of the Console logs verifying the queue intercept and successful queue flush.
* Screenshot of User 1 and User 2's chat windows showing the final synchronized message state.

**Related story IDs:**
* C4-001 (Ack protocol / Offline queuing)
* C1-003 (Socket reconnect and room rejoin)