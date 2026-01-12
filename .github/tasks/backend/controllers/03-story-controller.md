# Story Controller Migration Tasks

**Category:** Backend > Controllers > Story
**Total Tasks:** 130
**Priority:** CRITICAL
**Assigned Agent:** Agent Team 12
**Estimated Time:** 7.5 hours

---

## File Creation Tasks (10 tasks)

- [ ] Create `/src/controllers/storyController.js` file
- [ ] Set up required imports (Story, User models, utilities)
- [ ] Define controller class or exported functions structure
- [ ] Add error handling utilities
- [ ] Add response formatting helpers
- [ ] Add JSDoc documentation header
- [ ] Set up async error wrapper
- [ ] Create controller test setup file
- [ ] Add validation middleware references
- [ ] Add authentication middleware references

## Story Creation (20 tasks)

### Create Text Story (6 tasks)
- [ ] Implement `createTextStory` controller
- [ ] Validate text content and styling
- [ ] Create story document
- [ ] Set expiration time (24 hours)
- [ ] Notify followers
- [ ] Return created story

### Create Image Story (8 tasks)
- [ ] Implement `createImageStory` controller
- [ ] Validate image file
- [ ] Process and compress image
- [ ] Upload to cloud storage
- [ ] Create story document with media URL
- [ ] Generate thumbnail
- [ ] Set expiration time
- [ ] Return created story

### Create Video Story (6 tasks)
- [ ] Implement `createVideoStory` controller
- [ ] Validate video file and duration (max 30s)
- [ ] Upload to cloud storage
- [ ] Generate video thumbnail
- [ ] Create story document
- [ ] Return created story

## Story Retrieval (25 tasks)

### Get User Stories (6 tasks)
- [ ] Implement `getUserStories` controller
- [ ] Fetch active stories for specific user
- [ ] Check privacy settings and blocks
- [ ] Mark stories as viewed by requester
- [ ] Sort by creation time
- [ ] Return stories array

### Get Following Stories (8 tasks)
- [ ] Implement `getFollowingStories` controller
- [ ] Fetch stories from followed users
- [ ] Group by user
- [ ] Sort by most recent first
- [ ] Include user metadata
- [ ] Filter expired stories
- [ ] Mark as fetched
- [ ] Return grouped stories

### Get Story Feed (6 tasks)
- [ ] Implement `getStoryFeed` controller
- [ ] Fetch all available stories for user
- [ ] Apply privacy filters
- [ ] Sort by priority (close friends, recent)
- [ ] Add pagination
- [ ] Return story feed

### Get Single Story (5 tasks)
- [ ] Implement `getStoryById` controller
- [ ] Validate story exists and not expired
- [ ] Check view permissions
- [ ] Mark as viewed
- [ ] Return story details

## Story Viewing & Tracking (15 tasks)

### Mark Story as Viewed (5 tasks)
- [ ] Implement `markStoryViewed` controller
- [ ] Add viewer to story views array
- [ ] Update view count
- [ ] Record view timestamp
- [ ] Send view notification to owner

### Get Story Views (5 tasks)
- [ ] Implement `getStoryViews` controller
- [ ] Verify story ownership
- [ ] Fetch viewers list with timestamps
- [ ] Add pagination
- [ ] Return viewers data

### Get Story Statistics (5 tasks)
- [ ] Implement `getStoryStats` controller
- [ ] Calculate total views
- [ ] Get unique viewers count
- [ ] Calculate completion rate
- [ ] Return statistics

## Story Interaction (20 tasks)

### React to Story (6 tasks)
- [ ] Implement `reactToStory` controller
- [ ] Validate reaction type
- [ ] Add reaction to story
- [ ] Send notification to story owner
- [ ] Update reaction count
- [ ] Return updated story

### Reply to Story (7 tasks)
- [ ] Implement `replyToStory` controller
- [ ] Validate reply content
- [ ] Create direct message with story reference
- [ ] Notify story owner
- [ ] Increment reply count
- [ ] Create conversation if not exists
- [ ] Return success response

### Share Story (7 tasks)
- [ ] Implement `shareStory` controller
- [ ] Validate share permissions
- [ ] Create new story as shared
- [ ] Link to original story
- [ ] Notify original creator
- [ ] Update share count
- [ ] Return shared story

## Story Management (20 tasks)

### Delete Story (5 tasks)
- [ ] Implement `deleteStory` controller
- [ ] Verify story ownership
- [ ] Soft delete or hard delete
- [ ] Delete media from cloud storage
- [ ] Return success response

### Delete All User Stories (5 tasks)
- [ ] Implement `deleteAllUserStories` controller
- [ ] Fetch all user's active stories
- [ ] Delete each story
- [ ] Clean up media files
- [ ] Return success response

### Archive Story (5 tasks)
- [ ] Implement `archiveStory` controller
- [ ] Move story to archived collection
- [ ] Update story status
- [ ] Maintain media URLs
- [ ] Return success response

### Get Archived Stories (5 tasks)
- [ ] Implement `getArchivedStories` controller
- [ ] Fetch user's archived stories
- [ ] Add pagination
- [ ] Sort by original creation date
- [ ] Return archived stories

## Story Privacy & Settings (15 tasks)

### Update Story Privacy (5 tasks)
- [ ] Implement `updateStoryPrivacy` controller
- [ ] Validate privacy settings (public, friends, close friends, custom)
- [ ] Update story document
- [ ] Apply to active stories
- [ ] Return updated settings

### Add to Close Friends (5 tasks)
- [ ] Implement `addToCloseFriends` controller
- [ ] Validate user relationship
- [ ] Add to close friends list
- [ ] Apply to story visibility
- [ ] Return updated list

### Remove from Close Friends (5 tasks)
- [ ] Implement `removeFromCloseFriends` controller
- [ ] Remove from close friends list
- [ ] Update story visibility
- [ ] Return updated list

## Story Highlights (10 tasks)

### Create Highlight (5 tasks)
- [ ] Implement `createHighlight` controller
- [ ] Validate highlight name and cover
- [ ] Create highlight collection
- [ ] Add stories to highlight
- [ ] Return created highlight

### Add Story to Highlight (5 tasks)
- [ ] Implement `addStoryToHighlight` controller
- [ ] Validate story and highlight exist
- [ ] Add story to highlight
- [ ] Update highlight metadata
- [ ] Return updated highlight

---

**Last Updated:** January 8, 2026
**Status:** Not Started
**Depends On:** Story Model, User Model, Media Service
