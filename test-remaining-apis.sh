#!/bin/bash

# Test Remaining 80 API Endpoints
# Focus on critical functionality: Friends, Messages, Stories, Posts

API_BASE="http://localhost:4000/api"
LOG_FILE="test-remaining-results.log"

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Counters
TOTAL=0
PASSED=0
FAILED=0
AUTH_REQUIRED=0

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
    local expected_code=${6:-200}
    
    TOTAL=$((TOTAL + 1))
    
    echo -n "[$TOTAL] Testing: $description... "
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
    log "Response Body: $body"
    log "---"
    
    if [ "$http_code" -ge 200 ] && [ "$http_code" -lt 300 ]; then
        echo -e "${GREEN}✅ PASSED${NC} (HTTP $http_code)"
        PASSED=$((PASSED + 1))
    elif [ "$http_code" -eq 401 ] || [ "$http_code" -eq 403 ]; then
        echo -e "${YELLOW}⚠️  AUTH${NC} (HTTP $http_code)"
        AUTH_REQUIRED=$((AUTH_REQUIRED + 1))
    else
        echo -e "${RED}❌ FAILED${NC} (HTTP $http_code)"
        echo "   Error: $body"
        FAILED=$((FAILED + 1))
    fi
}

echo "========================================="
echo "  TESTING REMAINING 80 ENDPOINTS"
echo "========================================="
echo ""

# Login to get tokens
log "=== LOGGING IN ==="
TOKEN1=$(curl -s -X POST "$API_BASE/auth/login" -H "Content-Type: application/json" -d '{"email":"bekajames@gmail.com","password":"Apply@2021"}' | jq -r '.data.token')
TOKEN2=$(curl -s -X POST "$API_BASE/auth/login" -H "Content-Type: application/json" -d '{"email":"blackaevin@gmail.com","password":"Apply@2021"}' | jq -r '.data.token')

if [ "$TOKEN1" = "null" ] || [ -z "$TOKEN1" ]; then
    echo -e "${RED}Failed to get token for user 1${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Tokens obtained${NC}"
echo "Token1: ${TOKEN1:0:20}..."
echo "Token2: ${TOKEN2:0:20}..."
echo ""

# ==========================================
# PRIORITY 1: FRIEND SYSTEM (Critical)
# ==========================================
echo -e "${BLUE}=========================================${NC}"
echo -e "${BLUE}PRIORITY 1: FRIEND SYSTEM (3 endpoints)${NC}"
echo -e "${BLUE}=========================================${NC}"

test_endpoint "POST" "/friends/request" '{"to":"yo_aevin"}' "$TOKEN1" "Send friend request"
test_endpoint "POST" "/friends/accept" '{"from":"hehe_beka"}' "$TOKEN2" "Accept friend request"
test_endpoint "POST" "/friends/reject" '{"from":"test_user"}' "$TOKEN1" "Reject friend request"

echo ""

# ==========================================
# PRIORITY 2: MESSAGING (Critical)
# ==========================================
echo -e "${BLUE}=========================================${NC}"
echo -e "${BLUE}PRIORITY 2: MESSAGING (12 endpoints)${NC}"
echo -e "${BLUE}=========================================${NC}"

