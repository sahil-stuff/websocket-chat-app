# Implementation Plan: Dual-Profile Dating System

## Overview

This implementation plan converts the dual-profile dating architecture into discrete coding tasks. The plan follows a bottom-up approach: data models → service layer → API layer → frontend integration → migration. Each task builds incrementally, with testing integrated throughout to catch errors early.

## Tasks

- [ ] 1. Create DatingProfile and DatingLocation models
  - [ ] 1.1 Create DatingProfile model with complete schema
    - Define schema with all fields: mainProfile, displayName, bio, photos, age, gender, interests, activities, profession, preferences, privacy, blockedProfiles, verification, activity tracking, daily limits, status
    - Add indexes: mainProfile (unique), isActive + lastActiveAt, preferences.searchRadius
    - Add virtual for mainProfileData population
    - Add pre-save hook to validate exactly one primary photo
    - _Requirements: 1.2, 1.5, 1.6, 2.7, 17.1-17.7_
  
  - [ ] 1.2 Write property test for DatingProfile validation
    - **Property 1: Profile creation requires all mandatory fields**
    - **Property 7: Photo limit enforcement**
    - **Property 8: Primary photo requirement**
    - **Property 62: Display name length validation**
    - **Property 63: Bio length validation**
    - **Property 64: Age minimum validation**
    - **Property 65: Enum validation**
    - **Validates: Requirements 1.2, 2.7, 17.1-17.7**
  
  - [ ] 1.3 Create DatingLocation model with geospatial support
    - Define schema with fields: datingProfile, coordinates (GeoJSON Point), latitude, longitude, accuracy, isApproximate, blurRadius, lastSeenAt
    - Add 2dsphere index on coordinates for geospatial queries
    - Add indexes: datingProfile (unique), lastSeenAt
    - Add method: updateLocation(lat, lng, accuracy)
    - Add method: applyBlur(radius) for privacy
    - Add method: calculateDistance(otherLocation)
    - _Requirements: 3.1, 3.2, 3.3, 3.5_
  
  - [ ] 1.4 Write property test for DatingLocation validation
    - **Property 9: Coordinate validation**
    - **Property 10: Location update timestamp**
    - **Property 11: Approximate location blur**
    - **Validates: Requirements 3.1, 3.2, 3.3, 3.4**

- [ ] 2. Update Match and DiscoveryAction models
  - [ ] 2.1 Modify Match model to reference DatingProfile
    - Change users field to datingProfiles (ref: DatingProfile)
    - Update unmatchedBy field ref to DatingProfile
    - Update firstMessageBy field ref to DatingProfile
    - Keep all existing fields (compatibilityScore, matchedAt, distance, shared data, status)
    - Update indexes to use datingProfiles
    - Verify pre-save hook validates exactly 2 profiles
    - _Requirements: 8.2, 8.3, 8.4, 8.5, 19.1_
  
  - [ ] 2.2 Write property test for Match structure
    - **Property 38: Match structure constraint**
    - **Property 39: Match metadata completeness**
    - **Property 42: Match referential integrity**
    - **Property 43: Match uniqueness**
    - **Validates: Requirements 8.2-8.5, 19.1-19.3**
  
  - [ ] 2.3 Modify DiscoveryAction model to reference DatingProfile
    - Change actor field to actorProfile (ref: DatingProfile)
    - Change target field to targetProfile (ref: DatingProfile)
    - Keep all existing fields (action, locations, distance, compatibilityScore)
    - Update unique compound index to actorProfile + targetProfile
    - Update other indexes to use new field names
    - _Requirements: 6.1, 6.2, 6.5, 18.3_
  
  - [ ] 2.4 Write property test for DiscoveryAction uniqueness
    - **Property 31: Unique action constraint**
    - **Property 30: Action records distance and score**
    - **Validates: Requirements 6.3-6.6, 18.3, 18.4**



