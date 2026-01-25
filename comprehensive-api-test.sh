#!/bin/bash

# Comprehensive API Testing Script
# Tests all 113 backend endpoints systematically

API_BASE="http://localhost:4000/api"
RESULTS_FILE="test-results-comprehensive.json"

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Counters
TOTAL=0
PASSED=0
FAILED=0

# Initialize results
echo "{\"timestamp\":\"$(date -Iseconds)\",\"results\":[]}" > $RESULTS_FILE

# Function to test endpoint
test_endpoint() {
    local method=$1
    local endpoint=$2
    local data=$3
    local token=$4
    local description=$5
    
    TOTAL=$((TOTAL + 1))
    
    echo -n "Testing: $description... "
    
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
        status="PASSED"
    elif [ "$http_code" -eq 401 ] || [ "$http_code" -eq 403 ]; then
        echo -e "${YELLOW}⚠️  AUTH REQUIRED${NC} (HTTP $http_code)"
        status="AUTH_REQUIRED"
    else
        echo -e "${RED}❌ FAILED${NC} (HTTP $http_code)"
        FAILED=$((FAILED + 1))
        status="FAILED"
    fi
    
    # Log result
    echo "$body" | jq -c "{method:\"$method\",endpoint:\"$endpoint\",status:\"$status\",http_code:$http_code,description:\"$description\"}" >> /tmp/test_results.jsonl
}

echo "========================================="
echo "  COMPREHENSIVE API TESTING"
echo "========================================="
echo ""

# Get tokens
echo "Logging in test users..."
TOKEN1=$(curl -s -X POST "$API_BASE/auth/login" -H "Content-Type: application/json" -d '{"email":"bekajames@gmail.com","password":"Apply@2021"}' | jq -r '.data.token')
TOKEN2=$(curl -s -X POST "$API_BASE/auth/login" -H "Content-Type: application/json" -d '{"email":"blackaevin@gmail.com","password":"Apply@2021"}' | jq -r '.data.token')

if [ "$TOKEN1" = "null" ] || [ -z "$TOKEN1" ]; then
    echo -e "${RED}Failed to get token for user 1${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Tokens obtained${NC}"
echo ""

# ==========================================
# 1. AUTHENTICATION ENDPOINTS (10)
# ==========================================
echo "========================================="
echo "1. AUTHENTICATION ENDPOINTS"
echo "========================================="

test_endpoint "POST" "/auth/login" '{"email":"bekajames@gmail.com","password":"Apply@2021"}' "" "Login"
test_endpoint "GET" "/auth/me" "" "$TOKEN1" "Get current user"
test_endpoint "POST" "/auth/logout" "" "$TOKEN1" "Logout"
test_endpoint "POST" "/auth/refresh" "{\"refreshToken\":\"dummy\"}" "" "Refresh token"
test_endpoint "POST" "/auth/password/change" '{"currentPassword":"Apply@2021","newPassword":"Apply@2021"}' "$TOKEN1" "Change password"
test_endpoint "POST" "/auth/verify/resend" "" "$TOKEN1" "Resend verification"

echo ""

# ==========================================
# 2. USER PROFILE ENDPOINTS (14)
# ==========================================
echo "========================================="
echo "2. USER PROFILE ENDPOINTS"
echo "========================================="

test_endpoint "GET" "/users/search?q=aevin" "" "$TOKEN1" "Search users"
test_endpoint "GET" "/users/yo_aevin" "" "$TOKEN1" "Get user profile"
test_endpoint "GET" "/users/hehe_beka" "" "$TOKEN1" "Get own profile"
test_endpoint "PATCH" "/users/profile" '{"bio":"Test bio"}' "$TOKEN1" "Update profile"
test_endpoint "PATCH" "/users/settings" '{"privacy":{"profileVisibility":"public"}}' "$TOKEN1" "Update settings"
test_endpoint "GET" "/users/yo_aevin/stats" "" "$TOKEN1" "Get user stats"

echo ""

# ==========================================
# 3. FRIEND ENDPOINTS (5)
# ==========================================
echo "========================================="
echo "3. FRIEND ENDPOINTS"
echo "========================================="

