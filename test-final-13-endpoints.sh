#!/bin/bash

# Test Final 13 Untested Backend Endpoints

API_BASE="http://localhost:4000/api"

GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m'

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
            -H "Authorization: Bearer $TOKEN1" \
            -d "$data" \
            -w "\n%{http_code}")
    fi
    
    http_code=$(echo "$response" | tail -n1)
    
    if [ "$http_code" -ge 200 ] && [ "$http_code" -lt 300 ]; then
        echo -e "${GREEN}✅${NC}"
        PASSED=$((PASSED + 1))
    else
        echo -e "${RED}❌ ($http_code)${NC}"
        FAILED=$((FAILED + 1))
    fi
}

echo "Testing Final 13 Untested Endpoints..."
echo ""

# Login
TOKEN1=$(curl -s -X POST "$API_BASE/auth/login" -H "Content-Type: application/json" -d '{"email":"bekajames@gmail.com","password":"Apply@2021"}' | jq -r '.data.token')

if [ "$TOKEN1" = "null" ] || [ -z "$TOKEN1" ]; then
    echo "Failed to get token"
    exit 1
fi

echo "✅ Token obtained"
echo ""

# Get user ID
USER2_ID=$(curl -s -X GET "$API_BASE/users/yo_aevin" -H "Authorization: Bearer $TOKEN1" | jq -r '.data._id // .data.id')

# 13 Untested Endpoints
test_endpoint "DELETE" "/users/$USER2_ID/follow" "" "$TOKEN1" "Unfollow user (if following)"
test_endpoint "GET" "/users/$USER2_ID/followers" "" "$TOKEN1" "Get user followers"
test_endpoint "GET" "/users/$USER2_ID/following" "" "$TOKEN1" "Get user following"
test_endpoint "POST" "/users/$USER2_ID/block" "" "$TOKEN1" "Block user"
test_endpoint "DELETE" "/users/$USER2_ID/block" "" "$TOKEN1" "Unblock user"

# Story endpoints
STORY_ID=$(curl -s -X GET "$API_BASE/stories" -H "Authorization: Bearer $TOKEN1" | jq -r '.data.stories[0]._id // .data.stories[0].id // empty')
if [ ! -z "$STORY_ID" ] && [ "$STORY_ID" != "null" ]; then
    test_endpoint "DELETE" "/stories/$STORY_ID/like" "" "$TOKEN1" "Unlike story"
    test_endpoint "POST" "/stories/$STORY_ID/share" "" "$TOKEN1" "Share story"
    test_endpoint "POST" "/stories/$STORY_ID/archive" "" "$TOKEN1" "Archive story"
fi

# Post endpoints
POST_ID=$(curl -s -X GET "$API_BASE/posts/feed" -H "Authorization: Bearer $TOKEN1" | jq -r '.data.posts[0]._id // .data.posts[0].id // empty')
if [ ! -z "$POST_ID" ] && [ "$POST_ID" != "null" ]; then
    test_endpoint "PATCH" "/posts/$POST_ID/archive" "" "$TOKEN1" "Archive post"
    test_endpoint "PATCH" "/posts/$POST_ID/hide" "" "$TOKEN1" "Hide post"
fi

# Location
test_endpoint "DELETE" "/location/history" "" "$TOKEN1" "Delete location history"
test_endpoint "GET" "/location/reverse?lat=40.7128&lon=-74.0060" "" "$TOKEN1" "Reverse geocode"
test_endpoint "GET" "/location/search?q=London" "" "$TOKEN1" "Search locations"

echo ""
echo "========================================="
echo "Total: $TOTAL"
echo -e "${GREEN}Passed: $PASSED${NC}"
echo -e "${RED}Failed: $FAILED${NC}"
echo "========================================="
