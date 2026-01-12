# Community Controller Migration Tasks

**Category:** Backend > Controllers > Community
**Total Tasks:** 110
**Priority:** HIGH
**Assigned Agent:** Agent Team 12
**Estimated Time:** 6.5 hours

---

## File Creation Tasks (10 tasks)

- [ ] Create `/src/controllers/communityController.js` file
- [ ] Set up required imports (Community, Post, User models)
- [ ] Define controller class or exported functions structure
- [ ] Add error handling utilities
- [ ] Add response formatting helpers
- [ ] Add JSDoc documentation header
- [ ] Set up async error wrapper
- [ ] Create controller test setup file
- [ ] Add validation middleware references
- [ ] Add authentication middleware references

## Community Creation & Setup (15 tasks)

### Create Community (8 tasks)
- [ ] Implement `createCommunity` controller
- [ ] Validate community name, handle, category
- [ ] Check handle uniqueness
- [ ] Create community document
- [ ] Set creator as owner
- [ ] Initialize default channels
- [ ] Send confirmation notification
- [ ] Return created community

### Update Community Info (7 tasks)
- [ ] Implement `updateCommunityInfo` controller
- [ ] Verify owner/admin permissions
- [ ] Validate update fields
- [ ] Update community document
- [ ] Notify members of changes
- [ ] Invalidate cache
- [ ] Return updated community

## Community Discovery & Retrieval (20 tasks)

### Get Community by ID (5 tasks)
- [ ] Implement `getCommunityById` controller
- [ ] Validate community exists
- [ ] Check access permissions
- [ ] Populate member counts and metadata
- [ ] Return community data

### Get Community by Handle (5 tasks)
- [ ] Implement `getCommunityByHandle` controller
- [ ] Fetch community by unique handle
- [ ] Check access permissions
- [ ] Return community data
- [ ] Handle not found errors

### Search Communities (5 tasks)
- [ ] Implement `searchCommunities` controller
- [ ] Add text search on name, description, tags
- [ ] Filter by category
- [ ] Add pagination
- [ ] Return search results

### Get Trending Communities (5 tasks)
- [ ] Implement `getTrendingCommunities` controller
- [ ] Calculate trending score (members, activity)
- [ ] Add time window filter
- [ ] Add pagination
- [ ] Return trending communities

## Member Management (25 tasks)

### Join Community (6 tasks)
- [ ] Implement `joinCommunity` controller
- [ ] Check privacy settings
- [ ] Handle join approval if required
- [ ] Add user to members
- [ ] Send welcome notification
- [ ] Return success response

### Leave Community (5 tasks)
- [ ] Implement `leaveCommunity` controller
- [ ] Remove user from members
- [ ] Handle owner leaving (transfer or delete)
- [ ] Send leave notification
- [ ] Return success response

### Get Community Members (5 tasks)
- [ ] Implement `getCommunityMembers` controller
- [ ] Verify access permissions
- [ ] Fetch members list
- [ ] Add pagination and filters (role)
- [ ] Return members data

### Remove Member (5 tasks)
- [ ] Implement `removeMember` controller
- [ ] Verify admin/owner permissions
- [ ] Remove from members array
- [ ] Send removal notification
- [ ] Return success response

### Ban Member (4 tasks)
- [ ] Implement `banMember` controller
- [ ] Verify admin permissions
- [ ] Add to banned list with reason
- [ ] Send ban notification

## Role & Permission Management (15 tasks)

### Promote Member (5 tasks)
- [ ] Implement `promoteMember` controller
- [ ] Verify owner permissions
- [ ] Update member role (admin, moderator)
- [ ] Send promotion notification
- [ ] Return success response

### Demote Member (5 tasks)
- [ ] Implement `demoteMember` controller
- [ ] Verify owner permissions
- [ ] Update member role to regular member
- [ ] Send demotion notification
- [ ] Return success response

### Update Member Permissions (5 tasks)
- [ ] Implement `updateMemberPermissions` controller
- [ ] Verify admin permissions
- [ ] Update custom permissions
- [ ] Save changes
- [ ] Return updated permissions

## Post Management (15 tasks)

### Get Community Posts (6 tasks)
- [ ] Implement `getCommunityPosts` controller
- [ ] Fetch posts for community
- [ ] Sort by time, popularity, or trending
- [ ] Add pagination
- [ ] Filter by channel/category
- [ ] Return posts feed

### Create Community Post (5 tasks)
- [ ] Implement `createCommunityPost` controller
- [ ] Verify member can post
- [ ] Create post linked to community
- [ ] Handle post approval if required
- [ ] Return created post

### Delete Community Post (4 tasks)
- [ ] Implement `deleteCommunityPost` controller
- [ ] Verify permissions (author or moderator)
- [ ] Delete post
- [ ] Return success response

## Channel Management (10 tasks)

### Create Channel (5 tasks)
- [ ] Implement `createChannel` controller
- [ ] Verify admin permissions
- [ ] Create channel subdocument
- [ ] Set channel permissions
- [ ] Return created channel

### Update Channel (3 tasks)
- [ ] Implement `updateChannel` controller
- [ ] Update channel settings
- [ ] Return updated channel

### Delete Channel (2 tasks)
- [ ] Implement `deleteChannel` controller
- [ ] Remove channel and its content

---

**Last Updated:** January 8, 2026
**Status:** Not Started
**Depends On:** Community Model, Post Model, User Model
