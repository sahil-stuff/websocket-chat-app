# Runtime Findings Reconciliation

**Date**: June 2026
**Source**: Live runtime observations
**Objective**: Re-evaluate project state based on new, superseding evidence. This document reconciles observed failures with prior audit findings and assumptions.

---

## 1. Presence is Unreliable

*   **Observation**: A user's presence status is not consistently accurate for other users.
*   **Severity**: P1 (High)
*   **Likely Subsystem**: Presence & WebSocket Service

### Reassessment

*   **Supported Audit Findings**:
    *   This directly confirms the risk identified in **Test #9: Multi-Tab Presence Flapping Test (C4-009)** from `TOP_15_MANUAL_TESTS.md`. The test predicted that multiple tabs would make presence unreliable, which is now proven at runtime.
    *   It validates the "Likely Findings" in `GEMINI_KNOWLEDGE_GAPS.md` which stated: "Multiple tabs causing presence flapping is likely a common occurrence among actual users".

*   **Disproven Assumptions**:
    *   No prior assumption of reliability is disproven; rather, a high-risk theory is now confirmed as a definite bug.

---

## 2. Users Only Appear Online When Both Are Inside Chat

*   **Observation**: A user's "online" status is only visible to others if both parties have the same chat conversation open. Global presence is not functioning.
*   **Severity**: P0 (Critical)
*   **Likely Subsystem**: Backend WebSocket Service (Room/Broadcast Logic)

### Reassessment

*   **Supported Audit Findings**:
    *   This provides a specific root cause for the general unreliability noted elsewhere. While no audit explicitly predicted this failure mode, it is a severe symptom of the architectural flaws identified in `GEMINI_KNOWLEDGE_GAPS.md`:
        *   "The structural coupling of the Socket.io lifecycle to the `MainLayout` component is universally cited as the core architectural flaw". This new evidence suggests presence logic might be coupled to the `Chat.jsx` component lifecycle, not even the `MainLayout`, which is a more severe flaw than previously understood.

*   **Disproven Assumptions**:
    *   This disproves any implicit assumption that presence was a global service. We previously assumed presence issues were about "flapping" or disconnects; this evidence shows a fundamental architectural mistake where presence updates are incorrectly scoped to a chat room instead of being broadcast to all subscribed friends.

---

## 3. Ghost Calls Occur (Caller Sees Outgoing, Receiver Gets Nothing)

*   **Observation**: A user can initiate a call that appears to be ringing on their end, but the intended recipient receives no notification or incoming call.
*   **Severity**: P0 (Critical)
*   **Likely Subsystem**: WebRTC Signaling & WebSocket Service

### Reassessment

*   **Supported Audit Findings**:
    *   This is a real-world manifestation of the scenario described in **Test #7: Silent TCP Drop / "Ghost Call" Test (C4-007)** from `TOP_15_MANUAL_TESTS.md`. While that test describes a ghost call caused by a network drop *after* initiation, this new evidence confirms the system is susceptible to ghost calls even at initiation, likely due to a failure in signaling message delivery.
    *   This supports the "Proven Findings" in `GEMINI_KNOWLEDGE_GAPS.md` regarding the "complete absence of state reconciliation upon socket reconnection." A failure to deliver the initial `call:initiate` event is a form of state desynchronization that the system never corrects.

*   **Disproven Assumptions**:
    *   This disproves the assumption that call failures would be noisy (e.g., immediate error). The system fails silently, providing a poor user experience where the caller is unaware the call never went through.

---

## 4. Incoming Call Badges/Alerts Are Missing

*   **Observation**: When a call is successfully received, the UI does not display the expected incoming call notification banner.
*   **Severity**: P0 (Critical)
*   **Likely Subsystem**: Frontend UI (React Components)

### Reassessment

*   **Supported Audit Findings**:
    *   This is the exact bug described in **Test #5: Anonymous Incoming Call Test** from `TOP_15_MANUAL_TESTS.md`. While that test focused on the *content* of the notification ("User is calling you"), this new evidence suggests the problem is more severe: the notification component may not be rendering at all.
    *   This strongly supports the "Likely Findings" in `GEMINI_KNOWLEDGE_GAPS.md` that the caller identity bug is caused by a mismatched payload field. If the component expects `caller.name` to render, and the payload is missing that field, it could easily lead to a conditional render failing and the entire banner being absent.

*   **Disproven Assumptions**:
    *   The assumption from `TOP_15_MANUAL_TESTS.md` was that a notification *would* appear, but with the wrong name. This runtime observation proves the failure can be more catastrophic, with no notification appearing whatsoever.

---

## 5. Chat Opens From Oldest Messages Instead of Recent History

*   **Observation**: When opening a chat conversation, the view is scrolled to the very beginning of the message history, not to the most recent unread messages.
*   **Severity**: P1 (High)
*   **Likely Subsystem**: Frontend UI (Chat Component State/Rendering)

### Reassessment

*   **Supported Audit Findings**:
    *   This is a new finding not explicitly described in any prior audit. However, it is symptomatic of the general lack of robust state management.
    *   It relates to **Test #2: Offline Message Delivery Stress Test** from `TOP_15_MANUAL_TESTS.md`, which focuses on message delivery and ordering upon reconnection. A failure to scroll to the correct position is a related UI state failure, even if the messages themselves are delivered correctly.

*   **Disproven Assumptions**:
    *   This disproves the implicit assumption that the chat UI had basic scroll management functionality. All previous tests focused on message *data integrity* (ordering, loss) and unread *counts*, assuming the view itself would behave correctly. This runtime evidence proves the UI state management for the scroll position is either missing or fundamentally broken.

---

## 6. Global Presence Broadcasts vs. Chat-Scoped Visibility

*   **Observation**: The backend `presenceHandlers.js` is confirmed to use `io.emit()` for global presence broadcasts. This directly contradicts the runtime behavior where presence is only reliable when both users are in the same chat.
*   **Severity**: P0 (Critical)
*   **Likely Subsystem**: Frontend State Management & Event Handling (`socketService.js`)

### Reassessment

*   **Supported Audit Findings**:
    *   This provides strong evidence for **C4-008: Custom Event System Fragility**. The `socketService.js` uses `window.dispatchEvent` for `user:online` and `user:offline`. If the component responsible for updating the global presence state (e.g., in a Redux slice or a high-level context) is not mounted or its listener is not active when the event fires, the update is permanently lost.
    *   This validates the core architectural flaw identified in `GEMINI_KNOWLEDGE_GAPS.md` and `ROOT_CAUSE_CLUSTER_ANALYSIS.md`: the coupling of socket event handling to the React component lifecycle. The global presence event arrives, but if no component is listening at that exact moment, the state update never happens.

*   **Disproven Assumptions**:
    *   This **disproves the conclusion from `PRESENCE_PIPELINE_INVESTIGATION.md`** that the backend broadcast logic was chat-scoped. The investigation correctly identified the symptom but incorrectly attributed the cause to the backend. The evidence now proves the backend is behaving correctly (global broadcast), and the failure lies entirely within the client's state management architecture.
    *   It disproves the assumption that a `user:online` event received by `socketService.js` would reliably translate into a global state update. The `window.dispatchEvent` pattern is a fire-and-forget mechanism that is proving to be unreliable.