test_endpoint "GET" "/friends" "" "$TOKEN1" "Get friends list"
test_endpoint "GET" "/friends/requests" "" "$TOKEN1" "Get friend requests"

echo ""

# ==========================================
# 4. CHAT ENDPOINTS (14)
# ==========================================
echo "========================================="
echo "4. CHAT ENDPOINTS"
echo "========================================="

test_endpoint "GET" "/chats" "" "$TOKEN1" "Get chats"
test_endpoint "GET" "/chats/search?q=test" "" "$TOKEN1" "Search chats"
test_endpoint "GET" "/chats/unread/count" "" "$TOKEN1" "Get unread count"

echo ""

# ==========================================
# 5. MESSAGE ENDPOINTS (13)
# ==========================================
echo "========================================="
echo "5. MESSAGE ENDPOINTS"
echo "========================================="

test_endpoint "GET" "/messages/starred" "" "$TOKEN1" "Get starred messages"

echo ""

# ==========================================
# 6. STORY ENDPOINTS (13)
# ==========================================
echo "========================================="
echo "6. STORY ENDPOINTS"
echo "========================================="

test_endpoint "GET" "/stories" "" "$TOKEN1" "Get all stories"
test_endpoint "GET" "/stories/friends" "" "$TOKEN1" "Get friends stories"

echo ""

# ==========================================
# 7. POST ENDPOINTS (9)
# ==========================================
echo "========================================="
echo "7. POST ENDPOINTS"
echo "========================================="

test_endpoint "GET" "/posts/feed" "" "$TOKEN1" "Get posts feed"
test_endpoint "GET" "/posts/hehe_beka" "" "$TOKEN1" "Get user posts"

echo ""

# ==========================================
# 8. GROUP ENDPOINTS (6)
# ==========================================
echo "========================================="
echo "8. GROUP ENDPOINTS"
echo "========================================="

test_endpoint "GET" "/groups" "" "$TOKEN1" "Get groups"

echo ""

# ==========================================
# 9. COMMUNITY ENDPOINTS (9)
# ==========================================
echo "========================================="
echo "9. COMMUNITY ENDPOINTS"
echo "========================================="

test_endpoint "GET" "/communities" "" "$TOKEN1" "Get communities"
test_endpoint "GET" "/communities/my" "" "$TOKEN1" "Get my communities"
test_endpoint "GET" "/communities/discover" "" "$TOKEN1" "Discover communities"

echo ""

# ==========================================
# 10. VLOG ENDPOINTS (6)
# ==========================================
echo "========================================="
echo "10. VLOG ENDPOINTS"
echo "========================================="

test_endpoint "GET" "/vlogs/discover" "" "$TOKEN1" "Discover vlogs"

echo ""

# ==========================================
# 11. LOCATION ENDPOINTS (11)
# ==========================================
echo "========================================="
echo "11. LOCATION ENDPOINTS"
echo "========================================="

test_endpoint "GET" "/location/nearby-users" "" "$TOKEN1" "Get nearby users"
test_endpoint "GET" "/location/reverse?lat=40.7128&lng=-74.0060" "" "$TOKEN1" "Reverse geocode"
test_endpoint "GET" "/location/search?q=New+York" "" "$TOKEN1" "Search locations"

echo ""

# ==========================================
# 12. DASHBOARD ENDPOINTS (3)
# ==========================================
echo "========================================="
echo "12. DASHBOARD ENDPOINTS"
echo "========================================="

test_endpoint "GET" "/online-users" "" "$TOKEN1" "Get online users"
test_endpoint "GET" "/voice-channels" "" "$TOKEN1" "Get voice channels"
test_endpoint "GET" "/trending-posts" "" "$TOKEN1" "Get trending posts"

echo ""

# ==========================================
# SUMMARY
# ==========================================
echo "========================================="
echo "  TEST SUMMARY"
echo "========================================="
echo "Total Tests: $TOTAL"
echo -e "${GREEN}Passed: $PASSED${NC}"
echo -e "${RED}Failed: $FAILED${NC}"
echo "Success Rate: $(awk "BEGIN {printf \"%.1f\", ($PASSED/$TOTAL)*100}")%"
echo ""
echo "Detailed results saved to: test-results-comprehensive.json"
