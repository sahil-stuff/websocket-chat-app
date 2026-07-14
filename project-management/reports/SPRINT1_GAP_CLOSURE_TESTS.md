# Sprint 1 Fix Validation — Gap Closure Test Plan

**Date:** June 2026
**Objective:** Provide explicit, executable test scenarios to validate the three fixes from Sprint 1 that were identified as `UNVERIFIED` or `PARTIALLY VERIFIED` in the Gap Analysis report.
**Source Document:** `project-management/reports/SPRINT1_VALIDATION_GAP_ANALYSIS.md`

---

## 1. Test Case: C1-005 Authorization Bypass

**Objective:**
To verify that a user cannot perform actions (e.g., react to a message) in a chat conversation they are not a participant of. This test directly validates the server-side `isParticipant()` check.

**Setup:**
- A dedicated chat room must exist between `User A` and `User B`.
- At least one message must exist in this chat room.
- `User C` must exist but must NOT be a participant in the chat room.
- An API client capable of emitting WebSocket events (e.g., a Node.js script, Postman's WebSocket client) is required.

**Required Users:**
- `User A` (e.g., `bekajames@gmail.com`)
- `User B` (e.g., `blackaevin@gmail.com`)
- `User C` (any other registered user)

**Step-by-Step Execution:**
1.  **Login as User A:** In a browser, log in as User A and start a chat with User B. Send a message, "Hello World".
2.  **Obtain IDs:** Using the browser's DevTools (Network tab), inspect the `message:new` or a similar event to find and record the `chatId` and the `messageId` of the "Hello World" message.
3.  **Login as User C:** In a separate incognito browser window, log in as User C to ensure they have an active session. Obtain their JWT authentication token from browser storage (`localStorage` or cookies).
4.  **Configure API Client:**
    -   Set up the API client to connect to the WebSocket server endpoint.
    -   Configure the connection headers to use the authentication token for `User C`.
5.  **Connect as User C:** Initiate the WebSocket connection from the API client. Verify the connection is successful.
6.  **Attempt Unauthorized Action:** Using the API client, emit a `message:react` event with the following payload, using the IDs from Step 2:
    ```json
    {
      "chatId": "[chatId from A-B chat]",
      "messageId": "[messageId from A-B chat]",
      "reaction": "👍"
    }
    ```
7.  **Observe:** Monitor the API client for any response from the server and check the chat window of `User A` and `User B`.

**Expected Result:**
- The server should send an error event (e.g., `error:auth`, `unauthorized`) back to the API client connected as `User C`.
- The message in the chat window for `User A` and `User B` should NOT show a "👍" reaction.

**PASS Criteria:**
- ✅ The server sends a specific authorization error back to the malicious client (User C).
- ✅ The UI for `User A` and `User B` is not updated with the reaction.

**FAIL Criteria:**
- ❌ A "👍" reaction appears on the message for `User A` and/or `User B`.
- ❌ The server does not send an error and fails silently.

**Evidence to Capture:**
- Screenshot of the API client showing the emitted `message:react` event and the `error:auth` response from the server.
- Screenshot of `User A`'s chat window showing the message without any reaction after the test.

---

## 2. Test Case: C4-004 Event Flood Protection (Rate Limiting)

**Objective:**
To verify that the server correctly throttles high-frequency, low-importance events like `chat:typing` to prevent denial-of-service attacks and reduce server load.

**Setup:**
- A chat room must exist between `User A` (the attacker) and `User B` (the observer).
- A small script (e.g., Node.js with `socket.io-client`) is required to flood events.

**Required Users:**
- `User A` (e.g., `bekajames@gmail.com`)
- `User B` (e.g., `blackaevin@gmail.com`)

**Step-by-Step Execution:**
1.  **Login as User B:** In a browser, log in as User B and open the chat with User A.
2.  **Login as User A (Script):** Obtain the JWT for User A.
3.  **Configure Flood Script:** Create a script that connects to the WebSocket server using User A's token and emits the `chat:typing` event in a rapid loop (e.g., 10 times per second for 5 seconds).
    ```javascript
    // Example Node.js script snippet
    const socket = io("http://localhost:4000", { auth: { token: "USER_A_JWT" } });
    socket.on('connect', () => {
      console.log('Connected as User A. Starting flood...');
      const floodInterval = setInterval(() => {
        socket.emit('chat:typing', { chatId: "[chatId]" });
      }, 100); // Emit 10x per second

      setTimeout(() => clearInterval(floodInterval), 5000); // Stop after 5 seconds
    });
    ```
4.  **Execute Script:** Run the flood script.
5.  **Observe:** While the script is running, carefully observe the "User is typing..." indicator in `User B`'s browser window.

**Expected Result:**
- The "User is typing..." indicator for `User B` should appear and remain visible, but it should not flicker rapidly. The UI should update at the throttled rate (e.g., once every 2-3 seconds), not 10 times per second.
- The server should not crash or exhibit performance degradation.

**PASS Criteria:**
- ✅ The typing indicator in User B's UI appears stable and does not flicker uncontrollably.
- ✅ The server remains responsive throughout the test.

**FAIL Criteria:**
- ❌ The typing indicator in User B's UI flickers rapidly, indicating the events are not being throttled.
- ❌ The server or User B's client application crashes or becomes unresponsive.

**Evidence to Capture:**
- A screen recording of `User B`'s browser window during the test, showing the stable (or flickering) typing indicator.
- The flood script code used for the test.

---

## 3. Test Case: C1-008 Message Ordering Verification

**Objective:**
To verify that the frontend reducer correctly sorts incoming messages by their `createdAt` timestamp, ensuring a consistent chronological order even if messages are delivered by the network out of sequence.

**Setup:**
- This test is best performed as a **unit test** for the relevant Redux reducer (`messageSlice` or similar), as simulating out-of-order network delivery manually is unreliable.
- A unit testing environment (e.g., Vitest, Jest) is required.

**Required Users:**
- N/A (Unit Test)

**Step-by-Step Execution (as a Unit Test):**
1.  **Initialize State:** Create an initial reducer state that is empty or contains one existing message.
2.  **Define Payloads:** Create two or more mock message payloads. Critically, ensure their `createdAt` timestamps are out of chronological order relative to their dispatch order.
    ```javascript
    const message1 = { id: 'msg1', content: 'First', createdAt: '2026-06-20T10:00:00.000Z' };
    const message2 = { id: 'msg2', content: 'Third', createdAt: '2026-06-20T10:02:00.000Z' };
    const message3 = { id: 'msg3', content: 'Second', createdAt: '2026-06-20T10:01:00.000Z' };
    ```
3.  **Dispatch Actions:** Dispatch the `addMessage` (or equivalent) action to the reducer, but intentionally in the wrong order.
    ```javascript
    let state = reducer(initialState, addMessage(message1));
    state = reducer(state, addMessage(message2)); // Dispatch 'Third' message
    state = reducer(state, addMessage(message3)); // Dispatch 'Second' message last
    ```
4.  **Assert Final State:** Inspect the final `state.messages` array.

**Expected Result:**
- Despite being added to the reducer out of order, the final `messages` array in the Redux store should be sorted correctly by the `createdAt` field.

**PASS Criteria:**
- ✅ The final `state.messages` array is `[message1, message3, message2]`.
- ✅ The content of the messages in the final array is `['First', 'Second', 'Third']`.

**FAIL Criteria:**
- ❌ The final `state.messages` array is in the order of dispatch: `[message1, message2, message3]`.
- ❌ The test throws an error.

**Evidence to Capture:**
- The complete unit test file (`messageSlice.test.js` or similar) containing the test case.
- A screenshot of the test runner output showing the test passing.