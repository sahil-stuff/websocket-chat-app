# MILESTONE VALIDATION REPORT

## 1. Friends System Validation

**ID:** FR-01  
**Title:** friendController bypasses friendService  
**Current Status:** READY  
**New Status:** READY  
**Root Cause:** `friendController` bypasses `friendService` and incorrectly attempts to save string handles to the `sender` and `receiver` fields (which require `ObjectId`). This causes Mongoose Validation Errors for every friend request.  
**Dependencies:** None  
**Recommended Action:** Proceed with replacing all friendController logic with calls to `friendService`.  
**Confidence:** HIGH

**ID:** FR-02, FR-03b, FR-04  
**Title:** Missing routes/methods for remove and suggestions  
**Current Status:** READY  
**New Status:** READY  
**Root Cause:** Code inspection confirms these routes and methods are missing.  
**Dependencies:** FR-01  
**Recommended Action:** Implement methods calling `friendService`.  
**Confidence:** HIGH

---

## 2. Privacy & Settings Validation

**ID:** PS-01  
**Title:** Privacy settings wrong API endpoints  
**Current Status:** READY  
**New Status:** NEEDS REVISION  
**Root Cause:** The frontend `PrivacySettings.jsx` calls `GET /api/location/privacy-settings` and `PUT /api/location/privacy-settings`. The backend `location.js` exposes `GET /api/location/settings` and `PUT /api/location/privacy`. The baseline incorrectly listed `GET /api/location/privacy`.  
**Dependencies:** None  
**Recommended Action:** Update frontend to match backend, or update backend to match frontend. The milestone description needs to be updated.  
**Confidence:** HIGH

**ID:** S-01  
**Title:** Blocked users can view public profiles  
**Current Status:** READY  
**New Status:** READY  
**Root Cause:** `User.js` `canSeeProfile` does not check the blocklist before returning true for public visibility.  
**Dependencies:** None  
**Recommended Action:** Implement the fix as described.  
**Confidence:** HIGH

**ID:** DI-02  
**Title:** Comment unlike ObjectId comparison  
**Current Status:** READY  
**New Status:** READY  
**Root Cause:** `comment.likes.indexOf(userId)` fails because `comment.likes` contains `ObjectId`s and `userId` is a string (or vice versa).  
**Dependencies:** None  
**Recommended Action:** Implement `findIndex` fix.  
**Confidence:** HIGH

---

## 3. WebRTC & Call Handlers (V-* and VC-*)

**ID:** V-01, V-02, V-03, V-04, VC-01, VC-02, VC-03, VC-04, VC-05, VC-06, V-06, V-07  
**Current Status:** READY  
**New Status:** READY WITH CONDITIONS  
**Root Cause:** Assumed valid based on previous static code analysis.  
**Hidden Assumptions:** WebRTC implementations heavily depend on browser quirks and network conditions (e.g., ICE candidates failing over TURN). Static analysis is insufficient to guarantee stability.  
**Dependencies:** Serial order strictly required as defined.  
**Recommended Action:** Implement sequentially, but human testing is strictly required after each milestone.  
**Confidence:** MEDIUM

---

## 4. Socket & Messaging (F-*, C1-*, RT-*)

**ID:** F-02, F-03, C1-A, C1-B, C1-C, C1-D, C1-F, RT-01, RT-02, RT-03  
**Current Status:** READY  
**New Status:** READY WITH CONDITIONS  
**Root Cause:** Missing state reconciliation, event accumulation, and missing timeout clears.  
**Hidden Assumptions:** Modifying socket reconnection logic often introduces race conditions in React state (especially Redux dispatches).  
**Dependencies:** F-02 is the gateway for C1-B and C1-D.  
**Recommended Action:** Implement, but require 2-browser runtime tests for all messaging updates.  
**Confidence:** MEDIUM

---

## 5. Other Components (M-*, DI-03, L-*)

**ID:** M-01, M-02, M-03, DI-03, L-02, L-03, PS-02  
**Current Status:** READY  
**New Status:** READY WITH CONDITIONS  
**Root Cause:** Various static bugs correctly identified in initial audit.  
**Dependencies:** Independent.  
**Recommended Action:** Proceed with implementations.  
**Confidence:** HIGH
