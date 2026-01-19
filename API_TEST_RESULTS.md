# API Testing Report

**Generated:** 2026-01-18T17:32:07.622Z  
**Duration:** 3.44s  
**Base URL:** http://localhost:4000

## 📊 Summary

| Metric | Count | Percentage |
|--------|-------|------------|
| Total Tests | 36 | 100% |
| ✅ Passed | 34 | 94.4% |
| ❌ Failed | 0 | 0.0% |
| ⚠️  Skipped | 2 | 5.6% |

## 📦 Results by Category


### Authentication

- Total: 7
- ✅ Passed: 6
- ❌ Failed: 0
- ⚠️  Skipped: 1


### Users

- Total: 4
- ✅ Passed: 3
- ❌ Failed: 0
- ⚠️  Skipped: 1


### Chats

- Total: 3
- ✅ Passed: 3
- ❌ Failed: 0
- ⚠️  Skipped: 0


### Messages

- Total: 1
- ✅ Passed: 1
- ❌ Failed: 0
- ⚠️  Skipped: 0


### Stories

- Total: 2
- ✅ Passed: 2
- ❌ Failed: 0
- ⚠️  Skipped: 0


### Communities

- Total: 3
- ✅ Passed: 3
- ❌ Failed: 0
- ⚠️  Skipped: 0


### Location

- Total: 2
- ✅ Passed: 2
- ❌ Failed: 0
- ⚠️  Skipped: 0


### Posts

- Total: 5
- ✅ Passed: 5
- ❌ Failed: 0
- ⚠️  Skipped: 0


### Friends

- Total: 3
- ✅ Passed: 3
- ❌ Failed: 0
- ⚠️  Skipped: 0


### Groups

- Total: 4
- ✅ Passed: 4
- ❌ Failed: 0
- ⚠️  Skipped: 0


### System

- Total: 2
- ✅ Passed: 2
- ❌ Failed: 0
- ⚠️  Skipped: 0


## 📋 Detailed Results


### authentication/Register New User

- **Status:** PASSED
- **Method:** POST
- **Path:** /api/auth/register
- **Status Code:** 201



---

### authentication/Login with Email

- **Status:** PASSED
- **Method:** POST
- **Path:** /api/auth/login
- **Status Code:** 200



---

### authentication/Get Current User

- **Status:** PASSED
- **Method:** GET
- **Path:** /api/auth/me
- **Status Code:** 200



---

### authentication/Change Password

- **Status:** PASSED
- **Method:** POST
- **Path:** /api/auth/password/change
- **Status Code:** 200



---

### authentication/Refresh Token

- **Status:** SKIPPED
- **Method:** undefined
- **Path:** undefined
- **Status Code:** N/A

- **Reason:** Requires refresh token from login response

---

### authentication/Request Password Reset

- **Status:** PASSED
- **Method:** POST
- **Path:** /api/auth/password/reset-request
- **Status Code:** 200



---

### authentication/Logout

- **Status:** PASSED
- **Method:** POST
- **Path:** /api/auth/logout
- **Status Code:** 200



---

### users/Search Users

- **Status:** PASSED
- **Method:** GET
- **Path:** /api/users/search?q=test
- **Status Code:** 200



---

### users/Get User Profile

- **Status:** PASSED
- **Method:** GET
- **Path:** /api/users/hehe_beka
- **Status Code:** 200



---

### users/Update Profile

- **Status:** PASSED
- **Method:** PATCH
- **Path:** /api/users/profile
- **Status Code:** 200



---

### users/Get User Stats

- **Status:** SKIPPED
- **Method:** undefined
- **Path:** undefined
- **Status Code:** N/A

- **Reason:** Stats endpoint not yet implemented

---

### chats/Get All Chats

- **Status:** PASSED
- **Method:** GET
- **Path:** /api/chats
- **Status Code:** 200



---

### chats/Get Unread Count

