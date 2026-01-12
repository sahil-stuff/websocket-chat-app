# User Model Migration Tasks

**Category:** Backend > Models > User
**Total Tasks:** 150
**Priority:** CRITICAL
**Assigned Agent:** Agent Team 1
**Estimated Time:** 8 hours

---

## File Creation Tasks (15 tasks)

- [ ] Create `/src/models/User.js` file
- [ ] Set up Mongoose schema imports
- [ ] Define base User schema structure
- [ ] Add schema validation rules
- [ ] Configure schema options (timestamps, toJSON)
- [ ] Export User model
- [ ] Create model index file `/src/models/index.js`
- [ ] Add JSDoc documentation header
- [ ] Set up model file structure comments
- [ ] Add error handling setup
- [ ] Create model constants file
- [ ] Set up model utilities
- [ ] Add TypeScript type definitions (if using TS)
- [ ] Create model test setup file
- [ ] Add model version tracking

## Schema Field Definitions (60 tasks)

### Basic Fields (15 tasks)
- [ ] Define `handle` field (String, unique, required)
- [ ] Add handle validation (lowercase, alphanumeric)
- [ ] Add handle length constraints (3-30 chars)
- [ ] Define `email` field (String, unique, required)
- [ ] Add email validation (valid email format)
- [ ] Add email lowercase transformation
- [ ] Define `password` field (String, required)
- [ ] Add password hashing pre-save hook
- [ ] Add password minimum length validation
- [ ] Define `name` field (String, required)
- [ ] Add name length validation (2-100 chars)
- [ ] Define `bio` field (String, optional)
- [ ] Add bio length constraint (max 500 chars)
- [ ] Define `avatar` field (String, optional)
- [ ] Add avatar URL validation

### Profile Fields (10 tasks)
- [ ] Define `coverImage` field (String, optional)
- [ ] Define `location` field (Object, optional)
- [ ] Add location nested schema (city, country, coordinates)
- [ ] Define `website` field (String, optional)
- [ ] Add website URL validation
- [ ] Define `dateOfBirth` field (Date, optional)
- [ ] Add age validation (13+ years)
- [ ] Define `gender` field (String, enum)
- [ ] Define `interests` array field
- [ ] Add interests validation (max 20 items)

### Account Status Fields (10 tasks)
- [ ] Define `isVerified` field (Boolean, default false)
- [ ] Define `isOnline` field (Boolean, default false)
- [ ] Define `lastSeen` field (Date)
- [ ] Define `accountStatus` field (enum: active, suspended, deleted)
- [ ] Define `privacySettings` object field
- [ ] Add privacy defaults (public, friends, private)
- [ ] Define `notificationSettings` object field
- [ ] Add notification preferences defaults
- [ ] Define `theme` field (String, enum: light, dark, auto)
- [ ] Define `language` field (String, default 'en')

### Security Fields (10 tasks)
- [ ] Define `securityQuestions` array field
- [ ] Add security question schema (question, answer hash)
- [ ] Define `twoFactorAuth` object field
- [ ] Add 2FA enabled flag
- [ ] Add 2FA secret field
- [ ] Define `loginAttempts` field (Number, default 0)
- [ ] Define `lockUntil` field (Date, optional)
- [ ] Define `passwordResetToken` field (String, optional)
- [ ] Define `passwordResetExpires` field (Date, optional)
- [ ] Define `emailVerificationToken` field (String, optional)

### Social Fields (10 tasks)
- [ ] Define `followers` array (User IDs)
- [ ] Define `following` array (User IDs)
- [ ] Define `followersCount` field (Number, default 0)
- [ ] Define `followingCount` field (Number, default 0)
- [ ] Define `friends` array (User IDs)
- [ ] Define `friendRequests` array (User IDs + timestamp)
- [ ] Define `blockedUsers` array (User IDs)
- [ ] Define `mutedUsers` array (User IDs)
- [ ] Define `posts` array (Post IDs)
- [ ] Define `postsCount` field (Number, default 0)

### Activity Fields (5 tasks)
- [ ] Define `stories` array (Story IDs)
- [ ] Define `activeStoriesCount` field (Number, default 0)
- [ ] Define `totalStoriesCreated` field (Number, default 0)
- [ ] Define `groups` array (Group IDs with role)
- [ ] Define `communities` array (Community IDs)

