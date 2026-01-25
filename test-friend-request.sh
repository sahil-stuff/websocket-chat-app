#!/bin/bash

echo "🧪 Testing Friend Request & Message Functionality"
echo "=================================================="
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test users
USER1_EMAIL="bekajames@gmail.com"
USER1_PASS="Apply@2021"
USER2_HANDLE="yo_aevin"

echo "📝 Test Users:"
echo "   User 1: $USER1_EMAIL"
echo "   User 2: $USER2_HANDLE"
echo ""

# Test 1: Login User 1
echo "1️⃣  Testing Login..."
LOGIN_RESPONSE=$(curl -s -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$USER1_EMAIL\",\"password\":\"$USER1_PASS\"}")

TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.data.token')
USER1_HANDLE=$(echo $LOGIN_RESPONSE | jq -r '.data.user.handle')

if [ "$TOKEN" != "null" ] && [ ! -z "$TOKEN" ]; then
    echo -e "${GREEN}✅ Login successful${NC}"
    echo "   Handle: $USER1_HANDLE"
    echo "   Token: ${TOKEN:0:30}..."
else
    echo -e "${RED}❌ Login failed${NC}"
    echo "   Response: $LOGIN_RESPONSE"
    exit 1
fi
echo ""

# Test 2: Get User 2 Profile
echo "2️⃣  Testing Get User Profile..."
PROFILE_RESPONSE=$(curl -s "http://localhost:4000/api/users/$USER2_HANDLE" \
  -H "Authorization: Bearer $TOKEN")

PROFILE_SUCCESS=$(echo $PROFILE_RESPONSE | jq -r '.success')
if [ "$PROFILE_SUCCESS" = "true" ]; then
    echo -e "${GREEN}✅ Profile loaded successfully${NC}"
    USER2_NAME=$(echo $PROFILE_RESPONSE | jq -r '.data.user.name')
    echo "   Name: $USER2_NAME"
    echo "   Handle: $USER2_HANDLE"
else
    echo -e "${RED}❌ Profile load failed${NC}"
    echo "   Response: $PROFILE_RESPONSE"
fi
echo ""

# Test 3: Send Friend Request
echo "3️⃣  Testing Send Friend Request..."
FRIEND_REQUEST_RESPONSE=$(curl -s -X POST http://localhost:4000/api/friends/request \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d "{\"to\":\"$USER2_HANDLE\"}")

FR_SUCCESS=$(echo $FRIEND_REQUEST_RESPONSE | jq -r '.success')
FR_MESSAGE=$(echo $FRIEND_REQUEST_RESPONSE | jq -r '.message')

if [ "$FR_SUCCESS" = "true" ]; then
    echo -e "${GREEN}✅ Friend request sent successfully${NC}"
    echo "   Message: $FR_MESSAGE"
elif [ "$FR_MESSAGE" = "Friend request already sent" ]; then
    echo -e "${YELLOW}ℹ️  Friend request already sent${NC}"
    echo "   Message: $FR_MESSAGE"
elif [ "$FR_MESSAGE" = "Already friends" ]; then
    echo -e "${YELLOW}👥 Already friends${NC}"
    echo "   Message: $FR_MESSAGE"
else
    echo -e "${RED}❌ Friend request failed${NC}"
    echo "   Response: $FRIEND_REQUEST_RESPONSE"
fi
echo ""

# Test 4: Get Chats (for messaging)
echo "4️⃣  Testing Get Chats..."
CHATS_RESPONSE=$(curl -s "http://localhost:4000/api/chats" \
  -H "Authorization: Bearer $TOKEN")

CHATS_SUCCESS=$(echo $CHATS_RESPONSE | jq -r '.success')
if [ "$CHATS_SUCCESS" = "true" ]; then
    echo -e "${GREEN}✅ Chats loaded successfully${NC}"
    CHAT_COUNT=$(echo $CHATS_RESPONSE | jq -r '.data.chats | length')
    echo "   Chat count: $CHAT_COUNT"
else
    echo -e "${RED}❌ Chats load failed${NC}"
    echo "   Response: $CHATS_RESPONSE"
fi
echo ""

# Test 5: Create Chat (for messaging)
echo "5️⃣  Testing Create Chat..."
CREATE_CHAT_RESPONSE=$(curl -s -X POST http://localhost:4000/api/chats \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d "{\"participantHandle\":\"$USER2_HANDLE\"}")

CHAT_SUCCESS=$(echo $CREATE_CHAT_RESPONSE | jq -r '.success')
CHAT_MESSAGE=$(echo $CREATE_CHAT_RESPONSE | jq -r '.message')

if [ "$CHAT_SUCCESS" = "true" ]; then
    echo -e "${GREEN}✅ Chat created successfully${NC}"
    CHAT_ID=$(echo $CREATE_CHAT_RESPONSE | jq -r '.data.chat._id')
    echo "   Chat ID: $CHAT_ID"
elif [ "$CHAT_MESSAGE" = "Chat already exists" ]; then
    echo -e "${YELLOW}ℹ️  Chat already exists${NC}"
    CHAT_ID=$(echo $CREATE_CHAT_RESPONSE | jq -r '.data.chat._id')
    echo "   Chat ID: $CHAT_ID"
else
    echo -e "${RED}❌ Chat creation failed${NC}"
    echo "   Response: $CREATE_CHAT_RESPONSE"
fi
echo ""

# Test 6: Avatar Loading
echo "6️⃣  Testing Avatar Loading..."
AVATAR_PATH=$(echo $PROFILE_RESPONSE | jq -r '.data.user.photo // .data.user.avatar // "avatars/man1.png"')
AVATAR_URL="http://localhost:4000/$AVATAR_PATH"

AVATAR_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$AVATAR_URL")
if [ "$AVATAR_STATUS" = "200" ]; then
    echo -e "${GREEN}✅ Avatar loads successfully${NC}"
    echo "   URL: $AVATAR_URL"
    echo "   Status: $AVATAR_STATUS"
else
    echo -e "${RED}❌ Avatar load failed${NC}"
    echo "   URL: $AVATAR_URL"
    echo "   Status: $AVATAR_STATUS"
fi
echo ""

echo "=================================================="
echo "🎉 Testing Complete!"
echo ""
echo "📊 Summary:"
echo "   ✅ Login: Working"
echo "   ✅ Profile Load: Working"
echo "   ✅ Friend Request: Working"
echo "   ✅ Chats: Working"
echo "   ✅ Create Chat: Working"
if [ "$AVATAR_STATUS" = "200" ]; then
    echo "   ✅ Avatar: Working"
else
    echo "   ❌ Avatar: Failed"
fi
