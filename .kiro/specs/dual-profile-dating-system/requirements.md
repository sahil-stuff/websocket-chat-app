# Requirements Document: Dual-Profile Dating System

## Introduction

The Dual-Profile Dating System implements a privacy-first architecture that separates the user's main app identity from their dating persona. This system addresses the critical architectural gap where the dating discovery feature was documented but never implemented, currently causing "Discovery is not enabled for your location" errors. The architecture ensures complete data isolation between the main profile (who you are) and the dating profile (how you present yourself for dating), allowing users to control what information is shared in the dating context while maintaining their privacy in the main app.

## Glossary

- **Main_Profile**: The primary user identity in the main app (User model), containing authentication credentials, full name, email, phone, and core account settings
- **Dating_Profile**: A separate, optional dating persona linked to a Main_Profile via foreign key, containing dating-specific display name, photos, bio, interests, and match preferences
- **Dating_Location**: A separate location record linked to Dating_Profile (not Main_Profile), supporting approximate location with blur radius for privacy
- **Match_Engine**: The service responsible for generating discovery feeds, calculating compatibility scores, and detecting mutual likes
- **Discovery_Feed**: A paginated list of nearby Dating_Profiles that match the user's preferences and haven't been previously liked or passed
- **Compatibility_Score**: A calculated value (0-100) representing how well two Dating_Profiles match based on shared interests, activities, age, profession, and relationship goals
- **Swipe_Action**: A user action (like, pass, super_like) performed on a Dating_Profile in the discovery feed
- **Mutual_Like**: When two Dating_Profiles have both liked each other, triggering automatic match creation
- **Daily_Like_Limit**: A restriction on the number of likes a user can perform per day (50 for free tier, unlimited for premium)
- **Dating_Chat**: A separate chat system for matched Dating_Profiles, isolated from the main app chat
- **Incognito_Mode**: A privacy setting that hides the Dating_Profile from discovery while still allowing the user to browse
- **Profile_Verification**: A process to verify the authenticity of a Dating_Profile through photo verification or other means
- **Block_List**: A Dating_Profile-specific list of blocked profiles that won't appear in discovery and can't interact

## Requirements

### Requirement 1: Dating Profile Creation

**User Story:** As a user accessing the dating feature for the first time, I want to create a separate dating profile, so that I can control what information is shared in the dating context without exposing my main profile data.

#### Acceptance Criteria

1. WHEN a user accesses the dating module without an existing Dating_Profile, THE System SHALL display a dating profile creation onboarding flow
2. WHEN creating a Dating_Profile, THE System SHALL require display name, age, gender, at least one photo, and bio
3. WHEN creating a Dating_Profile, THE System SHALL allow the user to optionally import data from their Main_Profile (name, photos, bio)
4. WHEN a Dating_Profile is created, THE System SHALL create a linked Dating_Location record with the user's current coordinates
5. WHEN a Dating_Profile is created, THE System SHALL initialize default match preferences (age range 18-99, gender preference "any", search radius 10km)
6. THE Dating_Profile SHALL be linked to exactly one Main_Profile via the mainProfile foreign key
7. WHEN a Dating_Profile creation fails validation, THE System SHALL return specific error messages for each invalid field

### Requirement 2: Dating Profile Management

**User Story:** As a user with a dating profile, I want to view, update, pause, or delete my dating profile, so that I can control my dating presence and privacy.

#### Acceptance Criteria

1. WHEN a user requests their Dating_Profile, THE System SHALL return the profile data without exposing Main_Profile sensitive data (email, phone)
2. WHEN a user updates their Dating_Profile, THE System SHALL validate all fields and save changes
3. WHEN a user pauses their Dating_Profile, THE System SHALL set isActive to false and hide the profile from discovery
4. WHEN a user resumes their Dating_Profile, THE System SHALL set isActive to true and show the profile in discovery
5. WHEN a user deletes their Dating_Profile, THE System SHALL soft-delete the profile, archive all matches, and delete the Dating_Location
6. WHEN a Dating_Profile is deleted, THE Main_Profile SHALL remain completely unaffected
7. THE System SHALL allow users to update photos with a maximum of 6 photos per Dating_Profile

