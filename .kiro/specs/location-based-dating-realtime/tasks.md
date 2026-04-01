# Implementation Plan: Location-Based Dating Real-Time System

## Overview

This implementation plan transforms the existing map-based dating discovery into a comprehensive real-time geospatial dating platform. The plan follows an 11-phase approach over 12 weeks, building incrementally from core real-time location features through to performance optimization and testing.

**Key Technologies:**
- Backend: Node.js + Express + Socket.io
- Database: MongoDB with 2dsphere indexes
- Frontend: React + Leaflet.js
- Real-time: WebSocket (Socket.io)

**Implementation Strategy:**
- Build incrementally, testing each phase before moving forward
- Maintain backward compatibility with existing features
- Focus on performance and scalability from the start
- Prioritize user privacy and safety throughout

## Tasks

### Phase 1: Real-Time Location (Week 1-2)

- [ ] 1. Set up database models and indexes for location tracking
  - Create LocationHistory model with 2dsphere index
  - Add TTL index for 24-hour automatic expiry
  - Add new fields to DatingProfile model (lastHeartbeat, onlineStatus)
  - Create database migration script
  - _Requirements: TR-1, TR-4, TR-16_

- [ ] 2. Implement LocationService with safety offset
  - [ ] 2.1 Create LocationService class in src/services/locationService.js
    - Implement updateLocation() method
    - Implement applySafetyOffset() method (50-100m randomization)
    - Implement getGeographicRoom() method (10km x 10km grid)
    - Implement calculateDistance() helper method
    - _Requirements: US-1.5, TR-18, US-1.1_
  
  - [ ]* 2.2 Write unit tests for LocationService
    - Test safety offset randomization (50-100m range)
    - Test geographic room calculation
    - Test distance calculation accuracy
    - _Requirements: TR-18_


- [ ] 3. Create location update API endpoint
  - [ ] 3.1 Create location controller in src/controllers/locationController.js
    - Implement updateRealtimeLocation() handler
    - Add input validation for coordinates
    - Add rate limiting (6 requests/minute)
    - _Requirements: TR-5, TR-17_
  
  - [ ] 3.2 Create location routes in src/routes/locationRoutes.js
    - Define POST /api/dating/location/realtime endpoint
    - Define GET /api/dating/location/history endpoint
    - Wire to controller with authentication middleware
    - _Requirements: TR-5_

- [ ] 4. Implement geographic WebSocket rooms
  - [ ] 4.1 Create GeographicRoomManager class in src/websocket/geographicRoomManager.js
    - Implement assignToRoom() method
    - Implement getRoomId() method
    - Implement getAdjacentRooms() method
    - Implement broadcastToNearby() method
    - _Requirements: US-15.1, US-15.2, US-15.3_
  
  - [ ] 4.2 Add WebSocket location event handlers in src/websocket/locationHandlers.js
    - Handle 'location:update' event from client
    - Emit 'location:user_moved' to nearby users
    - Emit 'location:update_confirmed' to sender
    - Integrate with GeographicRoomManager
    - _Requirements: TR-9, US-1.2_

- [ ] 5. Create frontend location service and hooks
  - [ ] 5.1 Create locationService.js in client/src/services/locationService.js
    - Implement getCurrentPosition() wrapper
    - Implement updateLocation() API call
    - Implement getLocationHistory() API call
    - _Requirements: US-1.1_
  
  - [ ] 5.2 Create useRealtimeLocation hook in client/src/hooks/useRealtimeLocation.js
    - Implement location tracking with 15-second interval
    - Emit location updates via WebSocket
    - Handle geolocation errors
    - Support battery saver mode (60-second interval)
    - _Requirements: US-1.1, US-1.4, US-1.6_
  
  - [ ]* 5.3 Write unit tests for useRealtimeLocation hook
    - Test interval timing
    - Test battery saver mode
    - Test error handling
    - _Requirements: US-1.6_

- [ ] 6. Enhance InteractiveMap component with real-time updates
  - [ ] 6.1 Update InteractiveMap.jsx to listen for location:user_moved events
    - Subscribe to WebSocket location events
    - Update marker positions with smooth animation
    - Handle marker add/remove for users entering/leaving area
    - _Requirements: US-1.2_
  
  - [ ] 6.2 Integrate useRealtimeLocation hook into map page
    - Enable location tracking when map is active
    - Disable when user navigates away
    - Show location sharing status indicator
    - _Requirements: US-1.1_

