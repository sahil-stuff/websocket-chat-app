# PRE-MERGE VALIDATION — S-01

## Execution Trace: `canSeeProfile()`

**Route Trace:**
`GET /api/users/:identifier`
↓
`userController.getUserProfile(req, res)`
↓
`User.findById()` / `User.findByHandle()`
↓
`user.canSeeProfile(viewerObjectId)`

---

## Answers to Validation Questions

### 1. Which endpoints call `canSeeProfile()`?
Only one endpoint currently enforces this check during direct profile retrieval:
- `GET /api/users/:identifier` (`userController.getUserProfile`)

### 2. Which endpoints bypass it?
Multiple endpoints bypass `canSeeProfile()` when returning user data, including:
- `GET /api/users/search` (`userController.searchUsers` via `User.searchUsers`)
- `GET /api/users/:userId/followers` (`userController.getFollowers`)
- `GET /api/users/:userId/following` (`userController.getFollowing`)
- `GET /api/friends` (`friendController.getFriends`)
- Map marker endpoints (e.g., in `locationController`, `mapDataService`)
- Story endpoints (e.g., in `storyController`, `storyService`)

### 3. Can a blocked user still access profile data through another endpoint?
**Yes.** While a blocked user cannot load the full profile page directly via `GET /api/users/:identifier` due to our S-01 fix, their block status is ignored in several other data-fetching contexts. They can see limited profile data (like name, handle, avatar) returned by other controllers.

### 4. Can search results still expose blocked users?
**Yes.** The `User.searchUsers()` static method explicitly filters by `{ accountStatus: 'active' }` but does not check or filter against `blockedUsers`. Blocked users will appear in search results.

### 5. Can map markers expose blocked users?
**Yes.** Location controllers and associated location services (like `mapDataService`) query location schemas and populate user details without joining or filtering out users based on the blocklist.

### 6. Can friends list expose blocked users?
**Yes.** `friendService.getFriends()` performs lookups directly from the `Friendship` model and user objects without executing a blocklist check to omit blocked users from the return payload. (Note: although blocking someone should ideally break the friendship, the endpoint itself lacks a direct blocklist check).

### 7. Can stories expose blocked users?
**Yes.** `storyService` aggregates active stories but lacks a pipeline stage or explicit filter to cross-reference the viewer's ID against the story owner's `blockedUsers` array.

---
**Validation Summary:**
The S-01 fix correctly secures the direct profile-view endpoint (`GET /api/users/:identifier`). However, the systemic issue remains that user visibility is not enforced globally across the platform. Blocked users can still glean profile metadata via discovery, maps, and social endpoints.
