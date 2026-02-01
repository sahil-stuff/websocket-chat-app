#!/bin/bash

# Quick Channel Joining Test Script
# Tests all joining methods using curl

API_URL="http://localhost:4000/api"

echo "==================================="
echo "Voice Channel Joining Tests"
echo "==================================="
echo ""

# Login users
echo "Logging in test users..."
TOKEN1=$(curl -s -X POST $API_URL/auth/login -H "Content-Type: application/json" -d '{"email":"jointest1@test.com","password":"Test123!@#"}' | jq -r '.data.token')
TOKEN2=$(curl -s -X POST $API_URL/auth/login -H "Content-Type: application/json" -d '{"email":"jointest2@test.com","password":"Test123!@#"}' | jq -r '.data.token')
TOKEN3=$(curl -s -X POST $API_URL/auth/login -H "Content-Type: application/json" -d '{"email":"testuser@example.com","password":"Test123!@#"}' | jq -r '.data.token')

if [ -z "$TOKEN1" ] || [ "$TOKEN1" == "null" ]; then
    echo "❌ Failed to login user1"
    exit 1
fi

echo "✅ All users logged in"
echo ""

# Create a test channel
echo "=== Creating Test Channel ==="
CHANNEL_RESPONSE=$(curl -s -X POST $API_URL/voice-channels \
  -H "Authorization: Bearer $TOKEN1" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Join Channel",
    "description": "Testing all join methods",
    "category": "Gaming",
    "maxParticipants": 10,
    "isPublic": true
  }')

CHANNEL_ID=$(echo $CHANNEL_RESPONSE | jq -r '.data.channel._id')
CHANNEL_CODE=$(echo $CHANNEL_RESPONSE | jq -r '.data.channel.uniqueCode')

if [ -z "$CHANNEL_ID" ] || [ "$CHANNEL_ID" == "null" ]; then
    echo "❌ Failed to create channel"
    echo $CHANNEL_RESPONSE | jq '.'
    exit 1
fi

echo "✅ Channel created: $CHANNEL_ID"
echo "   Code: $CHANNEL_CODE"
echo ""

# Test 1: Join by Channel ID
echo "=== Test 1: Join by Channel Card (ID) ==="
JOIN1_RESPONSE=$(curl -s -X POST $API_URL/voice-channels/$CHANNEL_ID/join \
  -H "Authorization: Bearer $TOKEN2" \
  -H "Content-Type: application/json")

JOIN1_SUCCESS=$(echo $JOIN1_RESPONSE | jq -r '.success')
JOIN1_COUNT=$(echo $JOIN1_RESPONSE | jq -r '.data.channel.memberCount')

if [ "$JOIN1_SUCCESS" == "true" ]; then
    echo "✅ PASS: User2 joined channel"
    echo "   Participant count: $JOIN1_COUNT"
else
    echo "❌ FAIL: User2 failed to join"
    echo $JOIN1_RESPONSE | jq '.'
fi
echo ""

# Test 2: Join by Code
echo "=== Test 2: Join by Code ==="
JOIN2_RESPONSE=$(curl -s -X POST $API_URL/voice-channels/join-by-code \
  -H "Authorization: Bearer $TOKEN3" \
  -H "Content-Type: application/json" \
  -d "{\"code\": \"$CHANNEL_CODE\"}")

JOIN2_SUCCESS=$(echo $JOIN2_RESPONSE | jq -r '.success')
JOIN2_COUNT=$(echo $JOIN2_RESPONSE | jq -r '.data.channel.memberCount')

if [ "$JOIN2_SUCCESS" == "true" ]; then
    echo "✅ PASS: User3 joined by code"
    echo "   Participant count: $JOIN2_COUNT"
else
    echo "❌ FAIL: User3 failed to join by code"
    echo $JOIN2_RESPONSE | jq '.'
fi
echo ""

# Test 3: Channel Full Validation
echo "=== Test 3: Channel Full Validation ==="
SMALL_CHANNEL=$(curl -s -X POST $API_URL/voice-channels \
  -H "Authorization: Bearer $TOKEN1" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Small Channel",
    "description": "Max 2 participants",
    "category": "Gaming",
    "maxParticipants": 2,
    "isPublic": true
  }')

SMALL_ID=$(echo $SMALL_CHANNEL | jq -r '.data.channel._id')

# User2 joins (now 2/2)
curl -s -X POST $API_URL/voice-channels/$SMALL_ID/join \
  -H "Authorization: Bearer $TOKEN2" \
  -H "Content-Type: application/json" > /dev/null