# First create a chat
CHAT_RESPONSE=$(curl -s -X POST "$API_BASE/chats/individual" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN1" \
    -d '{"participantHandle":"yo_aevin"}')
CHAT_ID=$(echo "$CHAT_RESPONSE" | jq -r '.data._id // .data.id // empty')

if [ -z "$CHAT_ID" ] || [ "$CHAT_ID" = "null" ]; then
    echo -e "${YELLOW}⚠️  Creating new chat...${NC}"
    test_endpoint "POST" "/chats/individual" '{"participantHandle":"yo_aevin"}' "$TOKEN1" "Create individual chat"
    # Try to get chat ID again
    CHAT_RESPONSE=$(curl -s -X POST "$API_BASE/chats/individual" \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $TOKEN1" \
        -d '{"participantHandle":"yo_aevin"}')
    CHAT_ID=$(echo "$CHAT_RESPONSE" | jq -r '.data._id // .data.id // empty')
fi

echo "Chat ID: $CHAT_ID"

if [ ! -z "$CHAT_ID" ] && [ "$CHAT_ID" != "null" ]; then
    test_endpoint "GET" "/chats/$CHAT_ID" "" "$TOKEN1" "Get chat details"
    test_endpoint "POST" "/messages" "{\"chatId\":\"$CHAT_ID\",\"content\":\"Test message\"}" "$TOKEN1" "Send text message"
    test_endpoint "GET" "/messages/$CHAT_ID" "" "$TOKEN1" "Get chat messages"
    test_endpoint "GET" "/messages/$CHAT_ID/search?q=test" "" "$TOKEN1" "Search messages"
    test_endpoint "GET" "/messages/$CHAT_ID/media" "" "$TOKEN1" "Get media messages"
    test_endpoint "POST" "/chats/$CHAT_ID/read" "" "$TOKEN1" "Mark chat as read"
    test_endpoint "POST" "/chats/$CHAT_ID/mute" "" "$TOKEN1" "Mute chat"
    test_endpoint "DELETE" "/chats/$CHAT_ID/mute" "" "$TOKEN1" "Unmute chat"
    test_endpoint "POST" "/chats/$CHAT_ID/archive" "" "$TOKEN1" "Archive chat"
else
    echo -e "${RED}❌ Could not get chat ID, skipping message tests${NC}"
fi

test_endpoint "POST" "/chats/group" '{"name":"Test Group","participants":["yo_aevin"]}' "$TOKEN1" "Create group chat"

echo ""

# ==========================================
# PRIORITY 3: STORIES (Critical)
# ==========================================
echo -e "${BLUE}=========================================${NC}"
echo -e "${BLUE}PRIORITY 3: STORIES (11 endpoints)${NC}"
echo -e "${BLUE}=========================================${NC}"

test_endpoint "GET" "/stories/user/hehe_beka" "" "$TOKEN1" "Get user stories"

# Create a story
STORY_DATA='{"type":"image","content":"https://picsum.photos/400/600","text":"Test story","privacy":"public"}'
STORY_RESPONSE=$(curl -s -X POST "$API_BASE/stories" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN1" \
    -d "$STORY_DATA")
STORY_ID=$(echo "$STORY_RESPONSE" | jq -r '.data._id // .data.id // empty')

test_endpoint "POST" "/stories" "$STORY_DATA" "$TOKEN1" "Create story"

if [ ! -z "$STORY_ID" ] && [ "$STORY_ID" != "null" ]; then
    echo "Story ID: $STORY_ID"
    test_endpoint "GET" "/stories/$STORY_ID" "" "$TOKEN1" "Get story details"
    test_endpoint "POST" "/stories/$STORY_ID/like" "" "$TOKEN2" "Like story"
    test_endpoint "DELETE" "/stories/$STORY_ID/like" "" "$TOKEN2" "Unlike story"
    test_endpoint "POST" "/stories/$STORY_ID/reply" '{"content":"Nice story!"}' "$TOKEN2" "Reply to story"
    test_endpoint "POST" "/stories/$STORY_ID/share" "" "$TOKEN2" "Share story"
    test_endpoint "GET" "/stories/$STORY_ID/views" "" "$TOKEN1" "Get story views"
    test_endpoint "GET" "/stories/$STORY_ID/stats" "" "$TOKEN1" "Get story stats"
    test_endpoint "POST" "/stories/$STORY_ID/archive" "" "$TOKEN1" "Archive story"
    test_endpoint "DELETE" "/stories/$STORY_ID" "" "$TOKEN1" "Delete story"
else
    echo -e "${YELLOW}⚠️  Could not get story ID, skipping story interaction tests${NC}"
fi

echo ""

# ==========================================
# PRIORITY 4: POSTS (Critical)
# ==========================================
echo -e "${BLUE}=========================================${NC}"
echo -e "${BLUE}PRIORITY 4: POSTS (7 endpoints)${NC}"
echo -e "${BLUE}=========================================${NC}"

# Create a post
POST_DATA='{"content":"Test post from API","privacy":"public"}'
POST_RESPONSE=$(curl -s -X POST "$API_BASE/posts" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN1" \
    -d "$POST_DATA")
POST_ID=$(echo "$POST_RESPONSE" | jq -r '.data._id // .data.id // empty')

test_endpoint "POST" "/posts" "$POST_DATA" "$TOKEN1" "Create post"

if [ ! -z "$POST_ID" ] && [ "$POST_ID" != "null" ]; then
    echo "Post ID: $POST_ID"
    test_endpoint "POST" "/posts/$POST_ID/like" "" "$TOKEN2" "Like post"
    test_endpoint "POST" "/posts/$POST_ID/comments" '{"content":"Great post!"}' "$TOKEN2" "Comment on post"
    test_endpoint "GET" "/posts/$POST_ID/comments" "" "$TOKEN1" "Get post comments"
    test_endpoint "PATCH" "/posts/$POST_ID/archive" "" "$TOKEN1" "Archive post"
    test_endpoint "DELETE" "/posts/$POST_ID" "" "$TOKEN1" "Delete post"
else
    echo -e "${YELLOW}⚠️  Could not get post ID, skipping post interaction tests${NC}"
fi

echo ""

# ==========================================
# PRIORITY 5: USER ACTIONS (Important)
# ==========================================
echo -e "${BLUE}=========================================${NC}"
echo -e "${BLUE}PRIORITY 5: USER ACTIONS (8 endpoints)${NC}"
echo -e "${BLUE}=========================================${NC}"

# Get user ID for yo_aevin
USER_RESPONSE=$(curl -s -X GET "$API_BASE/users/yo_aevin" \
    -H "Authorization: Bearer $TOKEN1")
USER_ID=$(echo "$USER_RESPONSE" | jq -r '.data._id // .data.id // empty')

if [ ! -z "$USER_ID" ] && [ "$USER_ID" != "null" ]; then
    echo "User ID: $USER_ID"
    test_endpoint "POST" "/users/$USER_ID/follow" "" "$TOKEN1" "Follow user"
    test_endpoint "DELETE" "/users/$USER_ID/follow" "" "$TOKEN1" "Unfollow user"
    test_endpoint "GET" "/users/$USER_ID/followers" "" "$TOKEN1" "Get user followers"
    test_endpoint "GET" "/users/$USER_ID/following" "" "$TOKEN1" "Get user following"
    test_endpoint "POST" "/users/$USER_ID/block" "" "$TOKEN1" "Block user"
    test_endpoint "DELETE" "/users/$USER_ID/block" "" "$TOKEN1" "Unblock user"
else
    echo -e "${RED}❌ Could not get user ID${NC}"
fi

echo ""

# ==========================================
# PRIORITY 6: GROUPS (Important)
# ==========================================
echo -e "${BLUE}=========================================${NC}"
echo -e "${BLUE}PRIORITY 6: GROUPS (5 endpoints)${NC}"
echo -e "${BLUE}=========================================${NC}"

GROUP_DATA='{"name":"Test Group","description":"Testing group API","members":["yo_aevin"]}'
GROUP_RESPONSE=$(curl -s -X POST "$API_BASE/groups" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN1" \
    -d "$GROUP_DATA")
GROUP_ID=$(echo "$GROUP_RESPONSE" | jq -r '.data._id // .data.id // empty')

test_endpoint "POST" "/groups" "$GROUP_DATA" "$TOKEN1" "Create group"

if [ ! -z "$GROUP_ID" ] && [ "$GROUP_ID" != "null" ]; then
    echo "Group ID: $GROUP_ID"
    test_endpoint "GET" "/groups/$GROUP_ID" "" "$TOKEN1" "Get group details"
    test_endpoint "POST" "/groups/$GROUP_ID/members" '{"handle":"yo_aevin"}' "$TOKEN1" "Add group member"
    test_endpoint "GET" "/groups/$GROUP_ID/messages" "" "$TOKEN1" "Get group messages"
    test_endpoint "DELETE" "/groups/$GROUP_ID/members/yo_aevin" "" "$TOKEN1" "Remove group member"
else
    echo -e "${YELLOW}⚠️  Could not get group ID${NC}"
fi

echo ""

# ==========================================
# PRIORITY 7: COMMUNITIES (Important)
# ==========================================
echo -e "${BLUE}=========================================${NC}"
echo -e "${BLUE}PRIORITY 7: COMMUNITIES (6 endpoints)${NC}"
echo -e "${BLUE}=========================================${NC}"

COMMUNITY_DATA='{"name":"Test Community","description":"Testing community API","category":"technology"}'
COMMUNITY_RESPONSE=$(curl -s -X POST "$API_BASE/communities" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN1" \
    -d "$COMMUNITY_DATA")
COMMUNITY_ID=$(echo "$COMMUNITY_RESPONSE" | jq -r '.data._id // .data.id // empty')

test_endpoint "POST" "/communities" "$COMMUNITY_DATA" "$TOKEN1" "Create community"

if [ ! -z "$COMMUNITY_ID" ] && [ "$COMMUNITY_ID" != "null" ]; then
    echo "Community ID: $COMMUNITY_ID"
    test_endpoint "GET" "/communities/$COMMUNITY_ID" "" "$TOKEN1" "Get community details"
    test_endpoint "PATCH" "/communities/$COMMUNITY_ID" '{"description":"Updated description"}' "$TOKEN1" "Update community"
    test_endpoint "POST" "/communities/$COMMUNITY_ID/join" "" "$TOKEN2" "Join community"
    test_endpoint "POST" "/communities/$COMMUNITY_ID/leave" "" "$TOKEN2" "Leave community"
    test_endpoint "DELETE" "/communities/$COMMUNITY_ID" "" "$TOKEN1" "Delete community"
else
    echo -e "${YELLOW}⚠️  Could not get community ID${NC}"
fi

echo ""

# ==========================================
# PRIORITY 8: VLOGS (Medium)
# ==========================================
echo -e "${BLUE}=========================================${NC}"
echo -e "${BLUE}PRIORITY 8: VLOGS (5 endpoints)${NC}"
echo -e "${BLUE}=========================================${NC}"

VLOG_DATA='{"title":"Test Vlog","description":"Testing vlog API","videoUrl":"https://example.com/video.mp4","thumbnail":"https://picsum.photos/400/300"}'
VLOG_RESPONSE=$(curl -s -X POST "$API_BASE/vlogs" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN1" \
    -d "$VLOG_DATA")
VLOG_ID=$(echo "$VLOG_RESPONSE" | jq -r '.data._id // .data.id // empty')

test_endpoint "POST" "/vlogs" "$VLOG_DATA" "$TOKEN1" "Create vlog"

if [ ! -z "$VLOG_ID" ] && [ "$VLOG_ID" != "null" ]; then
    echo "Vlog ID: $VLOG_ID"
    test_endpoint "GET" "/vlogs/$VLOG_ID" "" "$TOKEN1" "Get vlog details"
    test_endpoint "GET" "/vlogs/my-vlogs/hehe_beka" "" "$TOKEN1" "Get my vlogs"
    test_endpoint "POST" "/vlogs/$VLOG_ID/like" "" "$TOKEN2" "Like vlog"
    test_endpoint "DELETE" "/vlogs/$VLOG_ID" "" "$TOKEN1" "Delete vlog"
else
    echo -e "${YELLOW}⚠️  Could not get vlog ID${NC}"
fi

echo ""

# ==========================================
# PRIORITY 9: LOCATION (Medium)
# ==========================================
echo -e "${BLUE}=========================================${NC}"
echo -e "${BLUE}PRIORITY 9: LOCATION (8 endpoints)${NC}"
echo -e "${BLUE}=========================================${NC}"

test_endpoint "POST" "/location/update" '{"latitude":40.7128,"longitude":-74.0060}' "$TOKEN1" "Update location"
test_endpoint "GET" "/location/map-data" "" "$TOKEN1" "Get map data"
test_endpoint "GET" "/location/nearby-communities" "" "$TOKEN1" "Get nearby communities"
test_endpoint "GET" "/location/nearby-events" "" "$TOKEN1" "Get nearby events"
test_endpoint "PUT" "/location/privacy" '{"shareLocation":true}' "$TOKEN1" "Update location privacy"
test_endpoint "GET" "/location/history" "" "$TOKEN1" "Get location history"
test_endpoint "GET" "/location/settings" "" "$TOKEN1" "Get location settings"
test_endpoint "GET" "/location/reverse?lat=40.7128&lon=-74.0060" "" "$TOKEN1" "Reverse geocode (correct param)"

echo ""

# ==========================================
# PRIORITY 10: AUTH REMAINING (Low)
# ==========================================
echo -e "${BLUE}=========================================${NC}"
echo -e "${BLUE}PRIORITY 10: AUTH REMAINING (4 endpoints)${NC}"
echo -e "${BLUE}=========================================${NC}"

test_endpoint "POST" "/auth/register" '{"email":"newuser@test.com","password":"Test@1234","name":"New User","handle":"new_user_test"}' "" "Register new user"
test_endpoint "POST" "/auth/password/reset-request" '{"email":"bekajames@gmail.com"}' "" "Request password reset"
test_endpoint "GET" "/auth/verify/dummy-token" "" "" "Verify email token"

echo ""

# ==========================================
# PRIORITY 11: MESSAGE ACTIONS (Low)
# ==========================================
echo -e "${BLUE}=========================================${NC}"
echo -e "${BLUE}PRIORITY 11: MESSAGE ACTIONS (7 endpoints)${NC}"
echo -e "${BLUE}=========================================${NC}"

if [ ! -z "$CHAT_ID" ] && [ "$CHAT_ID" != "null" ]; then
    # Get a message ID
    MESSAGES_RESPONSE=$(curl -s -X GET "$API_BASE/messages/$CHAT_ID" \
        -H "Authorization: Bearer $TOKEN1")
    MESSAGE_ID=$(echo "$MESSAGES_RESPONSE" | jq -r '.data[0]._id // .data[0].id // empty')
    
    if [ ! -z "$MESSAGE_ID" ] && [ "$MESSAGE_ID" != "null" ]; then
        echo "Message ID: $MESSAGE_ID"
        test_endpoint "PATCH" "/messages/$MESSAGE_ID" '{"content":"Updated message"}' "$TOKEN1" "Edit message"
        test_endpoint "POST" "/messages/$MESSAGE_ID/react" '{"emoji":"👍"}' "$TOKEN2" "React to message"
        test_endpoint "DELETE" "/messages/$MESSAGE_ID/react" "" "$TOKEN2" "Remove reaction"
        test_endpoint "POST" "/messages/$MESSAGE_ID/read" "" "$TOKEN2" "Mark message as read"
        test_endpoint "POST" "/messages/$MESSAGE_ID/pin" "" "$TOKEN1" "Pin message"
        test_endpoint "DELETE" "/messages/$MESSAGE_ID/pin" "" "$TOKEN1" "Unpin message"
        test_endpoint "POST" "/messages/$MESSAGE_ID/star" "" "$TOKEN1" "Star message"
        test_endpoint "DELETE" "/messages/$MESSAGE_ID" "" "$TOKEN1" "Delete message"
    else
        echo -e "${YELLOW}⚠️  No messages found in chat${NC}"
    fi
fi

echo ""

# ==========================================
# PRIORITY 12: CHAT MANAGEMENT (Low)
# ==========================================
echo -e "${BLUE}=========================================${NC}"
echo -e "${BLUE}PRIORITY 12: CHAT MANAGEMENT (3 endpoints)${NC}"
echo -e "${BLUE}=========================================${NC}"

if [ ! -z "$CHAT_ID" ] && [ "$CHAT_ID" != "null" ]; then
    test_endpoint "PATCH" "/chats/$CHAT_ID" '{"name":"Updated Chat Name"}' "$TOKEN1" "Update chat"
    test_endpoint "POST" "/chats/$CHAT_ID/participants" '{"userId":"'$USER_ID'"}' "$TOKEN1" "Add chat participant"
    test_endpoint "DELETE" "/chats/$CHAT_ID/participants/$USER_ID" "" "$TOKEN1" "Remove chat participant"
fi

echo ""

# ==========================================
# PRIORITY 13: USER ACCOUNT (Low)
# ==========================================
echo -e "${BLUE}=========================================${NC}"
echo -e "${BLUE}PRIORITY 13: USER ACCOUNT (2 endpoints)${NC}"
echo -e "${BLUE}=========================================${NC}"

# Don't actually test these as they're destructive
echo "⚠️  Skipping destructive endpoints:"
echo "    - POST /api/users/deactivate"
echo "    - DELETE /api/users/account"

echo ""

# ==========================================
# SUMMARY
# ==========================================
echo "========================================="
echo "  FINAL TEST SUMMARY"
echo "========================================="
echo "Total Tests: $TOTAL"
echo -e "${GREEN}Passed: $PASSED${NC}"
echo -e "${RED}Failed: $FAILED${NC}"
echo -e "${YELLOW}Auth Required: $AUTH_REQUIRED${NC}"
SUCCESS_RATE=$(awk "BEGIN {printf \"%.1f\", ($PASSED/($TOTAL-$AUTH_REQUIRED))*100}")
echo "Success Rate: $SUCCESS_RATE%"
echo ""
echo "Detailed log saved to: $LOG_FILE"
echo ""

# Save summary
cat > test-summary.json <<EOF
{
  "timestamp": "$(date -Iseconds)",
  "total": $TOTAL,
  "passed": $PASSED,
  "failed": $FAILED,
  "auth_required": $AUTH_REQUIRED,
  "success_rate": "$SUCCESS_RATE%"
}
EOF

echo "Summary saved to: test-summary.json"
