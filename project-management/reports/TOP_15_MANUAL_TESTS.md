# Top 15 High-Value Manual Tests

**Date:** June 2026
**Objective:** Execute high-impact manual tests for unverified fixes and critical pending issues to identify production-blocking bugs.
**Source Documents:** PENDING_ISSUES.md, SPRINT1_VALIDATION_GAP_ANALYSIS.md, COMMUNICATION_SPRINT1_COMPLETION.md

---

## Messaging

### 1. Authorization Bypass Exploit Test (C1-005)
- **Why it matters:** This is the highest-risk unverified fix from Sprint 1. A failure here means any user can manipulate messages in any chat, a critical security breach.
- **Expected Bug(s):** A malicious user can successfully react to or mark messages as read in a conversation they are not a part of.
- **Required Accounts:** 3 (`User A`, `User B`, `User C`)
- **Required Tools:** Postman (or any WebSocket client), Browser DevTools
- **Estimated Time:** 30 minutes
- **PASS Criteria:** The server emits an `error:auth` or similar authorization error to User C's client. The message in User A/B's chat remains unchanged.
- **FAIL Criteria:** A reaction from User C appears on the message in User A/B's chat. The server fails silently without an error.
- **Evidence to Capture:** Screenshot of the API client showing the emitted event and the server's error response. Screenshot of the chat window showing no reaction was added.

### 2. Offline Message Delivery Stress Test (C4-001 & C4-002)
- **Why it matters:** Sprint 1 fixed message acknowledgments (C4-001), but full state reconciliation (C4-002) is a P0 issue for Sprint 3. This tests the boundary between the two, where data loss is most likely.
- **Expected Bug(s):** Messages sent by User B while User A is offline are never delivered to User A upon reconnection. Messages sent by User A while offline are lost.
- **Required Accounts:** 2 (`User A`, `User B`)
- **Required Tools:** Browser DevTools (Network Throttling)
- **Estimated Time:** 20 minutes
- **PASS Criteria:** All messages sent by both users during the offline window are correctly delivered to the other party upon reconnection, in the correct order.
- **FAIL Criteria:** Any message is lost. Messages arrive out of order. The app crashes or requires a manual refresh to sync.
- **Evidence to Capture:** Screen recording of both users' browsers, showing the full offline/online cycle and the final synchronized chat history.

### 3. Unread Count Drift Under Load (C1-002)
- **Why it matters:** This is a P0 issue that erodes user trust. Sprint 1's duplicate message fix (C1-001) may have reduced drift, but this test verifies if the core issue persists under adverse conditions.
- **Expected Bug(s):** The unread count badge shows a non-zero number even when all messages have been read. The count increments incorrectly during rapid message delivery.
- **Required Accounts:** 2 (`User A`, `User B`)
- **Required Tools:** A simple script to send messages rapidly, or fast manual typing.
- **Estimated Time:** 15 minutes
- **PASS Criteria:** The unread count badge is always accurate. It correctly increments with new messages and resets to zero when the chat is opened.
- **FAIL Criteria:** The badge shows a "phantom" notification. The count does not match the actual number of unread messages.
- **Evidence to Capture:** Screenshot of the chat list showing the incorrect badge count next to a chat with no unread messages.

### 4. Event Listener Accumulation Test (C1-004)
- **Why it matters:** This P0 bug can degrade performance over time, leading to a slow, unresponsive UI and duplicate state mutations. It's a memory leak that's hard to detect with short tests.
- **Expected Bug(s):** After several network disconnect/reconnect cycles, the UI becomes sluggish. Receiving one message updates the UI multiple times (e.g., message appears twice, unread count jumps by 2).
- **Required Accounts:** 2 (`User A`, `User B`)
- **Required Tools:** Browser DevTools (Network Throttling, Performance Monitor)
- **Estimated Time:** 25 minutes
- **PASS Criteria:** The application's responsiveness remains consistent after 10+ reconnect cycles. Each message results in exactly one UI update.
- **FAIL Criteria:** Noticeable UI lag. Duplicate message rendering in the chat window. Performance monitor shows an increasing number of event listeners.
- **Evidence to Capture:** Performance recording showing listener count growth. Screen recording of the UI exhibiting duplicate updates.

---

## Voice & Video Calls

### 5. Anonymous Incoming Call Test (Caller Identity Bug)
- **Why it matters:** A P0 trust-breaker. Users are unlikely to answer calls from "User" instead of a known contact, defeating the purpose of the feature.
- **Expected Bug(s):** The incoming call notification displays the generic string "User is calling you" instead of the caller's actual name (e.g., "Aevin Black is calling you").
- **Required Accounts:** 2 (`User A`, `User B`)
- **Required Tools:** Two separate browser instances/devices.
- **Estimated Time:** 10 minutes
- **PASS Criteria:** The incoming call notification correctly and consistently displays the caller's `name` or `displayName`.
- **FAIL Criteria:** The notification shows "User is calling you" or any other generic placeholder.
- **Evidence to Capture:** Screenshot of the incoming call banner showing the incorrect caller ID.

