# Call Log Model Migration Tasks

**Category:** Backend > Models > CallLog
**Total Tasks:** 50
**Priority:** MEDIUM
**Assigned Agent:** Agent Team 12
**Estimated Time:** 3.5 hours

---

## File Creation Tasks (8 tasks)

- [ ] Create `/src/models/CallLog.js` file
- [ ] Set up Mongoose schema imports
- [ ] Define base CallLog schema structure
- [ ] Add schema validation rules
- [ ] Configure schema options (timestamps, toJSON)
- [ ] Export CallLog model
- [ ] Add JSDoc documentation header
- [ ] Create model test setup file

## Schema Field Definitions (25 tasks)

### Core Call Fields (10 tasks)
- [ ] Define `callerId` field (ObjectId, required, ref: 'User')
- [ ] Add callerId index for query optimization
- [ ] Define `calleeId` field (ObjectId, required, ref: 'User')
- [ ] Add calleeId index
- [ ] Define `callType` field (enum: voice, video)
- [ ] Define `callStatus` field (enum: missed, answered, declined, failed, busy)
- [ ] Define `initiatedAt` timestamp (Date, required)
- [ ] Define `startedAt` timestamp (Date, optional)
- [ ] Define `endedAt` timestamp (Date, optional)
- [ ] Define `duration` field (Number, seconds)

### Call Quality Fields (8 tasks)
- [ ] Define `quality` object field
- [ ] Add quality.rating field (Number, 1-5)
- [ ] Add quality.avgBitrate field (Number, kbps)
- [ ] Add quality.packetLoss field (Number, percentage)
- [ ] Add quality.latency field (Number, ms)
- [ ] Add quality.jitter field (Number, ms)
- [ ] Define `connectionType` field (String: wifi, cellular, ethernet)
- [ ] Define `networkQuality` field (enum: excellent, good, fair, poor)

### Participant & Group Fields (7 tasks)
- [ ] Define `participants` array (User IDs for group calls)
- [ ] Define `isGroupCall` flag (Boolean, default false)
- [ ] Define `groupId` field (ObjectId, optional, ref: 'Group')
- [ ] Define `participantJoinTimes` map (userId -> timestamp)
- [ ] Define `participantLeaveTimes` map (userId -> timestamp)
- [ ] Define `recordingEnabled` flag (Boolean, default false)
- [ ] Define `recordingUrl` field (String, optional)

## Methods & Virtuals (10 tasks)

### Instance Methods (6 tasks)
- [ ] Create `answer()` method
- [ ] Create `decline()` method
- [ ] Create `end()` method
- [ ] Create `calculateDuration()` method
- [ ] Create `addParticipant(userId)` method
- [ ] Create `removeParticipant(userId)` method

### Static Methods (4 tasks)
- [ ] Create `getUserCallHistory(userId)` static method
- [ ] Create `getMissedCalls(userId)` static method
- [ ] Create `getCallStats(userId)` static method
- [ ] Create `cleanupOldLogs(daysOld)` static method

## Middleware & Hooks (5 tasks)

- [ ] Add pre-save duration calculation
- [ ] Add post-save missed call notification
- [ ] Add post-end call quality analysis
- [ ] Add TTL cleanup for old logs (90 days)
- [ ] Add error handling middleware

## Indexes & Performance (2 tasks)

- [ ] Add compound index on (callerId, initiatedAt)
- [ ] Add compound index on (calleeId, callStatus)

---

**Last Updated:** January 8, 2026
**Status:** Not Started
**Depends On:** User Model, Group Model