- [ ] 7. Checkpoint - Test real-time location updates
  - Ensure backend server starts without errors
  - Ensure frontend builds without errors
  - Test location updates with multiple users
  - Verify markers move smoothly on map
  - Verify safety offset is applied
  - Verify geographic rooms work correctly

### Phase 2: Online Status & Presence (Week 2-3)

- [ ] 8. Implement PresenceService for online status management
  - [ ] 8.1 Create PresenceService class in src/services/presenceService.js
    - Implement handleHeartbeat() method
    - Implement checkStaleConnections() method (runs every 15 seconds)
    - Implement setOffline() method
    - Implement updateRecentlyActive() method (runs every 5 minutes)
    - _Requirements: US-3.1, US-3.2, US-3.3_
  
  - [ ]* 8.2 Write unit tests for PresenceService
    - Test heartbeat handling
    - Test stale connection detection
    - Test status transitions
    - _Requirements: US-3.2_

- [ ] 9. Create presence API endpoints and WebSocket handlers
  - [ ] 9.1 Create presence controller in src/controllers/presenceController.js
    - Implement heartbeat() handler
    - Implement getOnlineStatus() handler
    - _Requirements: TR-8_
  
  - [ ] 9.2 Add WebSocket presence event handlers in src/websocket/presenceHandlers.js
    - Handle 'presence:heartbeat' event
    - Emit 'presence:user_online' event
    - Emit 'presence:user_offline' event
    - Emit 'presence:user_recently_active' event
    - _Requirements: TR-10, US-3.4_

- [ ] 10. Create frontend presence hooks and components
  - [ ] 10.1 Create useOnlineStatus hook in client/src/hooks/useOnlineStatus.js
    - Listen for presence WebSocket events
    - Fetch initial online status
    - Return status and lastActive timestamp
    - _Requirements: US-3.4, US-3.5_
  
  - [ ] 10.2 Create useHeartbeat hook in client/src/hooks/useHeartbeat.js
    - Send heartbeat every 15 seconds when user is active
    - Stop heartbeat when user is inactive
    - Handle reconnection
    - _Requirements: US-3.6_
  
  - [ ] 10.3 Create OnlineStatusIndicator component in client/src/components/dating/OnlineStatusIndicator.jsx
    - Display colored indicator (🟢 Online, 🟡 Recently Active, ⚫ Offline)
    - Show last active time
    - Handle privacy settings (appear offline mode)
    - _Requirements: US-3.5, US-3.7, US-4.1_

- [ ] 11. Integrate online status into map markers and profile cards
  - Update DatingProfileMarker.jsx to show online status indicator
  - Update DiscoveryCard.jsx to show online status
  - Sort discovery feed by online status (online first)
  - _Requirements: US-3.5, US-4.4_

- [ ] 12. Checkpoint - Test online status and presence
  - Test heartbeat system with multiple users
  - Verify online status updates in real-time
  - Verify stale connection detection (disconnect user, wait 30s)
  - Verify recently active status transitions


### Phase 3: Crossed Paths (Week 3-4)

- [ ] 13. Create CrossedPath model and detection algorithm
  - [ ] 13.1 Create CrossedPath model in src/models/CrossedPath.js
    - Define schema with user1, user2, location, distance, timestamp
    - Add TTL index for 24-hour expiry
    - Add compound indexes for efficient queries
    - _Requirements: TR-2, TR-16_
  
  - [ ] 13.2 Implement crossed paths detection in LocationService
    - Add detectCrossedPaths() method
    - Query LocationHistory for nearby users (50m threshold)
    - Create CrossedPath records for detected encounters
    - Emit 'crossed_path:detected' WebSocket event
    - _Requirements: US-2.1, US-2.4, US-2.5_
  
  - [ ]* 13.3 Write unit tests for crossed paths detection
    - Test distance threshold (50m)
    - Test 24-hour time window
    - Test duplicate prevention
    - _Requirements: US-2.1, US-2.5_

- [ ] 14. Create crossed paths API endpoints
  - [ ] 14.1 Create crossedPaths controller in src/controllers/crossedPathsController.js
    - Implement getCrossedPaths() handler
    - Add pagination support (limit 50)
    - Sort by most recent first
    - _Requirements: TR-6, US-2.6_
  
  - [ ] 14.2 Create crossed paths routes in src/routes/crossedPathsRoutes.js
    - Define GET /api/dating/crossed-paths endpoint
    - Wire to controller with authentication
    - _Requirements: TR-6_