### 6. MediaStream Leak on Abnormal Call End (C3-001)
- **Why it matters:** A P0 privacy and resource-hogging bug. The camera/microphone remains active after a call, which is a major privacy violation and drains battery.
- **Expected Bug(s):** After ending a video call by closing the browser tab (not using the hang-up button), the device's camera LED stays on. The browser continues to show the "recording" icon.
- **Required Accounts:** 2 (`User A`, `User B`)
- **Required Tools:** Two separate browser instances/devices. A device with a physical camera indicator light.
- **Estimated Time:** 15 minutes
- **PASS Criteria:** The camera LED and browser recording indicator turn off immediately (within 2-3 seconds) after the tab is closed.
- **FAIL Criteria:** The camera LED or browser recording indicator remains active for more than 5 seconds after the tab is closed.
- **Evidence to Capture:** Photo or screen recording showing the camera light still on after the application tab has been closed.

### 7. Silent TCP Drop / "Ghost Call" Test (C4-007)
- **Why it matters:** A core reliability issue where the app appears connected but isn't. For calls, this means one user can be stuck in a "ringing" or "connected" state for up to 45 seconds after the other has dropped.
- **Expected Bug(s):** User A initiates a call to User B. User A then disconnects their internet (e.g., turns off Wi-Fi). User B's phone continues to ring for an extended period (30-45s) before timing out.
- **Required Accounts:** 2 (`User A`, `User B`)
- **Required Tools:** Two devices, ability to abruptly disconnect one from the network.
- **Estimated Time:** 10 minutes
- **PASS Criteria:** When the caller's network is cut, the recipient's device stops ringing within a reasonable time (e.g., 5-10 seconds).
- **FAIL Criteria:** The recipient's device continues ringing for more than 20 seconds after the caller has lost their connection.
- **Evidence to Capture:** Video showing both devices, demonstrating the long delay between the network drop and the call termination on the second device.

### 8. Screen Share "Stop" Button Test (C3-006)
- **Why it matters:** Sprint 1 claimed this was "already correct," but this is a common point of failure. This test verifies the `track.onended` handler is actually working as expected.
- **Expected Bug(s):** During a video call, User A starts screen sharing. They then click the browser's native "Stop sharing" button (NOT the app's button). User B continues to see a frozen frame of the screen share, and User A's camera does not resume.
- **Required Accounts:** 2 (`User A`, `User B`)
- **Required Tools:** Two separate browser instances/devices.
- **Estimated Time:** 10 minutes
- **PASS Criteria:** When the browser's native "Stop sharing" button is clicked, the screen share on User B's end terminates cleanly, and User A's video feed automatically switches back to their camera.
- **FAIL Criteria:** User B is left with a frozen frame. User A's camera does not reactivate.
- **Evidence to Capture:** Screen recording of both users' views demonstrating the failure to revert to the camera feed.

---

## Presence & Location

### 9. Multi-Tab Presence Flapping Test (C4-009)
- **Why it matters:** A common use case (multiple tabs) makes the user's presence status unreliable for their friends, undermining the "live" feel of the app.
- **Expected Bug(s):** With the app open in two or more tabs, the user's presence indicator rapidly toggles between "Online" and "Offline" for other users. Closing one tab incorrectly marks the user as offline.
- **Required Accounts:** 2 (`User A`, `User B`)
- **Required Tools:** Multiple browser tabs.
- **Estimated Time:** 10 minutes
- **PASS Criteria:** The user's presence remains stable and "Online" as long as at least one tab is open and active. Closing one of several tabs does not change the online status.
- **FAIL Criteria:** The presence indicator for User A (as seen by User B) flickers. Closing one tab causes User A to appear offline.
- **Evidence to Capture:** Screen recording of User B's view, showing User A's presence indicator flapping.

### 10. Stale Map Centering Test
- **Why it matters:** A P0 trust-breaker. If the map opens to a completely wrong location from a previous session, it makes the entire location feature feel unreliable.
- **Expected Bug(s):** User A, in Jewar, opens the map. They pan to Agra and close the app. They reopen the app. The map incorrectly centers on Agra (the last viewed location from localStorage) instead of their current physical location (Jewar).
- **Required Accounts:** 1
- **Required Tools:** Browser DevTools (to inspect localStorage and mock geolocation if needed).
- **Estimated Time:** 15 minutes
- **PASS Criteria:** On app open, the map briefly centers on the last known position from localStorage, but then quickly and automatically flies to the user's actual current location provided by the browser's geolocation API.
- **FAIL Criteria:** The map opens and remains centered on the stale location from the previous session, requiring a manual "center on me" click to fix.
- **Evidence to Capture:** Screen recording of the app load, showing the map centering on the wrong location and staying there. Screenshot of localStorage showing the stale coordinates.