- [ ] 3. Implement DatingProfileService
  - [ ] 3.1 Create DatingProfileService with profile lifecycle methods
    - Implement createDatingProfile(mainProfileId, profileData)
    - Implement getDatingProfile(mainProfileId)
    - Implement getDatingProfileById(datingProfileId)
    - Implement updateDatingProfile(datingProfileId, updates)
    - Implement deleteDatingProfile(datingProfileId) with cascade to DatingLocation
    - Implement pauseDatingProfile(datingProfileId)
    - Implement resumeDatingProfile(datingProfileId)
    - Validate all inputs and throw appropriate errors
    - _Requirements: 1.1, 1.2, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_
  
  - [ ] 3.2 Write property tests for profile lifecycle
    - **Property 2: Profile-Location coupling**
    - **Property 3: One-to-one Main-Dating relationship**
    - **Property 4: Profile pause hides from discovery**
    - **Property 5: Profile deletion isolation**
    - **Property 12: Location deletion cascade**
    - **Validates: Requirements 1.4, 1.6, 2.3, 2.6, 3.6**
  
  - [ ] 3.3 Implement profile verification and blocking methods
    - Implement verifyDatingProfile(datingProfileId)
    - Implement blockProfile(blockerProfileId, blockedProfileId)
    - Implement unblockProfile(blockerProfileId, blockedProfileId)
    - Implement getBlockedProfiles(datingProfileId)
    - _Requirements: 11.1, 11.2, 10.1, 10.4, 10.5_
  
  - [ ] 3.4 Write property tests for blocking
    - **Property 50: Block action updates array**
    - **Property 51: Unblock action removes from array**
    - **Property 72: Verification sets fields**
    - **Validates: Requirements 10.1, 10.4, 11.2**

- [ ] 4. Implement DatingLocationService
  - [ ] 4.1 Create DatingLocationService with location management
    - Implement updateDatingLocation(datingProfileId, lat, lng, accuracy)
    - Implement getDatingLocation(datingProfileId)
    - Implement calculateApproximateLocation(location, blurRadius)
    - Validate coordinates and throw errors for invalid values
    - Update lastSeenAt on every location update
    - _Requirements: 3.1, 3.2, 3.3_
  
  - [ ] 4.2 Implement proximity query methods
    - Implement getNearbyDatingProfiles(datingProfileId, radius, filters)
    - Use MongoDB 2dsphere geospatial query
    - Return array of nearby profile IDs with distances
    - Apply radius filtering
    - _Requirements: 4.4_
  
  - [ ] 4.3 Write property tests for location operations
    - **Property 15: Geospatial radius filtering**
    - **Property 20: Approximate location privacy**
    - **Validates: Requirements 4.4, 4.9**