- [ ] 15. Create frontend crossed paths components
  - [ ] 15.1 Create useCrossedPaths hook in client/src/hooks/useCrossedPaths.js
    - Fetch crossed paths from API
    - Listen for 'crossed_path:detected' WebSocket events
    - Update list in real-time
    - _Requirements: US-2.1_
  
  - [ ] 15.2 Create CrossedPathMarker component in client/src/components/map/markers/CrossedPathMarker.jsx
    - Display distinct marker style for crossed paths
    - Show "Crossed paths" badge
    - Show time and approximate location
    - _Requirements: US-2.2, US-2.3_
  
  - [ ] 15.3 Add crossed paths layer toggle to map controls
    - Update LayerToggle.jsx to include crossed paths layer
    - Filter markers by layer selection
    - _Requirements: US-2.3_
  
  - [ ] 15.4 Create CrossedPathsPanel component in client/src/components/dating/CrossedPathsPanel.jsx
    - Display list of crossed paths profiles
    - Show time and location of crossing
    - Allow navigation to profile
    - _Requirements: US-2.2_

- [ ] 16. Checkpoint - Test crossed paths detection
  - Test with two users moving within 50m of each other
  - Verify CrossedPath records are created
  - Verify notifications are sent
  - Verify 24-hour expiry works
  - Verify crossed paths appear on map

### Phase 4: Enhanced Match System (Week 4-5)

- [ ] 17. Implement real-time match notifications
  - [ ] 17.1 Add WebSocket match event handlers in src/websocket/matchHandlers.js
    - Handle match creation event
    - Emit 'match:created' to both users
    - Include profile data in event payload
    - _Requirements: TR-11, US-5.1_
  
  - [ ] 17.2 Update MatchService to emit WebSocket events
    - Modify createMatch() to emit WebSocket events
    - Get socket IDs for both users
    - Send match notification to both
    - _Requirements: US-5.1_

- [ ] 18. Create enhanced match modal
  - [ ] 18.1 Update MatchModal component in client/src/components/discovery/MatchModal.jsx
    - Add celebration animation and sound effect
    - Display both profile pictures
    - Add action buttons: "Start Chat", "Send Emoji", "Send Icebreaker"
    - _Requirements: US-5.2, US-5.3, US-5.5_
  
  - [ ] 18.2 Integrate match modal with WebSocket events
    - Listen for 'match:created' event
    - Show modal automatically on match
    - Handle "Start Chat" navigation
    - _Requirements: US-5.1, US-5.6_

- [ ] 19. Implement super like feature
  - [ ] 19.1 Add super like logic to DiscoveryService
    - Create superLike() method
    - Check daily limits (1 for free, unlimited for premium)
    - Emit 'discovery:super_like_received' WebSocket event
    - Track super like in DiscoveryAction model
    - _Requirements: US-6.1, US-6.4, US-6.5_
  
  - [ ] 19.2 Create super like API endpoint
    - Add POST /api/dating/discovery/super-like/:profileId
    - Add rate limiting (1 per day for free users)
    - _Requirements: US-6.4_
  
  - [ ] 19.3 Add super like UI to discovery components
    - Add super like button to DiscoveryCard
    - Add super like button to profile modal
    - Show "⭐ Super Liked You" badge on profiles
    - Add swipe up gesture for super like in swipe mode
    - _Requirements: US-6.2, US-6.3_

- [ ] 20. Checkpoint - Test match notifications and super likes
  - Test match creation with two users
  - Verify match modal appears for both users
  - Test super like notification delivery
  - Verify super like badges display correctly
  - Test daily limits for free users


### Phase 5: Boost Feature (Week 5-6)

- [ ] 21. Create Boost model and service
  - [ ] 21.1 Create Boost model in src/models/Boost.js
    - Define schema with datingProfileId, startTime, endTime, stats
    - Add index for active boosts
    - _Requirements: TR-3_
  
  - [ ] 21.2 Create BoostService in src/services/boostService.js
    - Implement activateBoost() method
    - Implement expireBoost() method
    - Implement trackBoostView() method
    - Implement trackBoostLike() method
    - Implement trackBoostMatch() method
    - Schedule automatic boost expiry after 30 minutes
    - _Requirements: US-7.1, US-7.7, US-7.8_
  
  - [ ]* 21.3 Write unit tests for BoostService
    - Test boost activation
    - Test monthly limits
    - Test statistics tracking
    - Test automatic expiry
    - _Requirements: US-7.4, US-7.5_