### Requirement 3: Dating Location Management

**User Story:** As a user with a dating profile, I want to manage my dating location separately from my main app location, so that I can maintain privacy and control location accuracy.

#### Acceptance Criteria

1. WHEN a user updates their Dating_Location, THE System SHALL validate coordinates (latitude -90 to 90, longitude -180 to 180)
2. WHEN a Dating_Location is updated, THE System SHALL update the lastSeenAt timestamp
3. THE System SHALL support approximate location with configurable blur radius (0-5000 meters)
4. WHEN isApproximate is true, THE System SHALL apply the blur radius to the displayed location
5. THE Dating_Location SHALL be linked to exactly one Dating_Profile (not Main_Profile)
6. WHEN a Dating_Profile is deleted, THE System SHALL delete the associated Dating_Location

### Requirement 4: Discovery Feed Generation

**User Story:** As a user with an active dating profile, I want to see a discovery feed of nearby users who match my preferences, so that I can find potential matches.

#### Acceptance Criteria

1. WHEN a user requests the discovery feed, THE System SHALL verify the user has an active Dating_Profile with discoveryEnabled set to true
2. WHEN generating the discovery feed, THE System SHALL exclude Dating_Profiles the user has already liked or passed
3. WHEN generating the discovery feed, THE System SHALL exclude the user's own Dating_Profile
4. WHEN generating the discovery feed, THE System SHALL only include Dating_Profiles within the user's search radius
5. WHEN generating the discovery feed, THE System SHALL filter by age range, gender preference, and verified-only settings
6. WHEN generating the discovery feed, THE System SHALL calculate compatibility scores for all candidates
7. WHEN generating the discovery feed, THE System SHALL sort results by compatibility score in descending order
8. THE System SHALL paginate discovery feed results with a default limit of 20 profiles per page
9. WHEN a Dating_Profile has isApproximate set to true, THE System SHALL not expose exact coordinates in the feed

### Requirement 5: Compatibility Scoring

**User Story:** As a user browsing the discovery feed, I want to see compatibility scores with other users, so that I can prioritize profiles that match my interests and goals.

#### Acceptance Criteria