- [ ] 5. Implement MatchEngineService
  - [ ] 5.1 Create MatchEngineService with compatibility calculation
    - Implement calculateCompatibility(profile1Id, profile2Id)
    - Load both DatingProfiles
    - Calculate shared interests (30% weight)
    - Calculate shared activities (20% weight)
    - Calculate age compatibility (15% weight)
    - Calculate profession synergy (15% weight)
    - Calculate relationship goals alignment (20% weight)
    - Return integer score 0-100
    - Never access Main_Profile fields
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_
  
  - [ ] 5.2 Write property tests for compatibility scoring
    - **Property 21: Compatibility score bounds**
    - **Property 22: Compatibility calculation uses dating data only**
    - **Property 23: Shared interests scoring**
    - **Property 24: Shared activities scoring**
    - **Property 25: Age compatibility scoring**
    - **Property 26: Profession synergy scoring**
    - **Property 27: Relationship goals scoring**
    - **Validates: Requirements 5.1-5.7**
  
  - [ ] 5.3 Implement discovery feed generation
    - Implement generateDiscoveryFeed(datingProfileId, pagination)
    - Get DatingProfile and validate isActive
    - Get nearby profiles via DatingLocationService
    - Get excluded profile IDs (already actioned)
    - Get blocked profile IDs (both directions)
    - Apply preference filters (age, gender, verified)
    - Calculate compatibility for each candidate
    - Sort by compatibility descending
    - Paginate results (default 20 per page)
    - Apply privacy settings (hide age/distance/lastActive based on target's settings)
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9_
  
  - [ ] 5.4 Write property tests for discovery feed
    - **Property 13: Self-exclusion from feed**
    - **Property 14: Action-based exclusion**
    - **Property 16: Preference filtering**
    - **Property 17: Compatibility score presence**
    - **Property 18: Feed sorting by compatibility**
    - **Property 19: Feed pagination**
    - **Property 48: Block list enforcement**
    - **Property 49: Reverse block enforcement**
    - **Validates: Requirements 4.1-4.9, 10.2, 10.3**
  
  - [ ] 5.5 Implement match management methods
    - Implement checkForMatch(likerProfileId, likedProfileId)
    - Implement createMatch(profile1Id, profile2Id, compatibilityScore)
    - Implement getMatches(datingProfileId, pagination)
    - Implement unmatch(matchId, unmatchedByProfileId)
    - Calculate shared interests/activities when creating match
    - Get distance from DatingLocations
    - _Requirements: 6.7, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7_
  
  - [ ] 5.6 Write property tests for match operations
    - **Property 32: Mutual like creates match**
    - **Property 40: Active matches retrieval**
    - **Property 41: Unmatch updates status**
    - **Validates: Requirements 6.7, 8.1, 8.6, 8.7**



- [ ] 6. Implement SwipeInteractionService
  - [ ] 6.1 Create SwipeInteractionService with swipe actions
    - Implement likeProfile(likerProfileId, likedProfileId)
    - Implement passProfile(passerProfileId, passedProfileId)
    - Check if action already exists (throw error if duplicate)
    - Get both DatingLocations and calculate distance
    - Calculate compatibility score
    - Create DiscoveryAction record
    - For likes: check daily limit before creating action
    - For likes: increment like count after action
    - For likes: check for mutual like and call MatchEngineService.createMatch()
    - Return { action, isMatch, match }
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7_
  
  - [ ] 6.2 Implement daily limit management
    - Implement checkDailyLimit(datingProfileId)
    - Implement incrementLikeCount(datingProfileId)
    - Implement resetDailyLikes(datingProfileId)
    - Check if new day and reset if needed
    - Compare likesUsedToday vs dailyLikeLimit
    - Handle premium tier (unlimited likes)
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_
  
  - [ ] 6.3 Write property tests for swipe interactions
    - **Property 28: Like action creates DiscoveryAction**
    - **Property 29: Pass action creates DiscoveryAction**
    - **Property 33: Default daily limit**
    - **Property 34: Like increments counter**
    - **Property 35: Limit enforcement**
    - **Property 36: Daily reset**
    - **Validates: Requirements 6.1-6.7, 7.1-7.6**
  
  - [ ] 6.4 Implement swipe history methods
    - Implement getSwipeHistory(datingProfileId, pagination)
    - Implement getExcludedProfileIds(datingProfileId)
    - Query DiscoveryAction where actorProfile = datingProfileId
    - Populate targetProfile data
    - Sort by createdAt descending
    - Paginate results
    - _Requirements: 18.5_

- [ ] 7. Implement DatingPrivacyService
  - [ ] 7.1 Create DatingPrivacyService with privacy controls
    - Implement updatePrivacySettings(datingProfileId, settings)
    - Implement getPrivacySettings(datingProfileId)
    - Implement enableIncognitoMode(datingProfileId)
    - Implement disableIncognitoMode(datingProfileId)
    - Implement canProfileBeDiscovered(datingProfileId)
    - Implement hideFromDiscovery(datingProfileId)
    - Implement showInDiscovery(datingProfileId)
    - Validate privacy settings object
    - _Requirements: 12.1, 12.5, 12.7_
  
  - [ ] 7.2 Write property tests for privacy enforcement
    - **Property 53: Privacy setting enforcement - age**
    - **Property 54: Privacy setting enforcement - distance**
    - **Property 55: Privacy setting enforcement - lastActive**
    - **Property 56: Incognito mode hides from discovery**
    - **Validates: Requirements 12.2-12.5**

- [ ] 8. Implement DatingChatService and DatingModerationService
  - [ ] 8.1 Create DatingChatService for match chats
    - Implement createDatingChat(matchId)
    - Implement getDatingChats(datingProfileId)
    - Implement sendDatingMessage(chatId, senderProfileId, message)
    - Implement getDatingMessages(chatId, pagination)
    - Implement markFirstMessageSent(matchId, senderProfileId)
    - Reuse existing Chat model with type: 'dating'
    - Emit WebSocket events for messages
    - _Requirements: (Dating chat functionality)_
  
  - [ ] 8.2 Create DatingModerationService for safety
    - Implement reportProfile(reporterProfileId, reportedProfileId, reason)
    - Implement reportMessage(reporterProfileId, messageId, reason)
    - Implement reviewReport(reportId, moderatorId, action)
    - Implement suspendProfile(datingProfileId, reason, duration)
    - Implement banProfile(datingProfileId, reason)
    - Reuse existing Report model or create dating-specific reports
    - _Requirements: (Safety and moderation)_



- [ ] 9. Create API controllers and routes
  - [ ] 9.1 Create DatingProfileController
    - Implement createProfile(req, res, next)
    - Implement getProfile(req, res, next)
    - Implement updateProfile(req, res, next)
    - Implement deleteProfile(req, res, next)
    - Implement pauseProfile(req, res, next)
    - Implement resumeProfile(req, res, next)
    - Extract mainProfileId from req.user._id (JWT)
    - Call DatingProfileService methods
    - Wrap in try-catch and delegate errors to next()
    - Return consistent response format: { success, data, message }
    - _Requirements: 13.1, 13.2, 20.1, 20.2, 20.3, 20.4, 20.12_
  
  - [ ] 9.2 Create DatingLocationController
    - Implement updateLocation(req, res, next)
    - Implement getLocation(req, res, next)
    - Extract mainProfileId from JWT
    - Query DatingProfile to get datingProfileId
    - Call DatingLocationService methods
    - _Requirements: 20.5_
  
  - [ ] 9.3 Create DiscoveryController (replaces existing)
    - Implement getDiscoveryFeed(req, res, next)
    - Implement likeProfile(req, res, next)
    - Implement passProfile(req, res, next)
    - Implement getMatches(req, res, next)
    - Implement unmatch(req, res, next)
    - Extract mainProfileId from JWT
    - Query DatingProfile for all operations
    - Call MatchEngineService and SwipeInteractionService
    - _Requirements: 20.6, 20.7, 20.8, 20.9, 20.10_
  
  - [ ] 9.4 Create dating.routes.js with all endpoints
    - Define POST /api/dating/profile/create
    - Define GET /api/dating/profile
    - Define PUT /api/dating/profile
    - Define DELETE /api/dating/profile
    - Define POST /api/dating/profile/pause
    - Define POST /api/dating/profile/resume
    - Define POST /api/dating/location/update
    - Define GET /api/dating/location
    - Define GET /api/dating/discovery/feed
    - Define POST /api/dating/discovery/like/:profileId
    - Define POST /api/dating/discovery/pass/:profileId
    - Define GET /api/dating/matches
    - Define DELETE /api/dating/matches/:matchId
    - Apply auth.requireAuth middleware to all routes
    - Register routes in index.js: app.use('/api/dating', datingRoutes)
    - _Requirements: 13.4, 20.1-20.11_
  
  - [ ] 9.5 Write unit tests for API endpoints
    - Test authentication requirement (401 without token)
    - Test authorization (403 for wrong user)
    - Test 404 for missing DatingProfile
    - Test validation errors (400)
    - Test successful operations (200)
    - Test response format consistency
    - _Requirements: 13.3, 13.4, 13.5, 20.11, 20.12_

- [ ] 10. Checkpoint - Backend verification
  - Run `node index.js` and verify server starts without errors
  - Test all dating endpoints with Postman or curl
  - Verify authentication works correctly
  - Verify validation errors are returned properly
  - Ensure all tests pass



- [ ] 11. Implement WebSocket handlers for dating events
  - [ ] 11.1 Create datingHandlers.js for WebSocket events
    - Implement room joining: dating:${datingProfileId}
    - Implement event emission for discovery:new_match
    - Implement event emission for discovery:like_received
    - Implement event emission for discovery:unmatched
    - Include match details in event payloads (matchId, profile, compatibilityScore)
    - Only emit to connected users
    - Register handlers in src/websocket/index.js
    - _Requirements: 8.8, 16.1, 16.2, 16.3, 16.4, 16.5_
  
  - [ ] 11.2 Integrate WebSocket events into services
    - Update MatchEngineService.createMatch() to emit discovery:new_match
    - Update SwipeInteractionService.likeProfile() to emit discovery:like_received
    - Update MatchEngineService.unmatch() to emit discovery:unmatched
    - Pass socket.io instance to services
    - _Requirements: 8.8, 16.1, 16.2, 16.3_
  
  - [ ] 11.3 Write property tests for WebSocket events
    - **Property 68: Match creation emits events**
    - **Property 69: Like action emits event**
    - **Property 70: Unmatch emits events**
    - **Property 71: Event payload completeness**
    - **Validates: Requirements 8.8, 16.1-16.4**

- [ ] 12. Update frontend - Dating profile creation flow
  - [ ] 12.1 Create DatingProfileCreation page component
    - Create multi-step form (Step 1: Basic info, Step 2: Photos, Step 3: Interests, Step 4: Preferences)
    - Reuse GlassModal for photo upload
    - Reuse existing validation utilities
    - Add option to import from main profile
    - Call POST /api/dating/profile/create
    - Navigate to discovery feed on success
    - Use toast notifications for success/error
    - _Requirements: 1.1, 1.2, 1.3_
  
  - [ ] 12.2 Add dating profile check to Location page
    - When user clicks "Dating" tab, check if DatingProfile exists
    - If no profile: navigate to /dating/create
    - If profile exists: navigate to /dating/discovery
    - Call GET /api/dating/profile
    - Handle 404 response (no profile)
    - _Requirements: 1.1_
  
  - [ ] 12.3 Write unit tests for profile creation flow
    - Test form validation
    - Test API call on submit
    - Test navigation on success
    - Test error handling
    - _Requirements: 1.1, 1.2, 1.7_

- [ ] 13. Update frontend - Discovery feed
  - [ ] 13.1 Update DiscoveryFeed component to use DatingProfile API
    - Change API call from /api/discovery/feed to /api/dating/discovery/feed
    - Update data structure to use datingProfile fields (displayName instead of name)
    - Update like action to POST /api/dating/discovery/like/:profileId
    - Update pass action to POST /api/dating/discovery/pass/:profileId
    - Handle daily limit error (show upgrade prompt)
    - Reuse existing swipe card UI
    - Use toast for success/error messages
    - _Requirements: 4.1-4.9, 6.1, 6.2, 7.3_
  
  - [ ] 13.2 Add WebSocket listener for match notifications
    - Listen for discovery:new_match event
    - Show toast notification with match details
    - Update matches list in real-time
    - Reuse socketService.js
    - _Requirements: 16.1_
  
  - [ ] 13.3 Write unit tests for discovery feed
    - Test API integration
    - Test swipe actions
    - Test WebSocket event handling
    - Test error handling
    - _Requirements: 4.1-4.9, 16.1_

- [ ] 14. Update frontend - Matches page
  - [ ] 14.1 Update Matches component to use DatingProfile API
    - Change API call from /api/discovery/matches to /api/dating/matches
    - Update data structure to use datingProfile fields
    - Display dating displayName and photos (not main profile data)
    - Update unmatch action to DELETE /api/dating/matches/:matchId
    - Reuse GlassCard for match cards
    - Use ConfirmModal for unmatch confirmation
    - _Requirements: 8.6, 8.7_
  
  - [ ] 14.2 Add WebSocket listeners for match updates
    - Listen for discovery:unmatched event
    - Remove match from list in real-time
    - Show toast notification
    - _Requirements: 16.3_



- [ ] 15. Create dating profile settings page
  - [ ] 15.1 Create DatingProfileSettings component
    - Create form for editing profile (displayName, bio, photos)
    - Create section for privacy settings (showAge, showDistance, showLastActive, incognitoMode, pauseProfile)
    - Create section for match preferences (ageRange, genderPreference, searchRadius, relationshipGoals)
    - Create section for block list management
    - Call PUT /api/dating/profile for updates
    - Reuse GlassCard for sections
    - Reuse GlassModal for photo management
    - Use toast for success/error messages
    - _Requirements: 2.2, 10.5, 12.1, 12.7, 15.1-15.8_
  
  - [ ] 15.2 Write unit tests for settings page
    - Test profile updates
    - Test privacy setting updates
    - Test preference updates
    - Test validation errors
    - _Requirements: 2.2, 12.7_

- [ ] 16. Implement data migration script
  - [ ] 16.1 Create migration script for DatingProfile creation
    - Query all Location records with discoveryEnabled = true
    - For each location, get associated User and UserPreference
    - Create DatingProfile with imported data
    - Map User fields to DatingProfile fields
    - Map UserPreference to DatingProfile.preferences
    - Set default values for new fields
    - Log each profile creation
    - _Requirements: 14.1, 14.2, 14.3_
  
  - [ ] 16.2 Create migration script for DatingLocation creation
    - For each created DatingProfile, create DatingLocation
    - Copy coordinates from Location model
    - Copy discoveryEnabled, blurRadius, lastSeenAt
    - Log each location creation
    - _Requirements: 14.4_
  
  - [ ] 16.3 Create migration script for Match reference updates
    - Query all Match records
    - For each match, find DatingProfiles by mainProfile
    - Update users array to datingProfiles array
    - Verify both profiles exist
    - Log each update
    - Remove old users field
    - _Requirements: 14.5_
  
  - [ ] 16.4 Create migration script for DiscoveryAction reference updates
    - Query all DiscoveryAction records
    - For each action, find DatingProfiles by mainProfile
    - Update actor to actorProfile, target to targetProfile
    - Verify both profiles exist
    - Log each update
    - Remove old actor/target fields
    - _Requirements: 14.6_
  
  - [ ] 16.5 Add migration verification and rollback
    - Verify all DatingProfiles have valid mainProfile references
    - Verify all DatingLocations have valid datingProfile references
    - Verify all Matches have valid datingProfile references
    - Verify all DiscoveryActions have valid profile references
    - Create rollback script that restores original references
    - Log verification results
    - _Requirements: 14.7, 14.8_
  
  - [ ] 16.6 Write property tests for migration
    - **Property 74: Migration creates profiles for discovery users**
    - **Property 75: Migration imports main profile data**
    - **Property 76: Migration imports preferences**
    - **Property 77: Migration creates locations**
    - **Property 78: Migration updates Match references**
    - **Property 79: Migration updates DiscoveryAction references**
    - **Property 80: Migration logging**
    - **Validates: Requirements 14.1-14.8**

- [ ] 17. Checkpoint - Integration testing
  - Run migration script on test database
  - Verify all data migrated correctly
  - Test complete flow: create profile → browse feed → like → match
  - Test with multiple users
  - Verify WebSocket events work
  - Ensure all tests pass



- [ ] 18. Update model exports and cleanup
  - [ ] 18.1 Export new models in src/models/index.js
    - Add DatingProfile export
    - Add DatingLocation export
    - Ensure Match and DiscoveryAction exports are updated
    - _Requirements: (Infrastructure)_
  
  - [ ] 18.2 Deprecate old discovery endpoints
    - Mark old /api/discovery/* endpoints as deprecated
    - Add deprecation warnings in responses
    - Update API documentation
    - Plan removal timeline
    - _Requirements: (API versioning)_
  
  - [ ] 18.3 Update existing discoveryService.js
    - Rename to legacyDiscoveryService.js
    - Add deprecation comments
    - Keep for backward compatibility during transition
    - _Requirements: (Backward compatibility)_

- [ ] 19. Frontend polish and error handling
  - [ ] 19.1 Add loading states to all dating pages
    - Use LoadingSpinner component for API calls
    - Show skeleton loaders for feed
    - Disable buttons during operations
    - _Requirements: (UX)_
  
  - [ ] 19.2 Add comprehensive error handling
    - Handle 404 (no dating profile) → Redirect to creation
    - Handle 401 (not authenticated) → Redirect to login
    - Handle 403 (forbidden) → Show error message
    - Handle 422 (daily limit) → Show upgrade prompt
    - Handle network errors → Show retry option
    - Use toast for all error messages
    - _Requirements: 13.3, 13.4, 13.5, 17.8_
  
  - [ ] 19.3 Add empty states
    - Empty discovery feed → "No profiles nearby"
    - No matches yet → "Start swiping to find matches"
    - No blocked profiles → "You haven't blocked anyone"
    - _Requirements: (UX)_

- [ ] 20. Documentation and deployment preparation
  - [ ] 20.1 Update API documentation
    - Document all new /api/dating/* endpoints
    - Document request/response formats
    - Document error codes
    - Document WebSocket events
    - Add migration guide
    - _Requirements: (Documentation)_
  
  - [ ] 20.2 Create deployment checklist
    - Run migration script on staging
    - Verify data integrity
    - Test all endpoints on staging
    - Monitor error logs
    - Prepare rollback plan
    - _Requirements: (Deployment)_
  
  - [ ] 20.3 Update environment variables
    - Add DATING_FEATURE_ENABLED flag
    - Add DAILY_LIKE_LIMIT_FREE config
    - Add DAILY_LIKE_LIMIT_PREMIUM config
    - Add DATING_SEARCH_RADIUS_MAX config
    - _Requirements: (Configuration)_

- [ ] 21. Final checkpoint - Comprehensive testing
  - Ensure all unit tests pass
  - Ensure all property tests pass (100+ iterations each)
  - Test complete user journey in browser
  - Test with multiple users for real-time features
  - Verify privacy boundaries are enforced
  - Verify no Main_Profile data leaks to dating module
  - Test migration on production-like dataset
  - Ask user if questions arise

## Notes

- All tasks are required for comprehensive implementation
- Each task references specific requirements for traceability
- Property tests validate universal correctness properties using fast-check library (100+ iterations each)
- Unit tests validate specific examples and edge cases
- Migration should be tested thoroughly on staging before production
- This is a major architectural change - expect 5 weeks of implementation
- All dating endpoints require authentication via JWT
- Complete data isolation between Main_Profile and Dating_Profile must be maintained
- Tasks should be executed systematically in order
- Each checkpoint ensures quality before proceeding to next phase