- [ ] 22. Create boost API endpoints
  - [ ] 22.1 Create boost controller in src/controllers/boostController.js
    - Implement activateBoost() handler
    - Implement getBoostStats() handler
    - Implement getActiveBoosts() handler
    - _Requirements: TR-7_
  
  - [ ] 22.2 Create boost routes in src/routes/boostRoutes.js
    - Define POST /api/dating/boost/activate endpoint
    - Define GET /api/dating/boost/stats/:boostId endpoint
    - Add rate limiting (1 per hour for free users)
    - _Requirements: TR-7, TR-17_

- [ ] 23. Integrate boost into discovery feed
  - [ ] 23.1 Update DiscoveryService to prioritize boosted profiles
    - Modify getDiscoveryFeed() to sort boosted profiles first
    - Add boost indicator to profile data
    - Track boost views when profiles are shown
    - _Requirements: US-7.1, US-7.7_
  
  - [ ] 23.2 Update discovery feed API to include boost status
    - Add boost information to profile responses
    - Include boost expiry time
    - _Requirements: US-7.6_

- [ ] 24. Create boost UI components
  - [ ] 24.1 Create BoostButton component in client/src/components/dating/BoostButton.jsx
    - Show boost activation button
    - Display remaining boosts count
    - Show boost timer when active
    - Handle boost activation
    - _Requirements: US-7.1, US-7.4, US-7.5_
  
  - [ ] 24.2 Create BoostedProfileMarker component in client/src/components/map/markers/BoostedProfileMarker.jsx
    - Display marker with glow animation
    - Show "🔥 Boosted" badge
    - _Requirements: US-7.2, US-7.6_
  
  - [ ] 24.3 Update DiscoveryCard to show boost indicator
    - Add special border/badge for boosted profiles
    - Show boost expiry countdown
    - _Requirements: US-7.3, US-7.6_
  
  - [ ] 24.4 Create BoostStatsModal component in client/src/components/dating/BoostStatsModal.jsx
    - Display boost statistics (views, likes, matches)
    - Show when boost expires
    - _Requirements: US-7.7, US-7.8_

- [ ] 25. Checkpoint - Test boost feature
  - Test boost activation
  - Verify boosted profiles appear first in discovery
  - Verify marker glow animation
  - Test boost statistics tracking
  - Verify boost expiry and notification

### Phase 6: Swipe Mode (Week 6-7)

- [ ] 26. Create swipe mode UI components
  - [ ] 26.1 Create SwipeMode component in client/src/components/discovery/SwipeMode.jsx
    - Implement card-based UI with full-screen profile cards
    - Add swipe gesture handling (left = pass, right = like, up = super like)
    - Add action buttons for non-touch devices
    - Implement card animation (slide out, fade in)
    - Show "You've seen everyone!" when feed is empty
    - _Requirements: US-8.1, US-8.2, US-8.3, US-8.4, US-8.5, US-8.6_
  
  - [ ] 26.2 Create ProfileCard component for swipe mode in client/src/components/discovery/ProfileCard.jsx
    - Display profile photo, name, age, bio
    - Show online status indicator
    - Show distance and compatibility score
    - Support photo carousel (swipe through photos)
    - _Requirements: US-8.1_

- [ ] 27. Integrate swipe mode with discovery service
  - [ ] 27.1 Update discovery page to support mode toggle
    - Add toggle button: Map View / Swipe Mode
    - Share discovery feed data between modes
    - Sync actions between modes (like in swipe = like on map)
    - _Requirements: US-8.7, INT-1_
  
  - [ ] 27.2 Integrate match modal with swipe mode
    - Pause swipe mode when match occurs
    - Show match modal
    - Resume swipe mode after modal closes
    - _Requirements: US-8.8_

- [ ] 28. Checkpoint - Test swipe mode
  - Test swipe gestures (left, right, up)
  - Test action buttons
  - Verify sync with map-based discovery
  - Test match modal integration
  - Test on mobile and desktop


### Phase 7: Safety & Privacy (Week 7-8)

- [ ] 29. Implement enhanced safety features
  - [ ] 29.1 Create SafetyService in src/services/safetyService.js
    - Implement blockUser() method
    - Implement reportUser() method
    - Implement hideProfile() method
    - Implement getBlockedUsers() method
    - _Requirements: US-9.1, US-9.2, US-9.3_
  
  - [ ] 29.2 Create Report model in src/models/Report.js
    - Define schema with reporter, reported, reason, details, status
    - Add index for admin review queries
    - _Requirements: US-9.4, US-9.5_
  
  - [ ] 29.3 Create safety API endpoints
    - Add POST /api/dating/safety/block/:profileId
    - Add POST /api/dating/safety/report/:profileId
    - Add POST /api/dating/safety/hide-profile
    - Add GET /api/dating/safety/blocked-users
    - _Requirements: US-9.1, US-9.2, US-9.7_