- **Status:** PASSED
- **Method:** GET
- **Path:** /api/chats/unread/count
- **Status Code:** 200



---

### chats/Search Chats

- **Status:** PASSED
- **Method:** GET
- **Path:** /api/chats/search?q=test
- **Status Code:** 200



---

### messages/Get Starred Messages

- **Status:** PASSED
- **Method:** GET
- **Path:** /api/messages/starred
- **Status Code:** 200



---

### stories/Get All Stories

- **Status:** PASSED
- **Method:** GET
- **Path:** /api/stories
- **Status Code:** 200



---

### stories/Get Friends Stories

- **Status:** PASSED
- **Method:** GET
- **Path:** /api/stories/friends
- **Status Code:** 200



---

### communities/Get All Communities

- **Status:** PASSED
- **Method:** GET
- **Path:** /api/communities
- **Status Code:** 200



---

### communities/Get My Communities

- **Status:** PASSED
- **Method:** GET
- **Path:** /api/communities/my
- **Status Code:** 200



---

### communities/Discover Communities

- **Status:** PASSED
- **Method:** GET
- **Path:** /api/communities/discover
- **Status Code:** 200



---

### location/Get Location Settings

- **Status:** PASSED
- **Method:** GET
- **Path:** /api/location/settings
- **Status Code:** 200



---

### location/Update Location

- **Status:** PASSED
- **Method:** POST
- **Path:** /api/location/update
- **Status Code:** 200



---

### posts/Get User Posts

- **Status:** PASSED
- **Method:** GET
- **Path:** /api/posts/hehe_beka
- **Status Code:** 200



---

### posts/Create Post

- **Status:** PASSED
- **Method:** POST
- **Path:** /api/posts
- **Status Code:** 200



---

### posts/Like Post

- **Status:** PASSED
- **Method:** POST
- **Path:** /api/posts/696d191603b5cd5ac46a39cb/like
- **Status Code:** 200



---

### posts/Archive Post

- **Status:** PASSED
- **Method:** PATCH
- **Path:** /api/posts/696d191603b5cd5ac46a39cb/archive
- **Status Code:** 200



---

### posts/Delete Post

- **Status:** PASSED
- **Method:** DELETE
- **Path:** /api/posts/696d191603b5cd5ac46a39cb
- **Status Code:** 200



---

### friends/Get Friends List

- **Status:** PASSED
- **Method:** GET
- **Path:** /api/friends
- **Status Code:** 200



---

### friends/Get Friend Requests

- **Status:** PASSED
- **Method:** GET
- **Path:** /api/friends/requests
- **Status Code:** 200



---

### friends/Send Friend Request

- **Status:** PASSED
- **Method:** POST
- **Path:** /api/friends/request
- **Status Code:** 400



---

### groups/Get User Groups

- **Status:** PASSED
- **Method:** GET
- **Path:** /api/groups
- **Status Code:** 200



---

### groups/Create Group

- **Status:** PASSED
- **Method:** POST
- **Path:** /api/groups
- **Status Code:** 200



---

### groups/Get Group Details

- **Status:** PASSED
- **Method:** GET
- **Path:** /api/groups/696d191703b5cd5ac46a39f3
- **Status Code:** 200



---

### groups/Get Group Messages

- **Status:** PASSED
- **Method:** GET
- **Path:** /api/groups/696d191703b5cd5ac46a39f3/messages
- **Status Code:** 200



---

### system/Health Check

- **Status:** PASSED
- **Method:** GET
- **Path:** /health
- **Status Code:** 200



---

### system/API Info

- **Status:** PASSED
- **Method:** GET
- **Path:** /api
- **Status Code:** 200




## 🎯 Recommendations

✅ All tests passed successfully!


### Skipped Tests to Review
- **authentication/Refresh Token**: Requires refresh token from login response
- **users/Get User Stats**: Stats endpoint not yet implemented


---
*End of Report*