## Schema Methods (25 tasks)

### Instance Methods (15 tasks)
- [ ] Create `comparePassword(candidatePassword)` method
- [ ] Add bcrypt comparison logic
- [ ] Create `generateAuthToken()` method
- [ ] Add JWT token generation
- [ ] Create `updateLastSeen()` method
- [ ] Create `setOnlineStatus(status)` method
- [ ] Create `addFollower(userId)` method
- [ ] Create `removeFollower(userId)` method
- [ ] Create `follow(userId)` method
- [ ] Create `unfollow(userId)` method
- [ ] Create `blockUser(userId)` method
- [ ] Create `unblockUser(userId)` method
- [ ] Create `isBlocked(userId)` method
- [ ] Create `isFriend(userId)` method
- [ ] Create `canSeeProfile(viewerId)` method (privacy check)

### Static Methods (10 tasks)
- [ ] Create `findByHandle(handle)` static method
- [ ] Create `findByEmail(email)` static method
- [ ] Create `searchUsers(query)` static method
- [ ] Create `getSuggestedUsers(userId)` static method
- [ ] Create `getOnlineUsers()` static method
- [ ] Create `getMutualFriends(userId1, userId2)` static method
- [ ] Create `getUserStats(userId)` static method
- [ ] Create `incrementLoginAttempts(email)` static method
- [ ] Create `resetLoginAttempts(email)` static method
- [ ] Create `isAccountLocked(email)` static method

## Schema Hooks/Middleware (20 tasks)

### Pre-Save Hooks (8 tasks)
- [ ] Add pre-save hook for password hashing
- [ ] Check if password is modified before hashing
- [ ] Use bcrypt with salt rounds 10
- [ ] Add pre-save hook for handle lowercase
- [ ] Add pre-save hook for email lowercase
- [ ] Add pre-save hook for updating timestamps
- [ ] Add pre-save hook for followers count sync
- [ ] Add pre-save hook for data sanitization

### Pre-Remove Hooks (4 tasks)
- [ ] Add pre-remove hook for cascade deletions
- [ ] Remove user's posts on deletion
- [ ] Remove user's stories on deletion
- [ ] Update followers/following lists on deletion

### Post-Save Hooks (4 tasks)
- [ ] Add post-save hook for new user events
- [ ] Emit user created event for analytics
- [ ] Add post-save hook for profile updates
- [ ] Cache invalidation on profile update

### Virtual Properties (4 tasks)
- [ ] Create `fullProfileUrl` virtual property
- [ ] Create `age` virtual from dateOfBirth
- [ ] Create `isActive` virtual (online in last 15 min)
- [ ] Create `profileCompleteness` virtual (% complete)

## Indexes & Performance (15 tasks)

- [ ] Add index on `handle` (unique, sparse)
- [ ] Add index on `email` (unique, sparse)
- [ ] Add compound index on `handle` and `email`
- [ ] Add index on `followers` for quick lookups
- [ ] Add index on `following` for quick lookups
- [ ] Add index on `lastSeen` for active users query
- [ ] Add index on `isOnline` for online users
- [ ] Add index on `accountStatus` for filtering
- [ ] Add text index on `name` and `bio` for search
- [ ] Add index on `createdAt` for sorting
- [ ] Add index on `isVerified` for verified users
- [ ] Optimize index strategy (analyze query patterns)
- [ ] Add compound index for common queries
- [ ] Test index performance with explain()
- [ ] Document index rationale in comments

## Validation & Error Handling (15 tasks)

- [ ] Add custom validator for handle format (no special chars)
- [ ] Add custom validator for unique handle
- [ ] Add custom validator for unique email
- [ ] Add custom validator for password strength
- [ ] Add custom validator for avatar URL format
- [ ] Add custom validator for age requirement (13+)
- [ ] Create custom error messages for each field
- [ ] Add validation error handler
- [ ] Create user-friendly error responses
- [ ] Add duplicate key error handling
- [ ] Add validation error formatting
- [ ] Test all validation scenarios
- [ ] Document validation rules
- [ ] Add validation bypass for admin operations
- [ ] Create validation utility functions

---

## Testing Checklist (Separate file: `/testing/unit/user-model.md`)

**Last Updated:** January 8, 2026
**Status:** Not Started
**Next Task:** Create User.js file structure