- [ ] 30. Implement location privacy controls
  - [ ] 30.1 Add privacy settings to DatingProfile model
    - Add exactLocationEnabled field
    - Add approximateLocationEnabled field
    - Add incognitoMode field
    - Add locationSharingPaused field
    - _Requirements: US-10.1, US-10.2, US-10.3, US-10.4_
  
  - [ ] 30.2 Update LocationService to respect privacy settings
    - Check privacy settings before broadcasting location
    - Apply larger offset for approximate location mode
    - Hide from discovery when incognito mode is enabled
    - Show "Last seen here" when location sharing is paused
    - _Requirements: US-10.1, US-10.2, US-10.3, US-10.5_
  
  - [ ] 30.3 Create privacy settings API endpoints
    - Add PUT /api/dating/privacy/settings
    - Add GET /api/dating/privacy/settings
    - _Requirements: US-10.1, US-10.2, US-10.3_

- [ ] 31. Create safety and privacy UI components
  - [ ] 31.1 Create SafetyControls component in client/src/components/dating/SafetyControls.jsx
    - Add "Block User" button
    - Add "Report User" button
    - Create report modal with reason selection
    - _Requirements: US-9.1, US-9.3, US-9.4_
  
  - [ ] 31.2 Create PrivacySettings component in client/src/components/dating/PrivacySettings.jsx
    - Add toggle for exact location
    - Add toggle for approximate location
    - Add toggle for incognito mode
    - Add button to pause location sharing
    - _Requirements: US-10.1, US-10.2, US-10.3, US-10.4_
  
  - [ ] 31.3 Integrate safety controls into profile views
    - Add safety buttons to profile modal
    - Add safety buttons to discovery cards
    - Update discovery feed to exclude blocked users
    - _Requirements: US-9.1, US-9.2_

- [ ] 32. Checkpoint - Test safety and privacy features
  - Test blocking a user (verify they disappear from discovery)
  - Test reporting a user (verify report is stored)
  - Test privacy settings (exact, approximate, incognito)
  - Test location sharing pause
  - Verify safety offset is always applied

### Phase 8: Chat Integration (Week 8-9)

- [ ] 33. Implement WebSocket chat for matches
  - [ ] 33.1 Create ChatService in src/services/chatService.js
    - Implement sendMessage() method
    - Implement getMessages() method
    - Implement markAsRead() method
    - Implement getUnreadCount() method
    - _Requirements: US-12.2, US-12.9_
  
  - [ ] 33.2 Add WebSocket chat event handlers in src/websocket/chatHandlers.js
    - Handle 'chat:message' event
    - Handle 'chat:typing_start' event
    - Handle 'chat:typing_stop' event
    - Handle 'chat:message_read' event
    - Emit events to match participants
    - _Requirements: TR-12, US-12.1, US-12.2, US-12.3_

- [ ] 34. Create chat UI components for dating matches
  - [ ] 34.1 Create DatingChatWindow component in client/src/components/dating/DatingChatWindow.jsx
    - Display chat messages in real-time
    - Show online status of match
    - Auto-scroll to bottom on new messages
    - Clear input after sending
    - _Requirements: US-12.3, US-12.4_
  
  - [ ] 34.2 Create TypingIndicator component in client/src/components/chat/TypingIndicator.jsx
    - Show "User is typing..." indicator
    - Animate typing dots
    - _Requirements: US-12.4_
  
  - [ ] 34.3 Create ReadReceipts component in client/src/components/chat/ReadReceipts.jsx
    - Show message delivery status (Sent, Delivered, Read)
    - Update status in real-time
    - _Requirements: US-12.5, US-12.10_
  
  - [ ] 34.4 Add typing detection to chat input
    - Emit 'chat:typing_start' when user starts typing
    - Emit 'chat:typing_stop' after 3 seconds of inactivity
    - Debounce typing events
    - _Requirements: US-12.4_

- [ ] 35. Add emoji reactions and image sharing
  - [ ] 35.1 Implement emoji reactions
    - Add reaction picker UI
    - Store reactions in Message model
    - Emit WebSocket events for reactions
    - Display reactions on messages
    - _Requirements: US-12.6_
  
  - [ ]* 35.2 Implement image sharing (optional)
    - Add image upload button
    - Handle image upload to server
    - Display images inline in chat
    - Add image preview modal
    - _Requirements: US-12.7_