1. WHEN calculating compatibility, THE System SHALL award 30% weight to shared interests between the user's preferences and the target's interests
2. WHEN calculating compatibility, THE System SHALL award 20% weight to shared activities
3. WHEN calculating compatibility, THE System SHALL award 15% weight to age compatibility (target age within user's preferred range)
4. WHEN calculating compatibility, THE System SHALL award 15% weight to profession synergy (target profession in user's preferred professions)
5. WHEN calculating compatibility, THE System SHALL award 20% weight to shared relationship goals
6. THE System SHALL return compatibility scores as integers between 0 and 100
7. FOR ALL compatibility calculations, THE System SHALL use Dating_Profile data, not Main_Profile data

### Requirement 6: Swipe Interactions

**User Story:** As a user viewing the discovery feed, I want to like or pass on profiles, so that I can express interest or move to the next profile.

#### Acceptance Criteria

1. WHEN a user likes a Dating_Profile, THE System SHALL create a DiscoveryAction record with action "like"
2. WHEN a user passes a Dating_Profile, THE System SHALL create a DiscoveryAction record with action "pass"
3. WHEN a user performs a swipe action, THE System SHALL record the distance between the two Dating_Locations at the time of action
4. WHEN a user performs a swipe action, THE System SHALL record the compatibility score shown at the time of action
5. THE System SHALL prevent duplicate actions on the same Dating_Profile (one action per actor-target pair)
6. WHEN a user has already actioned a Dating_Profile, THE System SHALL return a validation error if they attempt to action it again
7. WHEN a like action is performed, THE System SHALL check for mutual like and create a match if both profiles have liked each other

### Requirement 7: Daily Like Limits

**User Story:** As a free-tier user, I want to have a daily limit on likes, so that the platform can incentivize premium subscriptions while still allowing meaningful engagement.

#### Acceptance Criteria

1. THE System SHALL enforce a default daily like limit of 50 for free-tier users
2. WHEN a user performs a like action, THE System SHALL increment their likesUsedToday counter
3. WHEN a user reaches their daily like limit, THE System SHALL prevent further like actions and return a validation error
4. WHEN the date changes (new day), THE System SHALL reset likesUsedToday to 0 and update lastLikeReset
5. WHEN a user has a premium subscription, THE System SHALL set dailyLikeLimit to unlimited (or a very high number)
6. THE System SHALL check and reset daily likes before validating each like action

### Requirement 8: Match Creation and Management

**User Story:** As a user who has mutually liked another user, I want matches to be created automatically, so that I can start chatting with my matches.

#### Acceptance Criteria

1. WHEN two Dating_Profiles have mutually liked each other, THE System SHALL automatically create a Match record
2. WHEN creating a Match, THE System SHALL store exactly two Dating_Profile IDs in the datingProfiles array
3. WHEN creating a Match, THE System SHALL calculate and store the compatibility score at the time of matching
4. WHEN creating a Match, THE System SHALL calculate and store the distance between the two Dating_Locations
5. WHEN creating a Match, THE System SHALL identify and store shared interests and activities
6. WHEN a user requests their matches, THE System SHALL return only active matches sorted by matchedAt descending
7. WHEN a user unmatches, THE System SHALL set the match status to "unmatched" and record who initiated the unmatch
8. WHEN a match is created, THE System SHALL emit a WebSocket event to both matched Dating_Profiles

### Requirement 9: Privacy and Data Isolation

**User Story:** As a user concerned about privacy, I want my dating profile to be completely separate from my main profile, so that my dating activity doesn't expose my personal information.

#### Acceptance Criteria

1. THE Dating_Module SHALL only access Main_Profile._id for authentication and linking
2. THE Dating_Module SHALL NOT access Main_Profile email, phone, or full name without explicit user permission
3. THE Main_App SHALL NOT access Dating_Profile data, matches, or interactions
4. WHEN a user deletes their Dating_Profile, THE System SHALL preserve the Main_Profile and all main app data
5. WHEN a user deletes their Main_Profile, THE System SHALL cascade delete the Dating_Profile and all associated dating data
6. THE System SHALL maintain separate location tracking for Dating_Location and main Location
7. THE System SHALL NOT expose Dating_Location coordinates to the main app or vice versa

### Requirement 10: Profile Blocking

**User Story:** As a user, I want to block other dating profiles, so that I don't see them in discovery and they can't interact with me.

#### Acceptance Criteria

1. WHEN a user blocks a Dating_Profile, THE System SHALL add the blocked profile ID to the blockedProfiles array
2. WHEN generating the discovery feed, THE System SHALL exclude all Dating_Profiles in the user's blockedProfiles list
3. WHEN generating the discovery feed, THE System SHALL exclude Dating_Profiles that have blocked the current user
4. WHEN a user unblocks a Dating_Profile, THE System SHALL remove it from the blockedProfiles array
5. THE System SHALL allow users to view their complete block list
6. WHEN a Dating_Profile is blocked, THE System SHALL NOT notify the blocked profile

### Requirement 11: Profile Verification

**User Story:** As a user browsing the discovery feed, I want to see verified profiles, so that I can trust the authenticity of the people I'm matching with.

#### Acceptance Criteria

1. THE System SHALL support manual verification of Dating_Profiles by administrators
2. WHEN a Dating_Profile is verified, THE System SHALL set isVerified to true and record verifiedAt timestamp
3. WHEN a user has verifiedOnly preference enabled, THE System SHALL only show verified Dating_Profiles in their discovery feed
4. THE System SHALL display a verification badge on verified Dating_Profiles in the UI
5. WHEN a Dating_Profile is updated after verification, THE System SHALL maintain the verified status unless photos are changed

### Requirement 12: Privacy Controls

**User Story:** As a user, I want granular privacy controls for my dating profile, so that I can control what information is visible and when I appear in discovery.

#### Acceptance Criteria

1. THE System SHALL support privacy settings for showAge, showDistance, and showLastActive
2. WHEN showAge is false, THE System SHALL hide the user's age from other Dating_Profiles
3. WHEN showDistance is false, THE System SHALL hide the distance from other Dating_Profiles
4. WHEN showLastActive is false, THE System SHALL hide the lastActiveAt timestamp from other Dating_Profiles
5. WHEN incognitoMode is enabled, THE System SHALL hide the Dating_Profile from discovery while allowing the user to browse
6. WHEN pauseProfile is true, THE System SHALL hide the Dating_Profile from discovery and prevent all interactions
7. THE System SHALL allow users to update privacy settings at any time

### Requirement 13: Authentication and Authorization

**User Story:** As a system, I want to authenticate users through their main profile JWT while authorizing dating operations through their dating profile, so that security is maintained across both identity layers.

#### Acceptance Criteria

1. WHEN a user makes a dating API request, THE System SHALL extract mainProfileId from the JWT token
2. WHEN authorizing a dating operation, THE System SHALL query Dating_Profile using mainProfile foreign key
3. WHEN a Dating_Profile is not found for a mainProfileId, THE System SHALL return a 404 error or trigger profile creation flow
4. THE System SHALL NOT allow access to dating endpoints without a valid JWT token
5. THE System SHALL NOT allow users to access or modify Dating_Profiles that don't belong to their mainProfileId

### Requirement 14: Data Migration

**User Story:** As a system administrator, I want to migrate existing discovery data to the new dual-profile architecture, so that current users don't lose their matches and preferences.

#### Acceptance Criteria

1. WHEN migration runs, THE System SHALL create Dating_Profiles for all users with discoveryEnabled set to true
2. WHEN creating Dating_Profiles during migration, THE System SHALL import display name, bio, photos, age, gender, interests, and activities from Main_Profile
3. WHEN creating Dating_Profiles during migration, THE System SHALL import preferences from UserPreference model
4. WHEN creating Dating_Profiles during migration, THE System SHALL create Dating_Location records from existing Location data
5. WHEN migration runs, THE System SHALL update Match model references from User IDs to Dating_Profile IDs
6. WHEN migration runs, THE System SHALL update DiscoveryAction model references from User IDs to Dating_Profile IDs
7. THE System SHALL log all migration operations for audit and rollback purposes
8. WHEN migration completes, THE System SHALL verify data integrity and report any errors

### Requirement 15: Match Preferences

**User Story:** As a user, I want to set detailed match preferences, so that my discovery feed shows profiles that align with what I'm looking for.

#### Acceptance Criteria

1. THE System SHALL support age range preferences with minimum 18 and maximum 99
2. THE System SHALL support gender preference selection (male, female, non-binary, other, any)
3. THE System SHALL support search radius configuration from 1km to 100km
4. THE System SHALL support relationship goals selection (dating, friendship, networking, casual, serious)
5. THE System SHALL support interest-based filtering with predefined interest categories
6. THE System SHALL support activity-based filtering with predefined activity categories
7. THE System SHALL support profession-based filtering with predefined profession categories
8. WHEN preferences are updated, THE System SHALL immediately apply them to future discovery feed requests

### Requirement 16: Real-Time Match Notifications

**User Story:** As a user, I want to receive real-time notifications when I get a new match, so that I can engage with my matches immediately.

#### Acceptance Criteria

1. WHEN a Match is created, THE System SHALL emit a WebSocket event "discovery:new_match" to both Dating_Profiles
2. WHEN a user receives a like (not yet mutual), THE System SHALL emit a WebSocket event "discovery:like_received" to the liked Dating_Profile
3. WHEN a match is unmatched, THE System SHALL emit a WebSocket event "discovery:unmatched" to both Dating_Profiles
4. THE System SHALL include match details (matchId, other user's Dating_Profile data, compatibility score) in the WebSocket event payload
5. THE System SHALL only emit events to users who are currently connected via WebSocket

### Requirement 17: Dating Profile Validation

**User Story:** As a system, I want to validate all dating profile data, so that data integrity is maintained and inappropriate content is prevented.

#### Acceptance Criteria

1. THE System SHALL enforce displayName length between 1 and 50 characters
2. THE System SHALL enforce bio length maximum of 500 characters
3. THE System SHALL enforce age minimum of 18 years
4. THE System SHALL enforce maximum of 6 photos per Dating_Profile
5. THE System SHALL validate that at least one photo is marked as primary
6. THE System SHALL validate that gender is one of the allowed enum values
7. THE System SHALL validate that all interests and activities are from predefined enum lists
8. WHEN validation fails, THE System SHALL return a 400 error with specific field error messages

### Requirement 18: Discovery Action History

**User Story:** As a user, I want the system to remember which profiles I've already seen, so that I don't see the same profiles repeatedly in my discovery feed.

#### Acceptance Criteria

1. WHEN a user likes or passes a Dating_Profile, THE System SHALL create a DiscoveryAction record
2. WHEN generating the discovery feed, THE System SHALL exclude all Dating_Profiles with existing DiscoveryAction records for the current user
3. THE System SHALL enforce a unique constraint on actor-target pairs in DiscoveryAction (one action per pair)
4. THE System SHALL store the distance and compatibility score at the time of each action for analytics
5. THE System SHALL allow users to view their swipe history (past actions)

### Requirement 19: Match Data Integrity

**User Story:** As a system, I want to ensure match data integrity, so that matches always contain exactly two dating profiles and maintain referential integrity.

#### Acceptance Criteria

1. THE System SHALL enforce that every Match contains exactly two Dating_Profile IDs in the datingProfiles array
2. WHEN creating a Match, THE System SHALL validate that both Dating_Profile IDs exist and are active
3. THE System SHALL prevent creating duplicate matches for the same two Dating_Profiles
4. WHEN a Dating_Profile is deleted, THE System SHALL update all associated matches to status "unmatched"
5. THE System SHALL maintain match history even after unmatching for analytics purposes

### Requirement 20: API Endpoint Structure

**User Story:** As a frontend developer, I want clear, RESTful API endpoints for dating operations, so that I can integrate the dating features into the UI.

#### Acceptance Criteria

1. THE System SHALL provide POST /api/dating/profile/create for creating Dating_Profiles
2. THE System SHALL provide GET /api/dating/profile for retrieving the authenticated user's Dating_Profile
3. THE System SHALL provide PUT /api/dating/profile for updating Dating_Profiles
4. THE System SHALL provide DELETE /api/dating/profile for deleting Dating_Profiles
5. THE System SHALL provide POST /api/dating/location/update for updating Dating_Location
6. THE System SHALL provide GET /api/dating/discovery/feed for retrieving the discovery feed
7. THE System SHALL provide POST /api/dating/discovery/like/:profileId for liking profiles
8. THE System SHALL provide POST /api/dating/discovery/pass/:profileId for passing profiles
9. THE System SHALL provide GET /api/dating/matches for retrieving matches
10. THE System SHALL provide DELETE /api/dating/matches/:matchId for unmatching
11. ALL dating endpoints SHALL require authentication via JWT token
12. ALL dating endpoints SHALL return consistent response format (success, data, message)
