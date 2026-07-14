# Offline Message Queuing and Reconnection Delivery Test - Results Worksheet

**Tester Name:** ___________________________  
**Date:** ___________________________  
**Related Stories:** C4-001, C1-003  

---

## 🎯 Test Objective
Validate that the application seamlessly queues messages sent while the user is offline, and reliably dispatches them exactly once immediately upon successful network reconnection and WebSocket re-establishment.

---

## 📋 Preconditions Checklist
- [ ] Backend running locally (`node index.js`)
- [ ] Frontend running locally (`npm run dev`)
- [ ] Two distinct users logged in on separate browser instances/profiles
- [ ] Both users successfully navigated to the same active chat room
- [ ] Initial baseline message sent and received successfully
- [ ] DevTools (F12) open for User 1 with the Network tab selected

---

## 🛠️ Test Steps & Observations

| Step | Action | Expected Behavior | Actual Observation |
|---|---|---|---|
| 1 | In User 1's DevTools Network tab, change throttling to "Offline". | Network goes offline. WebSocket connection disconnects. | ________________________________________ |
| 2 | Type "Test offline message" in User 1's chat and click Send. | Message is captured by frontend queue. Pending/offline UI indicator shows. | ________________________________________ |
| 3 | Check User 2's chat window. | User 2 does NOT receive the message. | ________________________________________ |
| 4 | In User 1's DevTools Network tab, change back to "No throttling". | Network is restored. | ________________________________________ |
| 5 | Observe User 1's UI and Console logs. | WebSocket reconnects automatically and rejoins room. | ________________________________________ |
| 6 | Observe User 2's chat window. | User 2 receives the exact message automatically. | ________________________________________ |

---

## 📊 Detailed Metrics Capture

Please record the exact numbers and durations observed during the test:

- **Messages Queued While Offline:** [ _____ ]
- **Messages Delivered After Reconnect:** [ _____ ]
- **Duplicate Message Count:** [ _____ ] *(Should be 0)*
- **Missing Message Count:** [ _____ ] *(Should be 0)*
- **Reconnect Duration:** [ _____ seconds ] *(Time from online toggle to socket open)*
- **Room Rejoin Success:** [ Y / N ]

---

## 📸 Artifact Capture Sections

### Console Log Capture
*Paste relevant frontend and backend console logs here (especially queue intercepts, connection drops, reconnects, and room rejoins).*
```text
[Paste logs here]
```

### Socket Event Capture
*Paste relevant WebSocket frames (from Network -> WS -> Messages) here.*
```text
[Paste frames here]
```

### Network Tab Capture
*Paste screenshots or describe the network waterfall during the offline/online transition.*

[Insert screenshot/description here]

---

## ✅ Final Classification

**PASS Criteria Met?**
- [ ] Message queued without critical errors while offline.
- [ ] Message delivered successfully exactly ONCE upon reconnection.
- [ ] User 2 sees the message in the correct chronological order.

**FAIL Criteria Observed?**
- [ ] Application crashed / unhandled promise rejections / socket errors.
- [ ] Message lost completely (never arrived at User 2).
- [ ] Message arrived duplicated at User 2.
- [ ] UI locked up or required hard refresh.

### Result:
- [ ] **PASS**
- [ ] **FAIL**
- [ ] **BLOCKED**

**Tester Notes/Comments:**
> 
> 
> 