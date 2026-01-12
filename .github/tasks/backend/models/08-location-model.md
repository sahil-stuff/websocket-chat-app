# Location Model Migration Tasks

**Category:** Backend > Models > Location
**Total Tasks:** 60
**Priority:** MEDIUM
**Assigned Agent:** Agent Team 12
**Estimated Time:** 4 hours

---

## File Creation Tasks (8 tasks)

- [ ] Create `/src/models/Location.js` file
- [ ] Set up Mongoose schema imports
- [ ] Define base Location schema structure
- [ ] Add schema validation rules
- [ ] Configure schema options (timestamps, toJSON)
- [ ] Export Location model
- [ ] Add JSDoc documentation header
- [ ] Create model test setup file

## Schema Field Definitions (30 tasks)

### Core Location Fields (10 tasks)
- [ ] Define `userId` field (ObjectId, required, ref: 'User')
- [ ] Add userId index for query optimization
- [ ] Define `coordinates` field (GeoJSON Point, required)
- [ ] Add 2dsphere index on coordinates for geo queries
- [ ] Define `accuracy` field (Number, meters)
- [ ] Define `altitude` field (Number, optional)
- [ ] Define `speed` field (Number, optional)
- [ ] Define `heading` field (Number, optional, 0-360 degrees)
- [ ] Define `timestamp` field (Date, required)
- [ ] Add timestamp index for temporal queries

### Address Fields (8 tasks)
- [ ] Define `address` object field
- [ ] Add address.street field (String)
- [ ] Add address.city field (String)
- [ ] Add address.state field (String)
- [ ] Add address.country field (String)
- [ ] Add address.postalCode field (String)
- [ ] Add address.formattedAddress field (String)
- [ ] Define `placeName` field (String, optional)

### Sharing & Privacy Fields (7 tasks)
- [ ] Define `isLive` flag (Boolean, default false)
- [ ] Define `sharedWith` array (User IDs or 'all')
- [ ] Define `expiresAt` field (Date, optional)
- [ ] Define `isActive` flag (Boolean, default true)
- [ ] Define `visibility` field (enum: public, friends, private)
- [ ] Define `shareType` field (enum: live, static, temporary)
- [ ] Define `allowTracking` flag (Boolean, default false)

### Metadata Fields (5 tasks)
- [ ] Define `deviceInfo` object field
- [ ] Add deviceInfo.platform field (String)
- [ ] Add deviceInfo.userAgent field (String)
- [ ] Define `battery` field (Number, percentage, optional)
- [ ] Define `connectionType` field (String: wifi, cellular, etc.)

## Location History Subdocument (5 tasks)

- [ ] Create LocationHistory subdocument schema
- [ ] Define history `coordinates` field
- [ ] Define history `timestamp` field
- [ ] Define history `speed` field
- [ ] Add TTL index for auto-cleanup (30 days)

## Methods & Virtuals (10 tasks)

### Instance Methods (6 tasks)
- [ ] Create `updateLocation(coords)` method
- [ ] Create `shareWithUser(userId)` method
- [ ] Create `stopSharing()` method
- [ ] Create `isSharedWith(userId)` method
- [ ] Create `getDistance(otherLocation)` method
- [ ] Create `isNearby(coords, radiusMeters)` method

### Static Methods (4 tasks)
- [ ] Create `findNearby(coords, radius)` static method
- [ ] Create `getUserLocation(userId)` static method
- [ ] Create `getLiveLocations(userId)` static method
- [ ] Create `cleanupExpired()` static method

## Middleware & Hooks (5 tasks)

- [ ] Add pre-save coordinate validation
- [ ] Add post-save live location notification
- [ ] Add pre-delete cleanup hook
- [ ] Add TTL cleanup for expired locations
- [ ] Add error handling middleware

## Indexes & Performance (2 tasks)

- [ ] Add compound index on (userId, timestamp)
- [ ] Add compound index on (isLive, expiresAt)

---

**Last Updated:** January 8, 2026
**Status:** Not Started
**Depends On:** User Model
