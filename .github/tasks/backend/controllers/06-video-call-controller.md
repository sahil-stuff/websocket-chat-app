# Video Call Controller Migration Tasks

**Category:** Backend > Controllers > VideoCall
**Total Tasks:** 100
**Priority:** HIGH
**Assigned Agent:** Agent Team 12
**Estimated Time:** 6 hours

---

## File Creation Tasks (10 tasks)

- [ ] Create `/src/controllers/videoCallController.js` file
- [ ] Set up required imports (CallLog, User, Group models)
- [ ] Define controller class or exported functions structure
- [ ] Add error handling utilities
- [ ] Add response formatting helpers
- [ ] Add JSDoc documentation header
- [ ] Set up async error wrapper
- [ ] Create controller test setup file
- [ ] Add validation middleware references
- [ ] Add authentication middleware references

## Call Initiation (20 tasks)

### Initiate Direct Call (8 tasks)
- [ ] Implement `initiateDirectCall` controller
- [ ] Validate target user exists and is online
- [ ] Check if user is blocked
- [ ] Create call log entry
- [ ] Generate unique call ID
- [ ] Send call initiation signal via WebSocket
- [ ] Create notification for callee
- [ ] Return call data with offer SDP

### Initiate Group Call (8 tasks)
- [ ] Implement `initiateGroupCall` controller
- [ ] Validate group exists and user is member
- [ ] Get online group members
- [ ] Create group call log entry
- [ ] Generate call room ID
- [ ] Notify all online participants
- [ ] Set up call routing
- [ ] Return call session data

### Generate Call Token (4 tasks)
- [ ] Implement `generateCallToken` controller
- [ ] Create JWT token for call session
- [ ] Include call ID and participant info
- [ ] Set token expiration (2 hours)
- [ ] Return token

## Call Signaling (25 tasks)

### Handle Call Answer (6 tasks)
- [ ] Implement `answerCall` controller
- [ ] Validate call exists and is active
- [ ] Update call status to 'answered'
- [ ] Record answer timestamp
- [ ] Forward answer SDP to caller
- [ ] Return success response

### Handle Call Decline (5 tasks)
- [ ] Implement `declineCall` controller
- [ ] Update call status to 'declined'
- [ ] Notify caller of decline
- [ ] End call session
- [ ] Return success response

### Exchange ICE Candidates (6 tasks)
- [ ] Implement `exchangeICECandidate` controller
- [ ] Validate call session
- [ ] Forward ICE candidate to peer
- [ ] Handle candidate buffering
- [ ] Support trickle ICE
- [ ] Return success response

### Exchange SDP Offers/Answers (8 tasks)
- [ ] Implement `exchangeSDPOffer` controller
- [ ] Validate SDP format
- [ ] Forward to target peer(s)
- [ ] Handle SDP renegotiation
- [ ] Implement `exchangeSDPAnswer` controller
- [ ] Validate answer SDP
- [ ] Forward to caller
- [ ] Return success response

## Call Management (20 tasks)

### End Call (6 tasks)
- [ ] Implement `endCall` controller
- [ ] Update call status to 'ended'
- [ ] Record end timestamp
- [ ] Calculate call duration
- [ ] Notify all participants
- [ ] Return call summary

### Get Active Call (5 tasks)
- [ ] Implement `getActiveCall` controller
- [ ] Fetch user's active call session
- [ ] Check call is still valid
- [ ] Return call details
- [ ] Handle no active call

### Join Ongoing Call (5 tasks)
- [ ] Implement `joinOngoingCall` controller
- [ ] Validate call exists and is group call
- [ ] Add participant to call
- [ ] Notify existing participants
- [ ] Return call session data

### Leave Call (4 tasks)
- [ ] Implement `leaveCall` controller
- [ ] Remove participant from call
- [ ] Notify remaining participants
- [ ] End call if last participant

## Call Features (15 tasks)

### Toggle Audio (3 tasks)
- [ ] Implement `toggleAudio` controller
- [ ] Update participant audio status
- [ ] Notify peers

### Toggle Video (3 tasks)
- [ ] Implement `toggleVideo` controller
- [ ] Update participant video status
- [ ] Notify peers

### Start Screen Share (5 tasks)
- [ ] Implement `startScreenShare` controller
- [ ] Validate only one screen share active
- [ ] Update call metadata
- [ ] Notify participants
- [ ] Return success response

### Stop Screen Share (4 tasks)
- [ ] Implement `stopScreenShare` controller
- [ ] Update call metadata
- [ ] Notify participants
- [ ] Return success response

## Call History & Logs (10 tasks)

### Get Call History (5 tasks)
- [ ] Implement `getCallHistory` controller
- [ ] Fetch user's call logs
- [ ] Add filters (missed, all, specific user)
- [ ] Add pagination
- [ ] Return call history

### Get Missed Calls (5 tasks)
- [ ] Implement `getMissedCalls` controller
- [ ] Fetch calls with status 'missed'
- [ ] Mark as seen when fetched
- [ ] Return missed calls list
- [ ] Include caller details

---

**Last Updated:** January 8, 2026
**Status:** Not Started
**Depends On:** CallLog Model, User Model, Socket Service, WebRTC Setup