- [ ] 36. Checkpoint - Test chat integration
  - Test real-time message delivery between two users
  - Test typing indicators
  - Test read receipts
  - Test emoji reactions
  - Test offline message queuing


### Phase 9: Push Notifications (Week 9-10)

- [ ] 37. Set up push notification infrastructure
  - [ ] 37.1 Create NotificationService in src/services/notificationService.js
    - Implement sendMatchNotification() method
    - Implement sendMessageNotification() method
    - Implement sendNearbyUserNotification() method
    - Implement sendCrossedPathNotification() method
    - Implement sendSuperLikeNotification() method
    - Implement sendProfileViewNotification() method (premium)
    - _Requirements: US-13.1, US-13.2, US-13.3, US-13.4, US-13.5, US-13.6_
  
  - [ ] 37.2 Create NotificationPreferences model
    - Add to User model or create separate collection
    - Define preferences for each notification type
    - Add enabled/disabled flags per event type
    - _Requirements: US-13.7, US-13.8_

- [ ] 38. Integrate notifications with existing events
  - [ ] 38.1 Add notification triggers to MatchService
    - Send notification when match is created
    - Check if user is offline before sending
    - _Requirements: US-13.1, US-5.4_
  
  - [ ] 38.2 Add notification triggers to ChatService
    - Send notification for new messages
    - Batch notifications (max 1 per minute)
    - Include message preview
    - _Requirements: US-13.2, US-13.9_
  
  - [ ] 38.3 Add notification triggers to LocationService
    - Send notification for nearby users (within 500m)
    - Send notification for crossed paths
    - Respect user preferences
    - _Requirements: US-13.3, US-13.4_

- [ ] 39. Create notification preferences UI
  - [ ] 39.1 Create NotificationSettings component in client/src/components/settings/NotificationSettings.jsx
    - Add toggle for each notification type
    - Use existing settings page layout
    - Save preferences via API
    - _Requirements: US-13.7_
  
  - [ ] 39.2 Create notification preferences API endpoints
    - Add PUT /api/notifications/preferences
    - Add GET /api/notifications/preferences
    - _Requirements: US-13.7_

- [ ] 40. Checkpoint - Test push notifications
  - Test match notification delivery
  - Test message notification delivery
  - Test notification batching
  - Test notification preferences
  - Verify notifications respect user settings

### Phase 10: Advanced Filters & Discovery (Week 10)

- [ ] 41. Implement advanced discovery filters
  - [ ] 41.1 Update DiscoveryService with advanced filtering
    - Add distance filter (1km, 5km, 10km, 25km, 50km, 100km)
    - Add age range filter
    - Add gender preference filter
    - Add relationship intent filter
    - Add activity filter (Online Now, Active Today, Active This Week)
    - Add verification filter
    - _Requirements: US-11.1, US-11.2, US-11.3, US-11.4, US-11.5, US-11.6_
  
  - [ ] 41.2 Create filter API endpoint
    - Add POST /api/dating/discovery/filter
    - Support all filter combinations
    - Return filtered profiles with pagination
    - _Requirements: US-11.7_

- [ ] 42. Create advanced filter UI components
  - [ ] 42.1 Create AdvancedFilters component in client/src/components/dating/AdvancedFilters.jsx
    - Use GlassModal for filter panel
    - Add distance slider
    - Add age range slider
    - Add gender preference checkboxes
    - Add relationship intent dropdown
    - Add activity filter radio buttons
    - Add verification toggle
    - Save filter preferences to localStorage
    - _Requirements: US-11.1, US-11.2, US-11.3, US-11.4, US-11.5, US-11.6, US-11.8_
  
  - [ ] 42.2 Integrate filters with discovery feed and map
    - Apply filters to discovery feed immediately
    - Filter map markers based on active filters
    - Show "No results" message with suggestion to relax filters
    - _Requirements: US-11.7, US-11.9_

- [ ] 43. Checkpoint - Test advanced filters
  - Test each filter individually
  - Test filter combinations
  - Verify filters persist across sessions
  - Test "No results" state
  - Verify map markers update with filters

### Phase 11: Performance Optimization (Week 11)

