#!/bin/bash

# Complete API Testing - All 113 Endpoints
# Systematic testing of every endpoint

API_BASE="http://localhost:4000/api"
LOG_FILE="complete-test-results.log"

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

# Counters
TOTAL=0
PASSED=0
FAILED=0
SKIPPED=0

# Clear log
> $LOG_FILE

log() {
    echo "$1" | tee -a $LOG_FILE
}

test_endpoint() {
    local method=$1
    local endpoint=$2
    local data=$3
    local token=$4
    local description=$5
    local skip=${6:-false}
    
    TOTAL=$((TOTAL + 1))
    
    if [ "$skip" = "true" ]; then
        echo -e "[$TOTAL] ${CYAN}⏭️  SKIPPED${NC}: $description"
        log "[$TOTAL] SKIPPED: $description"
        SKIPPED=$((SKIPPED + 1))
        return
    fi
    
    echo -n "[$TOTAL] $description... "
    log "[$TOTAL] $method $endpoint - $description"
    
    if [ -z "$token" ]; then
        response=$(curl -s -X $method "$API_BASE$endpoint" \
            -H "Content-Type: application/json" \
            -d "$data" \
            -w "\n%{http_code}")
    else
        response=$(curl -s -X $method "$API_BASE$endpoint" \
            -H "Content-Type: application/json" \
            -H "Authorization: Bearer $token" \
            -d "$data" \
            -w "\n%{http_code}")
    fi
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')
    
    log "Response Code: $http_code"
    log "Response: $(echo "$body" | head -c 200)"
    log "---"
    
    if [ "$http_code" -ge 200 ] && [ "$http_code" -lt 300 ]; then
        echo -e "${GREEN}✅${NC}"
        PASSED=$((PASSED + 1))
    else
        echo -e "${RED}❌ ($http_code)${NC}"
        FAILED=$((FAILED + 1))
    fi
}

echo "========================================="
echo "  COMPLETE API TEST - ALL 113 ENDPOINTS"
echo "========================================="
echo ""

# Login
log "=== AUTHENTICATION ==="
TOKEN1=$(curl -s -X POST "$API_BASE/auth/login" -H "Content-Type: application/json" -d '{"email":"bekajames@gmail.com","password":"Apply@2021"}' | jq -r '.data.token')
TOKEN2=$(curl -s -X POST "$API_BASE/auth/login" -H "Content-Type: application/json" -d '{"email":"blackaevin@gmail.com","password":"Apply@2021"}' | jq -r '.data.token')

if [ "$TOKEN1" = "null" ] || [ -z "$TOKEN1" ]; then
    echo -e "${RED}Failed to get tokens${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Tokens obtained${NC}"
echo ""

# Get user IDs
USER1_ID=$(curl -s -X GET "$API_BASE/auth/me" -H "Authorization: Bearer $TOKEN1" | jq -r '.data.user._id // .data.user.id')
USER2_ID=$(curl -s -X GET "$API_BASE/auth/me" -H "Authorization: Bearer $TOKEN2" | jq -r '.data.user._id // .data.user.id')

echo "User 1 ID: $USER1_ID"
echo "User 2 ID: $USER2_ID"
echo ""

# ==========================================
# AUTHENTICATION (10 endpoints)
# ==========================================
echo -e "${BLUE}=== AUTHENTICATION (10) ===${NC}"
test_endpoint "POST" "/auth/login" '{"email":"bekajames@gmail.com","password":"Apply@2021"}' "" "Login"
test_endpoint "GET" "/auth/me" "" "$TOKEN1" "Get current user"
test_endpoint "POST" "/auth/logout" "" "$TOKEN1" "Logout"
test_endpoint "POST" "/auth/refresh" '{"refreshToken":"dummy"}' "" "Refresh token" 
test_endpoint "POST" "/auth/password/reset-request" '{"email":"bekajames@gmail.com"}' "" "Password reset request"
test_endpoint "POST" "/auth/password/change" '{"currentPassword":"Apply@2021","newPassword":"Apply@2021"}' "$TOKEN1" "Change password"
test_endpoint "POST" "/auth/verify/resend" "" "$TOKEN1" "Resend verification"
test_endpoint "GET" "/auth/verify/dummy-token" "" "" "Verify email token"
test_endpoint "POST" "/auth/register" '{"email":"newuser@test.com","password":"Test@1234","name":"New User","handle":"new_user_test","dateOfBirth":"1990-01-01"}' "" "Register"
test_endpoint "POST" "/auth/password/reset" '{"token":"dummy","newPassword":"Test@1234"}' "" "Reset password"

