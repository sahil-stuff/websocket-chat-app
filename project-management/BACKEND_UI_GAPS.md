# Backend Features Not Exposed in UI

**Date**: 2026-06-06  
**Purpose**: Catalog of fully-implemented backend features with no or limited frontend exposure  
**Action**: Prioritize and implement frontend UI for these existing capabilities

---

## Critical Missing UI (Full Backend, Zero Frontend)

### 1. Posts & Social Feed

**Backend**: `/api/posts` — Complete implementation  
**Status**: NO FRONTEND PAGE

| Endpoint | Capability | Priority |
|----------|-----------|----------|
| `GET /feed` | Home feed with pagination | P0 |
| `POST /` | Create post (text + media) | P0 |
| `GET /:handle` | View user's posts | P0 |
| `POST /:postId/like` | Toggle like | P0 |
| `POST /:postId/comments` | Add comment | P0 |
| `GET /:postId/comments` | Get comments | P0 |
| `POST /:postId/comments/:commentId/reply` | Nested replies | P1 |
| `POST /:postId/comments/:commentId/like` | Like comment | P1 |
| `DELETE /:postId` | Delete post | P1 |
| `PATCH /:postId/archive` | Archive post | P2 |
| `PATCH /:postId/hide` | Hide post from feed | P2 |

**What users are missing**: Entire social feed experience. Users cannot share updates, photos, or interact with friends' content through a traditional feed interface.

**Map integration opportunity**: Show recent posts from nearby friends as a feed layer, or integrate post creation from map context ("I'm at [location]").

---

### 2. Meeting Polls & Q&A

**Backend**: `/api/polls`, `/api/questions` — Complete implementation  
**Status**: NO FRONTEND UI

| Endpoint | Capability | Priority |
|----------|-----------|----------|
| `POST /meetings/:meetingId/polls` | Create poll in meeting | P1 |
| `GET /meetings/:meetingId/polls` | View active polls | P1 |
| `POST /polls/:pollId/vote` | Vote on poll | P1 |
| `GET /polls/:pollId/results` | View results | P1 |
| `POST /meetings/:meetingId/questions` | Submit Q&A question | P1 |
| `GET /meetings/:meetingId/questions` | View questions | P1 |
| `POST /questions/:questionId/upvote` | Upvote question | P2 |
| `POST /questions/:questionId/answer` | Answer question | P2 |
| `POST /questions/:questionId/pin` | Pin question | P2 |

**What users are missing**: Interactive meeting engagement. No way to poll attendees or collect questions during meetings.

---

### 3. Notification Center

**Backend**: `/api/notifications` — Complete implementation  
**Status**: Limited integration, no dedicated page

| Endpoint | Capability | Priority |
|----------|-----------|----------|
| `GET /` | Get all notifications (paginated) | P0 |
| `GET /unread-count` | Unread badge count | P0 |
| `PUT /read-all` | Mark all as read | P1 |
| `DELETE /clear-all` | Clear all notifications | P1 |
| `PUT /:id/read` | Mark individual as read | P1 |
| `DELETE /:id` | Delete notification | P2 |

**What users are missing**: No centralized place to see all activity (friend requests accepted, event RSVPs, likes, mentions, nearby alerts). Currently scattered across components.

---

## Partially Exposed Features (Backend Full, Frontend Limited)

### 4. Meeting Advanced Features

**Status**: Meeting page exists, but advanced features have no UI

| Feature | Backend Route | UI Status |
|---------|--------------|-----------|
| Recording start/stop/pause/resume | `POST /:id/recording/*` | NO UI |
| Waiting room approve/reject | `POST /:id/waiting-room/*` | NO UI |
| Invitation accept/decline | `POST /invitations/:id/*` | NO UI |
| Breakout room management | BreakoutRoom model | MINIMAL |

---

### 5. Voice Channel Moderation & Discovery

**Status**: Basic room join/leave exists, but discovery and moderation have no UI

| Feature | Backend Route | UI Status |
|---------|--------------|-----------|
| Room discovery by category | `GET /category/:category` | NO UI |
| Featured rooms | `GET /featured` | NO UI |
| Tag-based search | `GET /search/tags` | NO UI |
| Moderation actions | `POST /:id/moderate` | NO UI |
| Activity audit log | `GET /:id/activity` | NO UI |
| Bookmarks | `POST /:id/bookmark` | NO UI |
| Online friends in channels | `GET /friends/online` | NO UI |

---

### 6. Chat Advanced Features

**Status**: Basic messaging works, advanced features not exposed

| Feature | Backend Route | UI Status |
|---------|--------------|-----------|
| Message search within chat | `GET /:chatId/search` | NO UI |
| Media gallery | `GET /:chatId/media` | NO UI |
| Pin message | `POST /:messageId/pin` | NO UI |
| Star message | `POST /:messageId/star` | NO UI |
| Starred messages list | `GET /starred` | NO UI |
| Message reactions | `POST /:messageId/react` | PARTIAL |
| Edit message | `PATCH /:messageId` | NO UI |
| Delete for everyone | `DELETE /:messageId/delete-for-everyone` | NO UI |

