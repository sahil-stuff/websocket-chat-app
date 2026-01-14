#!/bin/bash
echo "==================================="
echo "UI THEME VERIFICATION"
echo "==================================="
echo ""

# Check MessageInput
echo "1. MessageInput dark mode:"
grep -q "dark:bg-gray-700" client/src/components/chat/MessageInput.jsx && echo "   ✓ PASS" || echo "   ✗ FAIL"

# Check ProfileHeader
echo "2. ProfileHeader dark mode:"
grep -q "dark:bg-gray-800" client/src/components/profile/ProfileHeader.jsx && echo "   ✓ PASS" || echo "   ✗ FAIL"

# Check NotificationCenter
echo "3. NotificationCenter dark mode:"
grep -q "dark:bg-gray-800" client/src/components/common/NotificationCenter.jsx && echo "   ✓ PASS" || echo "   ✗ FAIL"

# Check TypingIndicator
echo "4. TypingIndicator dark mode:"
grep -q "dark:bg-gray-800" client/src/components/chat/TypingIndicator.jsx && echo "   ✓ PASS" || echo "   ✗ FAIL"

# Check global CSS
echo "5. Global CSS utilities:"
grep -q "@layer utilities" client/src/index.css && echo "   ✓ PASS" || echo "   ✗ FAIL"

# Count dark mode classes
DARK_COUNT=$(grep -c "dark:" client/src/index.css 2>/dev/null || echo "0")
echo "6. Dark mode utilities count: $DARK_COUNT"

# Git status
echo ""
echo "Modified files:"
git status --short

echo ""
echo "Verification complete!"