---

## Other High-Value Tests

### 11. Event Flood DoS Test (C4-004)
- **Why it matters:** A partially verified fix. While general stability was tested, specific event flood vectors might still exist, posing a DoS risk.
- **Expected Bug(s):** A script rapidly sending `message:react` events causes high server CPU usage and noticeable latency for other users.
- **Required Accounts:** 3 (`User A` the attacker, `User B` and `User C` the observers)
- **Required Tools:** Node.js script with `socket.io-client` to flood events. Server monitoring tool.
- **Estimated Time:** 30 minutes
- **PASS Criteria:** The server correctly throttles the incoming reactions. Users B and C experience no degradation in service. The server's CPU usage remains stable.
- **FAIL Criteria:** The server's CPU spikes. Messages between Users B and C are delayed. The server crashes.
- **Evidence to Capture:** Server CPU graph. Screen recording showing latency between users B and C during the event flood.

### 12. Stuck Typing Indicator Test (C1-006)
- **Why it matters:** A P1 UX issue that creates conversational friction.
- **Expected Bug(s):** User A types in a chat. They then abruptly lose their network connection. For User B, the "User A is typing..." indicator remains visible indefinitely.
- **Required Accounts:** 2 (`User A`, `User B`)
- **Required Tools:** Browser DevTools (Network Throttling).
- **Estimated Time:** 10 minutes
- **PASS Criteria:** The typing indicator automatically disappears after a reasonable timeout (e.g., 5-10 seconds) when the typing user disconnects.
- **FAIL Criteria:** The typing indicator remains stuck for more than 15 seconds.
- **Evidence to Capture:** Screenshot of User B's chat showing the stuck indicator long after User A has gone offline.

### 13. Mobile Camera Switching During Call (C3-009)
- **Why it matters:** A standard feature for any mobile video calling app. Its absence is a significant feature gap.
- **Expected Bug(s):** During a video call on a mobile device, there is no button to switch between the front and rear cameras, or the button exists but does not work.
- **Required Accounts:** 2 (`User A`, `User B`)
- **Required Tools:** A mobile device (phone or tablet) with front and rear cameras.
- **Estimated Time:** 10 minutes
- **PASS Criteria:** A camera-switching UI control is present and functional, allowing the user to seamlessly flip between front and rear cameras during an active call.
- **FAIL Criteria:** No switch control is visible. The control is visible but tapping it does nothing or breaks the video stream.
- **Evidence to Capture:** Screen recording from the mobile device during a call, demonstrating the missing or non-functional camera switch.

### 14. Auto-Hiding Call Controls on Mobile (C3-007)
- **Why it matters:** On a small mobile screen, persistent controls obscure the video feed. Controls that can't be recalled make it impossible to mute or hang up.
- **Expected Bug(s):** During a video call on a mobile device, the call controls (mute, end call, etc.) either never hide, or they hide and cannot be brought back by tapping on the screen.
- **Required Accounts:** 2 (`User A`, `User B`)
- **Required Tools:** A mobile device.
- **Estimated Time:** 10 minutes
- **PASS Criteria:** Call controls auto-hide after a few seconds of inactivity. A single tap anywhere on the video feed brings the controls back.
- **FAIL Criteria:** Controls are permanently visible. Controls hide and cannot be recalled.
- **Evidence to Capture:** Screen recording from the mobile device demonstrating the faulty control-hiding behavior.

### 15. Message Ordering Under Network Latency (C1-008)
- **Why it matters:** An unverified fix from Sprint 1. While hard to reproduce manually, a "flaky network" simulation can help validate the client-side sorting logic.
- **Expected Bug(s):** User A sends two messages in quick succession ("Message 1", then "Message 2"). Due to network conditions, User B receives them in the wrong order ("Message 2", then "Message 1") and the UI displays them in that incorrect order.
- **Required Accounts:** 2 (`User A`, `User B`)
- **Required Tools:** Browser DevTools (Network Throttling with high latency and low bandwidth).
- **Estimated Time:** 15 minutes
- **PASS Criteria:** Even if the WebSocket frames arrive out of order, the messages in User B's chat window are always displayed in the correct chronological order based on their `createdAt` timestamp.
- **FAIL Criteria:** The messages appear in the UI in the order they were received from the network, not their creation order.
- **Evidence to Capture:** Screenshot of the WebSocket message log showing out-of-order delivery, and a corresponding screenshot of the chat UI showing the incorrectly ordered messages.