# User3 tries to join (should fail)
FULL_RESPONSE=$(curl -s -X POST $API_URL/voice-channels/$SMALL_ID/join \
  -H "Authorization: Bearer $TOKEN3" \
  -H "Content-Type: application/json")

FULL_SUCCESS=$(echo $FULL_RESPONSE | jq -r '.success')
FULL_MESSAGE=$(echo $FULL_RESPONSE | jq -r '.message')

if [ "$FULL_SUCCESS" == "false" ] && [[ "$FULL_MESSAGE" == *"full"* ]]; then
    echo "✅ PASS: Correctly prevented joining full channel"
    echo "   Message: $FULL_MESSAGE"
else
    echo "❌ FAIL: Should have prevented joining full channel"
    echo $FULL_RESPONSE | jq '.'
fi
echo ""

# Test 4: Get Online Friends in Channels
echo "=== Test 4: Online Friends in Channels ==="
FRIENDS_RESPONSE=$(curl -s -X GET $API_URL/voice-channels/friends-online \
  -H "Authorization: Bearer $TOKEN2")

FRIENDS_SUCCESS=$(echo $FRIENDS_RESPONSE | jq -r '.success')

if [ "$FRIENDS_SUCCESS" == "true" ]; then
    echo "✅ PASS: Retrieved online friends endpoint"
    FRIENDS_COUNT=$(echo $FRIENDS_RESPONSE | jq -r '.data.friendsInChannels | length')
    echo "   Friends in channels: $FRIENDS_COUNT"
else
    echo "❌ FAIL: Failed to get online friends"
    echo $FRIENDS_RESPONSE | jq '.'
fi
echo ""

# Test 5: Verify Channel Data for Redirect
echo "=== Test 5: Verify Channel Data (for redirect) ==="
CHANNEL_DATA=$(curl -s -X GET $API_URL/voice-channels/$CHANNEL_ID \
  -H "Authorization: Bearer $TOKEN1")

DATA_SUCCESS=$(echo $CHANNEL_DATA | jq -r '.success')
DATA_NAME=$(echo $CHANNEL_DATA | jq -r '.data.channel.name')

if [ "$DATA_SUCCESS" == "true" ] && [ ! -z "$DATA_NAME" ]; then
    echo "✅ PASS: Channel data available for redirect"
    echo "   Channel: $DATA_NAME"
else
    echo "❌ FAIL: Channel data not available"
    echo $CHANNEL_DATA | jq '.'
fi
echo ""

# Test 6: Invitation Flow
echo "=== Test 6: Invitation Flow ==="

# Create private channel
PRIVATE_CHANNEL=$(curl -s -X POST $API_URL/voice-channels \
  -H "Authorization: Bearer $TOKEN1" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Private Test Channel",
    "description": "Testing invitations",
    "category": "Social",
    "maxParticipants": 5,
    "isPublic": false
  }')

PRIVATE_ID=$(echo $PRIVATE_CHANNEL | jq -r '.data.channel._id')

# Get User2 ID
USER2_DATA=$(curl -s -X GET $API_URL/users/me \
  -H "Authorization: Bearer $TOKEN2")
USER2_ID=$(echo $USER2_DATA | jq -r '.data.user._id')

# Send invitation
INVITE_RESPONSE=$(curl -s -X POST $API_URL/voice-channels/$PRIVATE_ID/invite \
  -H "Authorization: Bearer $TOKEN1" \
  -H "Content-Type: application/json" \
  -d "{\"userId\": \"$USER2_ID\"}")

INVITE_SUCCESS=$(echo $INVITE_RESPONSE | jq -r '.success')
INVITE_ID=$(echo $INVITE_RESPONSE | jq -r '.data.invitation._id')

if [ "$INVITE_SUCCESS" == "true" ]; then
    echo "✅ PASS: Invitation sent"
    
    # Accept invitation
    ACCEPT_RESPONSE=$(curl -s -X POST $API_URL/voice-channels/invitations/$INVITE_ID/accept \
      -H "Authorization: Bearer $TOKEN2")
    
    ACCEPT_SUCCESS=$(echo $ACCEPT_RESPONSE | jq -r '.success')
    
    if [ "$ACCEPT_SUCCESS" == "true" ]; then
        echo "✅ PASS: Invitation accepted and joined channel"
    else
        echo "❌ FAIL: Failed to accept invitation"
        echo $ACCEPT_RESPONSE | jq '.'
    fi
else
    echo "❌ FAIL: Failed to send invitation"
    echo $INVITE_RESPONSE | jq '.'
fi
echo ""

echo "==================================="
echo "Tests Complete"
echo "==================================="