- [ ] 44. Implement marker clustering for map performance
  - [ ] 44.1 Add marker clustering to InteractiveMap component
    - Install react-leaflet-cluster library
    - Configure cluster options (max radius 60px, disable at zoom 15+)
    - Create custom cluster icon with count display
    - Add spiderfy animation for overlapping markers
    - _Requirements: US-14.1, US-14.2, US-14.3, TR-15_
  
  - [ ] 44.2 Implement lazy loading for marker details
    - Load only marker positions initially
    - Fetch full profile data on marker click
    - Cache loaded profile data
    - _Requirements: US-14.4_

- [ ] 45. Optimize discovery feed loading
  - [ ] 45.1 Implement discovery feed caching
    - Cache results for 60 seconds
    - Invalidate cache on user actions (like, pass)
    - Use Map-based cache with TTL
    - _Requirements: US-14.5_
  
  - [ ] 45.2 Add pagination and infinite scroll to discovery feed
    - Load 20 profiles per page
    - Implement infinite scroll
    - Preload next page when user reaches 80% of current page
    - _Requirements: US-14.6, US-14.7_

- [ ] 46. Optimize WebSocket message delivery
  - [ ] 46.1 Implement message compression
    - Use Socket.io compression middleware
    - Compress large payloads (profile data, images)
    - _Requirements: US-14.8_
  
  - [ ] 46.2 Implement location update batching
    - Batch updates to max 1 per 10 seconds per user
    - Aggregate multiple updates if received rapidly
    - _Requirements: US-14.9_
  
  - [ ] 46.3 Optimize WebSocket room management
    - Implement room size limits (500 users per room)
    - Split large rooms into sub-rooms
    - Destroy empty rooms automatically
    - Track room statistics
    - _Requirements: US-15.5, US-15.6, US-15.7_

- [ ] 47. Add performance monitoring
  - [ ] 47.1 Add performance metrics collection
    - Track map load time
    - Track WebSocket message latency
    - Track location update processing time
    - Track discovery feed generation time
    - Log metrics to console or monitoring service
    - _Requirements: TR-14_
  
  - [ ]* 47.2 Create performance dashboard (optional)
    - Display real-time metrics
    - Show WebSocket connection count
    - Show room statistics
    - Show cache hit rates
    - _Requirements: TR-15_

- [ ] 48. Checkpoint - Test performance optimizations
  - Test map with 1000+ markers
  - Verify clustering works at different zoom levels
  - Test discovery feed pagination
  - Measure WebSocket message latency
  - Verify cache is working


### Phase 12: Testing & Polish (Week 12)

- [ ] 49. Comprehensive integration testing
  - [ ]* 49.1 Write integration tests for location flow
    - Test location update → storage → broadcast → UI update
    - Test crossed paths detection end-to-end
    - Test geographic room assignment
    - _Requirements: US-1.1, US-2.1_
  
  - [ ]* 49.2 Write integration tests for presence system
    - Test heartbeat → online status → broadcast
    - Test stale connection detection
    - Test status transitions
    - _Requirements: US-3.1, US-3.2, US-3.3_
  
  - [ ]* 49.3 Write integration tests for match system
    - Test match creation → notification → modal display
    - Test super like → notification → badge display
    - _Requirements: US-5.1, US-6.1_
  
  - [ ]* 49.4 Write integration tests for boost feature
    - Test boost activation → prioritization → expiry
    - Test boost statistics tracking
    - _Requirements: US-7.1, US-7.7, US-7.8_

- [ ] 50. End-to-end testing with multiple users
  - [ ]* 50.1 Test real-time location updates
    - Open 2 browser windows with different users
    - Move one user's location
    - Verify marker updates in other window
    - _Requirements: US-1.2_
  
  - [ ]* 50.2 Test crossed paths detection
    - Simulate two users within 50m
    - Verify crossed path is detected
    - Verify notification is sent
    - _Requirements: US-2.1, US-2.2_
  
  - [ ]* 50.3 Test match flow
    - Two users like each other
    - Verify match modal appears for both
    - Test "Start Chat" button
    - _Requirements: US-5.1, US-5.6_
  
  - [ ]* 50.4 Test chat real-time features
    - Send messages between matched users
    - Verify typing indicators
    - Verify read receipts
    - _Requirements: US-12.3, US-12.4, US-12.5_