# ==========================================
# USER PROFILE (14 endpoints)
# ==========================================
echo -e "${BLUE}=== USER PROFILE (14) ===${NC}"
test_endpoint "GET" "/users/search?q=aevin" "" "$TOKEN1" "Search users"
test_endpoint "GET" "/users/yo_aevin" "" "$TOKEN1" "Get user by handle"
test_endpoint "GET" "/users/hehe_beka" "" "$TOKEN1" "Get own profile"
test_endpoint "PATCH" "/users/profile" '{"bio":"Updated bio"}' "$TOKEN1" "Update profile"
test_endpoint "PATCH" "/users/settings" '{"privacySettings":{"profileVisibility":"public"}}' "$TOKEN1" "Update settings"
test_endpoint "GET" "/users/$USER2_ID/stats" "" "$TOKEN1" "Get user stats"
test_endpoint "POST" "/users/$USER2_ID/follow" "" "$TOKEN1" "Follow user"
test_endpoint "DELETE" "/users/$USER2_ID/follow" "" "$TOKEN1" "Unfollow user"
test_endpoint "GET" "/users/$USER2_ID/followers" "" "$TOKEN1" "Get followers"
test_endpoint "GET" "/users/$USER2_ID/following" "" "$TOKEN1" "Get following"
test_endpoint "POST" "/users/$USER2_ID/block" "" "$TOKEN1" "Block user"
test_endpoint "DELETE" "/users/$USER2_ID/block" "" "$TOKEN1" "Unblock user"
test_endpoint "POST" "/users/deactivate" "" "$TOKEN1" "Deactivate account" true
test_endpoint "DELETE" "/users/account" "" "$TOKEN1" "Delete account" true

# ==========================================
# FRIENDS (5 endpoints)
# ==========================================
echo -e "${BLUE}=== FRIENDS (5) ===${NC}"
test_endpoint "GET" "/friends" "" "$TOKEN1" "Get friends"
test_endpoint "GET" "/friends/requests" "" "$TOKEN1" "Get friend requests"
test_endpoint "POST" "/friends/request" '{"to":"yo_aevin"}' "$TOKEN1" "Send friend request"
test_endpoint "POST" "/friends/accept" '{"from":"hehe_beka"}' "$TOKEN2" "Accept friend request"
test_endpoint "POST" "/friends/reject" '{"from":"test_user"}' "$TOKEN1" "Reject friend request"

# ==========================================
# CHATS (14 endpoints)
# ==========================================
echo -e "${BLUE}=== CHATS (14) ===${NC}"
test_endpoint "GET" "/chats" "" "$TOKEN1" "Get chats"
test_endpoint "GET" "/chats/search?q=test" "" "$TOKEN1" "Search chats"
test_endpoint "GET" "/chats/unread/count" "" "$TOKEN1" "Get unread count"

