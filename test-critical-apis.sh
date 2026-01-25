#!/bin/bash

# Test Critical API Endpoints with Correct Parameters
# Focus on fixing the issues found in previous test

API_BASE="http://localhost:4000/api"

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

test_endpoint() {
    local method=$1
    local endpoint=$2
    local data=$3
    local token=$4
    local description=$5
    
    TOTAL=$((TOTAL + 1))
    
    echo -n "[$TOTAL] $description... "
    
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
    
    if [ "$http_code" -ge 200 ] && [ "$http_code" -lt 300 ]; then
        echo -e "${GREEN}✅ PASSED${NC} (HTTP $http_code)"
        PASSED=$((PASSED + 1))
        echo "$body" | jq '.' 2>/dev/null || echo "$body"
    else
        echo -e "${RED}❌ FAILED${NC} (HTTP $http_code)"
        FAILED=$((FAILED + 1))
        echo "Error: $body" | jq '.' 2>/dev/null || echo "$body"
    fi
    echo ""
}

echo "========================================="
echo "  TESTING CRITICAL APIS (FIXED)"
echo "========================================="
echo ""

# Login
echo "Logging in..."
TOKEN1=$(curl -s -X POST "$API_BASE/auth/login" -H "Content-Type: application/json" -d '{"email":"bekajames@gmail.com","password":"Apply@2021"}' | jq -r '.data.token')
TOKEN2=$(curl -s -X POST "$API_BASE/auth/login" -H "Content-Type: application/json" -d '{"email":"blackaevin@gmail.com","password":"Apply@2021"}' | jq -r '.data.token')

if [ "$TOKEN1" = "null" ] || [ -z "$TOKEN1" ]; then
    echo -e "${RED}Failed to get tokens${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Tokens obtained${NC}"
echo ""

# ==========================================
# 1. PASSWORD RESET (FIXED)
# ==========================================
echo -e "${BLUE}=== 1. PASSWORD RESET (FIXED) ===${NC}"
test_endpoint "POST" "/auth/password/reset-request" '{"email":"bekajames@gmail.com"}' "" "Request password reset"

