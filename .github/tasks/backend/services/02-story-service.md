# Story Service Migration Tasks

**Category:** Backend > Services > Story
**Total Tasks:** 120
**Priority:** HIGH
**Assigned Agent:** Agent Team 12
**Estimated Time:** 7 hours

---

## File Creation Tasks (10 tasks)

- [ ] Create `/src/services/storyService.js` file
- [ ] Set up required imports (Story, User models, media utilities)
- [ ] Define service class or exported functions structure
- [ ] Add error handling utilities
- [ ] Add configuration imports
- [ ] Add JSDoc documentation header
- [ ] Create service test setup file
- [ ] Set up logging utilities
- [ ] Add media processing utilities
- [ ] Add notification service integration

## Story Creation Services (30 tasks)

### Create Text Story (8 tasks)
- [ ] Implement `createTextStory` service function
- [ ] Validate text content (max 500 chars)
- [ ] Validate background color/gradient
- [ ] Validate text styling options
- [ ] Create story document
- [ ] Set expiration (24 hours from now)
- [ ] Trigger follower notifications
- [ ] Return created story

### Create Image Story (10 tasks)
- [ ] Implement `createImageStory` service function
- [ ] Validate image file type (jpg, png, gif)
- [ ] Validate image size (max 10MB)
- [ ] Compress image if needed
- [ ] Generate thumbnail (480x854)
- [ ] Upload to cloud storage
- [ ] Create story document with media URL
- [ ] Extract image metadata
- [ ] Set expiration
- [ ] Return created story

### Create Video Story (12 tasks)
- [ ] Implement `createVideoStory` service function
- [ ] Validate video file type (mp4, mov, webm)
- [ ] Validate video duration (max 30 seconds)
- [ ] Validate video size (max 50MB)
- [ ] Extract video metadata
- [ ] Generate video thumbnail
- [ ] Transcode video if needed (H.264)
- [ ] Upload video and thumbnail to storage
- [ ] Create story document
- [ ] Set expiration
- [ ] Trigger notifications
- [ ] Return created story

## Story Retrieval Services (25 tasks)

### Get User Stories (8 tasks)
- [ ] Implement `getUserStories` service
- [ ] Fetch active stories for specific user
- [ ] Filter expired stories
- [ ] Check privacy permissions
- [ ] Check blocked status
- [ ] Sort by creation time
- [ ] Include view status for requester
- [ ] Return stories array

### Get Following Stories Feed (9 tasks)
- [ ] Implement `getFollowingStoriesFeed` service
- [ ] Fetch stories from followed users
- [ ] Exclude blocked/blocking users
- [ ] Group stories by user
- [ ] Sort users by story recency
- [ ] Mark unseen stories
- [ ] Add pagination
- [ ] Include user metadata
- [ ] Return grouped feed

### Get Story by ID (5 tasks)
- [ ] Implement `getStoryById` service
- [ ] Validate story exists
- [ ] Check not expired
- [ ] Verify view permissions
- [ ] Return story with full details

### Get Explore Stories (3 tasks)
- [ ] Implement `getExploreStories` service
- [ ] Fetch public stories from non-followed users
- [ ] Apply content filters

## Story Viewing Services (15 tasks)

### Mark Story Viewed (8 tasks)
- [ ] Implement `markStoryViewed` service
- [ ] Check story not already viewed by user
- [ ] Add viewer to views array
- [ ] Record view timestamp
- [ ] Increment view count
- [ ] Send view notification to owner
- [ ] Update story metadata
- [ ] Return updated view count

### Get Story Viewers (4 tasks)
- [ ] Implement `getStoryViewers` service
- [ ] Verify story ownership
- [ ] Fetch viewers with timestamps
- [ ] Sort by view time

### Calculate Story Stats (3 tasks)
- [ ] Implement `calculateStoryStats` service
- [ ] Aggregate view counts
- [ ] Calculate reach and impressions

## Story Interaction Services (20 tasks)

### Add Reaction (6 tasks)
- [ ] Implement `addReaction` service
- [ ] Validate reaction type (emoji)
- [ ] Check user hasn't already reacted
- [ ] Add reaction to story
- [ ] Send notification to owner
- [ ] Return updated story

### Remove Reaction (3 tasks)
- [ ] Implement `removeReaction` service
- [ ] Remove user's reaction
- [ ] Return success response

### Reply to Story (8 tasks)
- [ ] Implement `replyToStory` service
- [ ] Validate reply content
- [ ] Check reply permissions
- [ ] Create direct message with story reference
- [ ] Link to story
- [ ] Notify story owner
- [ ] Increment reply count
- [ ] Return created message

### Share Story (3 tasks)
- [ ] Implement `shareStory` service
- [ ] Create shared story reference
- [ ] Increment share count

## Story Management Services (15 tasks)

### Delete Story (6 tasks)
- [ ] Implement `deleteStory` service
- [ ] Verify ownership
- [ ] Delete media from cloud storage
- [ ] Soft delete story document
- [ ] Clean up related data (views, reactions)
- [ ] Return success response

### Archive Story (5 tasks)
- [ ] Implement `archiveStory` service
- [ ] Move to archived collection
- [ ] Preserve media URLs
- [ ] Update story status
- [ ] Return success response

### Get Archived Stories (4 tasks)
- [ ] Implement `getArchivedStories` service
- [ ] Fetch user's archived stories
- [ ] Add pagination
- [ ] Return archived stories

## Story Privacy Services (10 tasks)

### Update Privacy Settings (5 tasks)
- [ ] Implement `updateStoryPrivacy` service
- [ ] Validate privacy level (public, friends, close friends, custom)
- [ ] Update active stories
- [ ] Save as default for future stories
- [ ] Return updated settings

### Manage Close Friends List (5 tasks)
- [ ] Implement `updateCloseFriendsList` service
- [ ] Add/remove users from close friends
- [ ] Validate user relationships
- [ ] Update user document
- [ ] Return updated list

## Background Jobs (5 tasks)

### Cleanup Expired Stories (5 tasks)
- [ ] Implement `cleanupExpiredStories` cron job
- [ ] Find stories older than 24 hours
- [ ] Delete media from storage
- [ ] Update or delete story documents
- [ ] Log cleanup results

---

**Last Updated:** January 8, 2026
**Status:** Not Started
**Depends On:** Story Model, User Model, Media Service, Notification Service