# Create chat
CHAT_RESPONSE=$(curl -s -X POST "$API_BASE/chats/individual" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN1" \
    -d '{"participantHandle":"yo_aevin"}')
CHAT_ID=$(echo "$CHAT_RESPONSE" | jq -r '.data.chat._id // .data.chat.id // empty')

test_endpoint "POST" "/chats/individual" '{"participantHandle":"yo_aevin"}' "$TOKEN1" "Create individual chat"
test_endpoint "POST" "/chats/group" '{"name":"Test Group","participants":["'$USER2_ID'"]}' "$TOKEN1" "Create group chat"

if [ ! -z "$CHAT_ID" ] && [ "$CHAT_ID" != "null" ]; then
    test_endpoint "GET" "/chats/$CHAT_ID" "" "$TOKEN1" "Get chat by ID"
    test_endpoint "PATCH" "/chats/$CHAT_ID" '{"name":"Updated Chat"}' "$TOKEN1" "Update chat"
    test_endpoint "POST" "/chats/$CHAT_ID/participants" '{"userIds":["'$USER2_ID'"]}' "$TOKEN1" "Add participants"
    test_endpoint "DELETE" "/chats/$CHAT_ID/participants/$USER2_ID" "" "$TOKEN1" "Remove participant"
    test_endpoint "POST" "/chats/$CHAT_ID/mute" "" "$TOKEN1" "Mute chat"
    test_endpoint "DELETE" "/chats/$CHAT_ID/mute" "" "$TOKEN1" "Unmute chat"
    test_endpoint "POST" "/chats/$CHAT_ID/archive" "" "$TOKEN1" "Archive chat"
    test_endpoint "POST" "/chats/$CHAT_ID/read" "" "$TOKEN1" "Mark as read"
    test_endpoint "DELETE" "/chats/$CHAT_ID" "" "$TOKEN1" "Delete chat"
else
    echo "⚠️  Skipping chat-dependent tests (no chat ID)"
    SKIPPED=$((SKIPPED + 8))
fi

# ==========================================
# MESSAGES (13 endpoints)
# ==========================================
echo -e "${BLUE}=== MESSAGES (13) ===${NC}"
test_endpoint "GET" "/messages/starred" "" "$TOKEN1" "Get starred messages"

if [ ! -z "$CHAT_ID" ] && [ "$CHAT_ID" != "null" ]; then
    test_endpoint "POST" "/messages" '{"chatId":"'$CHAT_ID'","content":"Test message"}' "$TOKEN1" "Send message"
    test_endpoint "GET" "/messages/$CHAT_ID" "" "$TOKEN1" "Get messages"
    test_endpoint "GET" "/messages/$CHAT_ID/search?q=test" "" "$TOKEN1" "Search messages"
    test_endpoint "GET" "/messages/$CHAT_ID/media" "" "$TOKEN1" "Get media messages"
    
    # Get message ID
    MSG_RESPONSE=$(curl -s -X GET "$API_BASE/messages/$CHAT_ID" -H "Authorization: Bearer $TOKEN1")
    MSG_ID=$(echo "$MSG_RESPONSE" | jq -r '.data[0]._id // .data[0].id // empty')
    
    if [ ! -z "$MSG_ID" ] && [ "$MSG_ID" != "null" ]; then
        test_endpoint "PATCH" "/messages/$MSG_ID" '{"content":"Updated"}' "$TOKEN1" "Edit message"
        test_endpoint "POST" "/messages/$MSG_ID/react" '{"emoji":"👍"}' "$TOKEN2" "React to message"
        test_endpoint "DELETE" "/messages/$MSG_ID/react" "" "$TOKEN2" "Remove reaction"
        test_endpoint "POST" "/messages/$MSG_ID/read" "" "$TOKEN2" "Mark message read"
        test_endpoint "POST" "/messages/$MSG_ID/pin" "" "$TOKEN1" "Pin message"
        test_endpoint "DELETE" "/messages/$MSG_ID/pin" "" "$TOKEN1" "Unpin message"
        test_endpoint "POST" "/messages/$MSG_ID/star" "" "$TOKEN1" "Star message"
        test_endpoint "DELETE" "/messages/$MSG_ID" "" "$TOKEN1" "Delete message"
    else
        echo "⚠️  Skipping message-dependent tests"
        SKIPPED=$((SKIPPED + 8))
    fi
else
    echo "⚠️  Skipping message tests (no chat)"
    SKIPPED=$((SKIPPED + 12))
fi

# ==========================================
# STORIES (13 endpoints)
# ==========================================
echo -e "${BLUE}=== STORIES (13) ===${NC}"
test_endpoint "GET" "/stories" "" "$TOKEN1" "Get all stories"
test_endpoint "GET" "/stories/friends" "" "$TOKEN1" "Get friends stories"
test_endpoint "GET" "/stories/user/hehe_beka" "" "$TOKEN1" "Get user stories"

# Create story
STORY_DATA='{"type":"image","mediaUrl":"https://picsum.photos/400/600","caption":"Test","visibility":"public"}'
STORY_RESPONSE=$(curl -s -X POST "$API_BASE/stories" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN1" \
    -d "$STORY_DATA")
STORY_ID=$(echo "$STORY_RESPONSE" | jq -r '.data.story._id // .data.story.id // empty')

test_endpoint "POST" "/stories" "$STORY_DATA" "$TOKEN1" "Create story"

if [ ! -z "$STORY_ID" ] && [ "$STORY_ID" != "null" ]; then
    test_endpoint "GET" "/stories/$STORY_ID" "" "$TOKEN2" "Get story by ID"
    test_endpoint "POST" "/stories/$STORY_ID/like" "" "$TOKEN2" "Like story"
    test_endpoint "DELETE" "/stories/$STORY_ID/like" "" "$TOKEN2" "Unlike story"
    test_endpoint "POST" "/stories/$STORY_ID/reply" '{"text":"Nice!"}' "$TOKEN2" "Reply to story"
    test_endpoint "POST" "/stories/$STORY_ID/share" "" "$TOKEN2" "Share story"
    test_endpoint "GET" "/stories/$STORY_ID/views" "" "$TOKEN1" "Get story views"
    test_endpoint "GET" "/stories/$STORY_ID/stats" "" "$TOKEN1" "Get story stats"
    test_endpoint "POST" "/stories/$STORY_ID/archive" "" "$TOKEN1" "Archive story"
    test_endpoint "DELETE" "/stories/$STORY_ID" "" "$TOKEN1" "Delete story"
else
    echo "⚠️  Skipping story-dependent tests"
    SKIPPED=$((SKIPPED + 9))
fi

# ==========================================
# POSTS (9 endpoints)
# ==========================================
echo -e "${BLUE}=== POSTS (9) ===${NC}"
test_endpoint "GET" "/posts/feed" "" "$TOKEN1" "Get posts feed"
test_endpoint "GET" "/posts/hehe_beka" "" "$TOKEN1" "Get user posts"

# Create post
POST_DATA='{"content":"Test post","privacy":"public"}'
POST_RESPONSE=$(curl -s -X POST "$API_BASE/posts" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN1" \
    -d "$POST_DATA")
POST_ID=$(echo "$POST_RESPONSE" | jq -r '.data.post._id // .data.post.id // empty')

test_endpoint "POST" "/posts" "$POST_DATA" "$TOKEN1" "Create post"

if [ ! -z "$POST_ID" ] && [ "$POST_ID" != "null" ]; then
    test_endpoint "POST" "/posts/$POST_ID/like" "" "$TOKEN2" "Like post"
    test_endpoint "POST" "/posts/$POST_ID/comments" '{"content":"Great!"}' "$TOKEN2" "Add comment"
    test_endpoint "GET" "/posts/$POST_ID/comments" "" "$TOKEN1" "Get comments"
    
    # Get comment ID
    COMMENT_RESPONSE=$(curl -s -X GET "$API_BASE/posts/$POST_ID/comments" -H "Authorization: Bearer $TOKEN1")
    COMMENT_ID=$(echo "$COMMENT_RESPONSE" | jq -r '.data.comments[0]._id // .data.comments[0].id // empty')
    
    if [ ! -z "$COMMENT_ID" ] && [ "$COMMENT_ID" != "null" ]; then
        test_endpoint "DELETE" "/posts/$POST_ID/comments/$COMMENT_ID" "" "$TOKEN2" "Delete comment"
    fi
    
    test_endpoint "PATCH" "/posts/$POST_ID/archive" "" "$TOKEN1" "Archive post"
    test_endpoint "DELETE" "/posts/$POST_ID" "" "$TOKEN1" "Delete post"
else
    echo "⚠️  Skipping post-dependent tests"
    SKIPPED=$((SKIPPED + 6))
fi

# ==========================================
# GROUPS (6 endpoints)
# ==========================================
echo -e "${BLUE}=== GROUPS (6) ===${NC}"
test_endpoint "GET" "/groups" "" "$TOKEN1" "Get groups"

GROUP_DATA='{"name":"Test Group","description":"Test","members":["yo_aevin"]}'
GROUP_RESPONSE=$(curl -s -X POST "$API_BASE/groups" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN1" \
    -d "$GROUP_DATA")
GROUP_ID=$(echo "$GROUP_RESPONSE" | jq -r '.data.group._id // .data.group.id // empty')

test_endpoint "POST" "/groups" "$GROUP_DATA" "$TOKEN1" "Create group"

if [ ! -z "$GROUP_ID" ] && [ "$GROUP_ID" != "null" ]; then
    test_endpoint "GET" "/groups/$GROUP_ID" "" "$TOKEN1" "Get group by ID"
    test_endpoint "POST" "/groups/$GROUP_ID/members" '{"handle":"yo_aevin"}' "$TOKEN1" "Add member"
    test_endpoint "GET" "/groups/$GROUP_ID/messages" "" "$TOKEN1" "Get group messages"
    test_endpoint "DELETE" "/groups/$GROUP_ID/members/yo_aevin" "" "$TOKEN1" "Remove member"
else
    echo "⚠️  Skipping group-dependent tests"
    SKIPPED=$((SKIPPED + 4))
fi

# ==========================================
# COMMUNITIES (9 endpoints)
# ==========================================
echo -e "${BLUE}=== COMMUNITIES (9) ===${NC}"
test_endpoint "GET" "/communities" "" "$TOKEN1" "Get communities"
test_endpoint "GET" "/communities/my" "" "$TOKEN1" "Get my communities"
test_endpoint "GET" "/communities/discover" "" "$TOKEN1" "Discover communities"

COMMUNITY_DATA='{"name":"Test Community","description":"Test","category":"technology","handle":"test_comm_'$RANDOM'"}'
COMMUNITY_RESPONSE=$(curl -s -X POST "$API_BASE/communities" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN1" \
    -d "$COMMUNITY_DATA")
COMMUNITY_ID=$(echo "$COMMUNITY_RESPONSE" | jq -r '.data.community._id // .data.community.id // .data._id // .data.id // empty')

test_endpoint "POST" "/communities" "$COMMUNITY_DATA" "$TOKEN1" "Create community"

if [ ! -z "$COMMUNITY_ID" ] && [ "$COMMUNITY_ID" != "null" ]; then
    test_endpoint "GET" "/communities/$COMMUNITY_ID" "" "$TOKEN1" "Get community by ID"
    test_endpoint "PATCH" "/communities/$COMMUNITY_ID" '{"description":"Updated"}' "$TOKEN1" "Update community"
    test_endpoint "POST" "/communities/$COMMUNITY_ID/join" "" "$TOKEN2" "Join community"
    test_endpoint "POST" "/communities/$COMMUNITY_ID/leave" "" "$TOKEN2" "Leave community"
    test_endpoint "DELETE" "/communities/$COMMUNITY_ID" "" "$TOKEN1" "Delete community"
else
    echo "⚠️  Skipping community-dependent tests"
    SKIPPED=$((SKIPPED + 5))
fi

# ==========================================
# VLOGS (6 endpoints)
# ==========================================
echo -e "${BLUE}=== VLOGS (6) ===${NC}"
test_endpoint "GET" "/vlogs/discover" "" "$TOKEN1" "Discover vlogs"

VLOG_DATA='{"title":"Test Vlog","description":"Test","videoUrl":"https://example.com/video.mp4","thumbnail":"https://picsum.photos/400/300"}'
VLOG_RESPONSE=$(curl -s -X POST "$API_BASE/vlogs" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN1" \
    -d "$VLOG_DATA")
VLOG_ID=$(echo "$VLOG_RESPONSE" | jq -r '.vlog._id // .vlog.id // empty')

test_endpoint "POST" "/vlogs" "$VLOG_DATA" "$TOKEN1" "Create vlog"

if [ ! -z "$VLOG_ID" ] && [ "$VLOG_ID" != "null" ]; then
    test_endpoint "GET" "/vlogs/$VLOG_ID" "" "$TOKEN1" "Get vlog by ID"
    test_endpoint "GET" "/vlogs/my-vlogs/hehe_beka" "" "$TOKEN1" "Get my vlogs"
    test_endpoint "POST" "/vlogs/$VLOG_ID/like" "" "$TOKEN2" "Like vlog"
    test_endpoint "DELETE" "/vlogs/$VLOG_ID" "" "$TOKEN1" "Delete vlog"
else
    echo "⚠️  Skipping vlog-dependent tests"
    SKIPPED=$((SKIPPED + 4))
fi

# ==========================================
# LOCATION (11 endpoints)
# ==========================================
echo -e "${BLUE}=== LOCATION (11) ===${NC}"
test_endpoint "POST" "/location/update" '{"coordinates":{"latitude":40.7128,"longitude":-74.0060},"accuracy":10}' "$TOKEN1" "Update location"
test_endpoint "GET" "/location/nearby-users" "" "$TOKEN1" "Get nearby users"
test_endpoint "GET" "/location/map-data" "" "$TOKEN1" "Get map data"
test_endpoint "GET" "/location/nearby-communities" "" "$TOKEN1" "Get nearby communities"
test_endpoint "GET" "/location/nearby-events" "" "$TOKEN1" "Get nearby events"
test_endpoint "PUT" "/location/privacy" '{"shareLocation":true}' "$TOKEN1" "Update location privacy"
test_endpoint "GET" "/location/history" "" "$TOKEN1" "Get location history"
test_endpoint "DELETE" "/location/history" "" "$TOKEN1" "Delete location history"
test_endpoint "GET" "/location/settings" "" "$TOKEN1" "Get location settings"
test_endpoint "GET" "/location/reverse?lat=40.7128&lon=-74.0060" "" "$TOKEN1" "Reverse geocode"
test_endpoint "GET" "/location/search?q=New+York" "" "$TOKEN1" "Search locations"

# ==========================================
# DASHBOARD (3 endpoints)
# ==========================================
echo -e "${BLUE}=== DASHBOARD (3) ===${NC}"
test_endpoint "GET" "/online-users" "" "$TOKEN1" "Get online users"
test_endpoint "GET" "/voice-channels" "" "$TOKEN1" "Get voice channels"
test_endpoint "GET" "/trending-posts" "" "$TOKEN1" "Get trending posts"

# ==========================================
# SUMMARY
# ==========================================
echo ""
echo "========================================="
echo "  FINAL TEST SUMMARY"
echo "========================================="
echo "Total Tests: $TOTAL"
echo -e "${GREEN}Passed: $PASSED${NC}"
echo -e "${RED}Failed: $FAILED${NC}"
echo -e "${CYAN}Skipped: $SKIPPED${NC}"
TESTED=$((TOTAL - SKIPPED))
SUCCESS_RATE=$(awk "BEGIN {printf \"%.1f\", ($PASSED/$TESTED)*100}")
echo "Success Rate: $SUCCESS_RATE% (of tested endpoints)"
echo ""
echo "Detailed log: $LOG_FILE"

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}🎉 ALL TESTED ENDPOINTS PASSED!${NC}"
else
    echo -e "${YELLOW}⚠️  Some tests failed. Check log for details.${NC}"
fi

# Save summary
cat > complete-test-summary.json <<EOF
{
  "timestamp": "$(date -Iseconds)",
  "total": $TOTAL,
  "passed": $PASSED,
  "failed": $FAILED,
  "skipped": $SKIPPED,
  "tested": $TESTED,
  "success_rate": "$SUCCESS_RATE%"
}
EOF
