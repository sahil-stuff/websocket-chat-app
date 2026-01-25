#!/bin/bash

echo "🧪 Testing Critical Fixes"
echo "========================="
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test 1: Health Check
echo "1️⃣  Testing Server Health..."
HEALTH=$(curl -s http://localhost:4000/health)
if echo "$HEALTH" | grep -q "success"; then
    echo -e "${GREEN}✅ Server is running${NC}"
else
    echo -e "${RED}❌ Server is not responding${NC}"
    exit 1
fi
echo ""

# Test 2: Friend Endpoint (without auth - should return auth error)
echo "2️⃣  Testing Friend Endpoint..."
FRIENDS=$(curl -s http://localhost:4000/api/users/friends)
if echo "$FRIENDS" | grep -q "token"; then
    echo -e "${GREEN}✅ /api/users/friends endpoint exists (requires auth)${NC}"
else
    echo -e "${RED}❌ /api/users/friends endpoint not working${NC}"
    echo "Response: $FRIENDS"
fi
echo ""

# Test 3: Avatar Files
echo "3️⃣  Testing Avatar Files..."
if [ -d "public/avatars" ]; then
    AVATAR_COUNT=$(find public/avatars -type f | wc -l)
    echo -e "${GREEN}✅ Avatar directory exists with $AVATAR_COUNT files${NC}"
else
    echo -e "${RED}❌ Avatar directory not found${NC}"
fi
echo ""

# Test 4: Location Endpoint
echo "4️⃣  Testing Location Endpoint..."
LOCATION=$(curl -s "http://localhost:4000/api/location/reverse?lat=40.7128&lon=-74.0060")
if echo "$LOCATION" | grep -q "token"; then
    echo -e "${GREEN}✅ Location endpoint exists (requires auth)${NC}"
else
    echo -e "${YELLOW}⚠️  Location endpoint response: $LOCATION${NC}"
fi
echo ""

# Test 5: Static Avatar Access
echo "5️⃣  Testing Static Avatar Access..."
AVATAR_TEST=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:4000/avatars/women/woman1.png)
if [ "$AVATAR_TEST" = "200" ]; then
    echo -e "${GREEN}✅ Avatars are accessible without auth${NC}"
else
    echo -e "${RED}❌ Avatar returned HTTP $AVATAR_TEST${NC}"
fi
echo ""

echo "========================="
echo "🎉 Testing Complete!"
echo ""
echo "📝 Next Steps:"
echo "   1. Restart the server: npm start"
echo "   2. Test in browser with authentication"
echo "   3. Check console for errors"
echo "   4. Verify Story Creator z-index"