# ==========================================
# 2. CHAT CREATION (FIXED - using handle)
# ==========================================
echo -e "${BLUE}=== 2. CHAT CREATION (FIXED) ===${NC}"
CHAT_RESPONSE=$(curl -s -X POST "$API_BASE/chats/individual" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN1" \
    -d '{"participantHandle":"yo_aevin"}')
echo "$CHAT_RESPONSE" | jq '.'
CHAT_ID=$(echo "$CHAT_RESPONSE" | jq -r '.data.chat._id // .data.chat.id // empty')

test_endpoint "POST" "/chats/individual" '{"participantHandle":"yo_aevin"}' "$TOKEN1" "Create chat with handle"

if [ ! -z "$CHAT_ID" ] && [ "$CHAT_ID" != "null" ]; then
    echo -e "${GREEN}Chat ID: $CHAT_ID${NC}"
    
    # Test messaging
    test_endpoint "POST" "/messages" "{\"chatId\":\"$CHAT_ID\",\"content\":\"Test message from API\"}" "$TOKEN1" "Send message"
    test_endpoint "GET" "/messages/$CHAT_ID" "" "$TOKEN1" "Get messages"
    test_endpoint "POST" "/chats/$CHAT_ID/read" "" "$TOKEN1" "Mark as read"
fi

# ==========================================
# 3. STORY WITH HANDLE (FIXED)
# ==========================================
echo -e "${BLUE}=== 3. STORIES (FIXED) ===${NC}"
test_endpoint "GET" "/stories/user/hehe_beka" "" "$TOKEN1" "Get user stories by handle"

# Create story with proper media
STORY_DATA='{"type":"image","mediaUrl":"https://picsum.photos/400/600","caption":"Test story from API","visibility":"public"}'
STORY_RESPONSE=$(curl -s -X POST "$API_BASE/stories" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN1" \
    -d "$STORY_DATA")
echo "$STORY_RESPONSE" | jq '.'
STORY_ID=$(echo "$STORY_RESPONSE" | jq -r '.data.story._id // .data.story.id // empty')

test_endpoint "POST" "/stories" "$STORY_DATA" "$TOKEN1" "Create story with mediaUrl"

if [ ! -z "$STORY_ID" ] && [ "$STORY_ID" != "null" ]; then
    echo -e "${GREEN}Story ID: $STORY_ID${NC}"
    test_endpoint "GET" "/stories/$STORY_ID" "" "$TOKEN2" "Get story details"
    test_endpoint "POST" "/stories/$STORY_ID/like" "" "$TOKEN2" "Like story"
    test_endpoint "POST" "/stories/$STORY_ID/reply" '{"text":"Nice!"}' "$TOKEN2" "Reply to story"
fi

# ==========================================
# 4. LOCATION UPDATE (FIXED)
# ==========================================
echo -e "${BLUE}=== 4. LOCATION (FIXED) ===${NC}"
LOCATION_DATA='{"coordinates":{"latitude":40.7128,"longitude":-74.0060},"accuracy":10}'
test_endpoint "POST" "/location/update" "$LOCATION_DATA" "$TOKEN1" "Update location with correct format"
test_endpoint "GET" "/location/nearby-users" "" "$TOKEN1" "Get nearby users"

# ==========================================
# 5. POST CREATION
# ==========================================
echo -e "${BLUE}=== 5. POSTS ===${NC}"
POST_DATA='{"content":"Test post from fixed API test","privacy":"public"}'
POST_RESPONSE=$(curl -s -X POST "$API_BASE/posts" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN1" \
    -d "$POST_DATA")
POST_ID=$(echo "$POST_RESPONSE" | jq -r '.data.post._id // .data.post.id // empty')

test_endpoint "POST" "/posts" "$POST_DATA" "$TOKEN1" "Create post"

if [ ! -z "$POST_ID" ] && [ "$POST_ID" != "null" ]; then
    echo -e "${GREEN}Post ID: $POST_ID${NC}"
    test_endpoint "POST" "/posts/$POST_ID/like" "" "$TOKEN2" "Like post"
    test_endpoint "POST" "/posts/$POST_ID/comments" '{"content":"Great post!"}' "$TOKEN2" "Comment on post"
    test_endpoint "GET" "/posts/$POST_ID/comments" "" "$TOKEN1" "Get comments"
fi

# ==========================================
# 6. GROUPS
# ==========================================
echo -e "${BLUE}=== 6. GROUPS ===${NC}"
GROUP_DATA='{"name":"API Test Group","description":"Testing","members":["yo_aevin"]}'
GROUP_RESPONSE=$(curl -s -X POST "$API_BASE/groups" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN1" \
    -d "$GROUP_DATA")
GROUP_ID=$(echo "$GROUP_RESPONSE" | jq -r '.data.group._id // .data.group.id // empty')

test_endpoint "POST" "/groups" "$GROUP_DATA" "$TOKEN1" "Create group"

if [ ! -z "$GROUP_ID" ] && [ "$GROUP_ID" != "null" ]; then
    echo -e "${GREEN}Group ID: $GROUP_ID${NC}"
    test_endpoint "GET" "/groups/$GROUP_ID" "" "$TOKEN1" "Get group details"
fi

# ==========================================
# 7. VLOGS
# ==========================================
echo -e "${BLUE}=== 7. VLOGS ===${NC}"
VLOG_DATA='{"title":"Test Vlog","description":"API test","videoUrl":"https://example.com/video.mp4","thumbnail":"https://picsum.photos/400/300"}'
VLOG_RESPONSE=$(curl -s -X POST "$API_BASE/vlogs" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN1" \
    -d "$VLOG_DATA")
VLOG_ID=$(echo "$VLOG_RESPONSE" | jq -r '.data.vlog._id // .data.vlog.id // empty')

test_endpoint "POST" "/vlogs" "$VLOG_DATA" "$TOKEN1" "Create vlog"

if [ ! -z "$VLOG_ID" ] && [ "$VLOG_ID" != "null" ]; then
    echo -e "${GREEN}Vlog ID: $VLOG_ID${NC}"
    test_endpoint "GET" "/vlogs/$VLOG_ID" "" "$TOKEN1" "Get vlog"
    test_endpoint "POST" "/vlogs/$VLOG_ID/like" "" "$TOKEN2" "Like vlog"
fi

# ==========================================
# SUMMARY
# ==========================================
echo ""
echo "========================================="
echo "  TEST SUMMARY"
echo "========================================="
echo "Total: $TOTAL"
echo -e "${GREEN}Passed: $PASSED${NC}"
echo -e "${RED}Failed: $FAILED${NC}"
SUCCESS_RATE=$(awk "BEGIN {printf \"%.1f\", ($PASSED/$TOTAL)*100}")
echo "Success Rate: $SUCCESS_RATE%"
echo ""

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}🎉 ALL TESTS PASSED!${NC}"
else
    echo -e "${YELLOW}⚠️  Some tests failed. Check output above.${NC}"
fi