- [ ] 51. UI/UX polish and refinements
  - [ ] 51.1 Add loading states to all async operations
    - Use existing LoadingSpinner component
    - Add skeleton loaders for profile cards
    - Show loading indicator during location updates
    - _Requirements: TR-14_
  
  - [ ] 51.2 Add error handling and user feedback
    - Use ConfirmModal for important errors
    - Use toast for non-critical errors
    - Add retry buttons for failed operations
    - Show helpful error messages
    - _Requirements: US-9.1_
  
  - [ ] 51.3 Enhance animations and transitions
    - Smooth marker movement on map
    - Card swipe animations
    - Match modal celebration animation
    - Boost glow animation
    - _Requirements: US-8.5, US-7.2_
  
  - [ ] 51.4 Accessibility improvements
    - Ensure all interactive elements are keyboard accessible
    - Add ARIA labels to map controls
    - Test with screen reader
    - Ensure color contrast meets WCAG standards
    - _Requirements: General accessibility_

- [ ] 52. Performance testing and optimization
  - [ ]* 52.1 Load testing
    - Simulate 1000 concurrent WebSocket connections
    - Test location update throughput
    - Test discovery feed generation under load
    - Identify bottlenecks
    - _Requirements: TR-15_
  
  - [ ]* 52.2 Memory leak detection
    - Check for WebSocket connection leaks
    - Check for event listener leaks
    - Check for interval/timeout leaks
    - Profile memory usage
    - _Requirements: TR-15_
  
  - [ ] 52.3 Optimize database queries
    - Add missing indexes if needed
    - Optimize geospatial queries
    - Add query result caching where appropriate
    - _Requirements: TR-14_

- [ ] 53. Documentation and code cleanup
  - [ ] 53.1 Add JSDoc comments to all new services
    - Document LocationService methods
    - Document PresenceService methods
    - Document BoostService methods
    - Document SafetyService methods
    - _Requirements: General code quality_
  
  - [ ] 53.2 Update API documentation
    - Document all new endpoints
    - Document WebSocket events
    - Add request/response examples
    - _Requirements: General documentation_
  
  - [ ] 53.3 Code cleanup
    - Remove console.log statements
    - Remove commented-out code
    - Fix linting errors
    - Ensure consistent code style
    - _Requirements: General code quality_

- [ ] 54. Final checkpoint - Complete system verification
  - Run backend server - verify no errors
  - Run frontend build - verify no errors
  - Test all features in browser with multiple users
  - Verify all real-time features work correctly
  - Verify performance meets requirements
  - Verify safety and privacy features work
  - Create completion report with screenshots

## Notes

### Implementation Guidelines

- Tasks marked with `*` are optional and can be skipped for faster MVP delivery
- Each task references specific user stories (US-X.Y) and technical requirements (TR-X) for traceability
- Checkpoints ensure incremental validation and provide opportunities for user feedback
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases

### Reusable Components

The following existing components MUST be reused (per DRY principles):
- `GlassModal` - For all modal dialogs (match modal, boost stats, filters, etc.)
- `ConfirmModal` - For alerts, confirmations, and important messages
- `toast` (react-hot-toast) - For non-critical notifications
- `LoadingSpinner` - For loading states
- `Avatar` - For user avatars
- `api` service - For all API calls
- `socketService` - For WebSocket management

### Testing Strategy

- Backend testing: Run `node index.js` to verify server starts
- Frontend testing: Run `cd client && npm run build` to verify build succeeds
- Browser testing: Test in incognito mode with multiple windows for real-time features
- Multi-user testing: Required for WebSocket features (location, presence, chat, matches)

### Performance Targets

- Map initial load: < 2 seconds
- Location update processing: < 100ms
- WebSocket message delivery: < 100ms
- Discovery feed generation: < 500ms
- Support 10,000 concurrent WebSocket connections

### Privacy & Safety

- Always apply safety offset (50-100m) to location coordinates
- Never expose exact coordinates in API responses
- Respect user privacy settings (incognito, approximate location, etc.)
- Enforce rate limits on all location and presence endpoints
- Block list enforcement at service layer

### Phased Rollout Recommendation

1. Deploy Phase 1-3 (Real-time location, presence, crossed paths) as MVP
2. Gather user feedback and metrics
3. Deploy Phase 4-6 (Matches, boost, swipe mode) as enhancement
4. Deploy Phase 7-9 (Safety, chat, notifications) as polish
5. Continuous optimization in Phase 10-12

---

**Document Status**: Complete - Ready for Implementation  
**Created**: 2026-03-11  
**Total Tasks**: 54 main tasks with sub-tasks  
**Estimated Duration**: 12 weeks  
**Next Step**: Begin Phase 1 implementation by opening this file and clicking "Start task"