---

### 7. Business Promotions & Analytics

**Status**: Business listing works, promotion system not exposed

| Feature | Backend Route | UI Status |
|---------|--------------|-----------|
| Create promotion | `POST /:id/promotions` | NO UI |
| Redeem promotion | `POST /:id/promotions/:promoId/redeem` | NO UI |
| Business analytics | `GET /analytics/business/:id` | NO UI |
| Check-in to business | `POST /:id/checkin` | NO UI |

**Map integration opportunity**: Show active promotions on business markers (badge), allow check-in from map detail card.

---

### 8. Advanced Location & Routing

**Status**: Basic routing works, advanced features not exposed

| Feature | Backend Route | UI Status |
|---------|--------------|-----------|
| Isochrones (reachable areas) | `POST /routing/isochrones` | NO UI |
| Distance matrix | `POST /routing/matrix` | NO UI |
| Location lock/unlock | `POST /location/lock|unlock` | NO UI |
| Geofence event history | `GET /geofence/:id/events` | NO UI |
| Place enrichment (Foursquare+Yelp) | `POST /places/enrich` | NO UI |
| Place photos | `GET /places/:id/photos` | NO UI |
| Place reviews | `GET /places/:id/reviews` | NO UI |

**Map integration opportunity**: Isochrones could show "how far can I walk in 15 minutes" overlay. Place reviews/photos show in marker detail cards.

---

### 9. User Account Management

**Status**: Profile editing exists, account management features not exposed

| Feature | Backend Route | UI Status |
|---------|--------------|-----------|
| Account deactivation | `POST /users/deactivate` | NO UI |
| Account deletion | `DELETE /users/account` | NO UI |
| User statistics | `GET /users/:userId/stats` | NO UI |
| Followers list | `GET /users/:userId/followers` | NO UI |
| Following list | `GET /users/:userId/following` | NO UI |
| Block user | `POST /users/:userId/block` | LIMITED |
| Unblock user | `DELETE /users/:userId/block` | NO UI |
| Security questions setup | `POST /auth/security-questions` | NO UI |

---

### 10. Analytics Dashboards

**Status**: Backend collects analytics, no visualization frontend

| Feature | Backend Route | UI Status |
|---------|--------------|-----------|
| User analytics | `GET /analytics/user` | NO UI |
| Business analytics | `GET /analytics/business/:id` | NO UI |
| Platform analytics | `GET /analytics/platform` | NO UI |
| Location analytics | LocationAnalytics model | BASIC PAGE |

---

## Map-Specific Navigation Gaps

These features exist in the backend and could be accessed directly from the map, but there's no way to navigate to them from map markers:

| From Map Marker | Should Navigate To | Currently |
|-----------------|-------------------|-----------|
| Dating profile marker | `/dating/profile/:id` | No navigation option |
| Event marker | `/events/:eventId` | RSVP action only, no "View Details" |
| Business marker | `/business/:id` | Navigate action only, no "View Page" |
| Group marker | `/groups/:groupId` | Join action only, no "View Group" |
| Voice channel marker | `/voice-channels/:id` | Join action only, no "View Channel" |
| Community marker | `/communities/:id` | No action at all |
| Marketplace marker | `/marketplace/:id` | Buy action only, no "View Listing" |
| Friend marker | `/profile/:handle` | Chat/Wave only, no "View Profile" |

**Critical gap**: The map shows all these entities but doesn't let users navigate to their full pages. All actions are limited to the small detail card.

---

## Priority Matrix

| Priority | Feature | Effort | Impact |
|----------|---------|--------|--------|
| **P0** | Posts & Feed | High | Critical — core social platform feature |
| **P0** | Notification Center | Medium | High — user engagement driver |
| **P0** | Map → Page Navigation | Low | High — connects map to full app |
| **P1** | Chat Advanced Features | Medium | Medium — better messaging UX |
| **P1** | Meeting Polls/Q&A | Medium | Medium — meeting engagement |
| **P1** | Voice Channel Discovery | Medium | Medium — content discovery |
| **P1** | Business Promotions | Medium | Medium — business value prop |
| **P2** | Isochrones/Routing viz | High | Low — power user feature |
| **P2** | Analytics Dashboards | Medium | Low — admin/creator feature |
| **P2** | Account Management | Low | Low — safety feature |

---

## Quick Wins (Low Effort, High Impact)

1. **Add "View Profile/Page" action to all marker detail cards** — Just a navigation link
2. **Add notification bell with unread count** — Badge + dropdown, backend ready
3. **Add "View Details" to event markers** — Navigate to EventDetail page
4. **Show business promotions badge on markers** — Data already in API response
5. **Add "View Profile" to FriendCard** — Single button addition

---

*This document should be updated as features are implemented.*
