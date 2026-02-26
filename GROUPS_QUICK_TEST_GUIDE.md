# Groups - Quick Testing Guide 🚀

**Status:** ✅ ALL FEATURES COMPLETE - READY FOR TESTING  
**Build:** ✅ SUCCESS (No errors)  
**Backend:** ✅ RUNNING (Port 4000)

## 🎯 Quick Start Testing

### 1. Open the App
```
Frontend: http://localhost:5173
Backend: Already running on port 4000
```

### 2. Login with Test Accounts

**User 1:**
- Email: `bekajames@gmail.com`
- Password: `Apply@2021`

**User 2:**
- Email: `blackaevin@gmail.com`
- Password: `Apply@2021`

### 3. Navigate to Groups
Click "Groups" in the navigation menu

## ✅ Features to Test (Priority Order)

### HIGH PRIORITY - Test These First

#### 1. Message Context Menu (NEW) ⭐
**Desktop:**
- Right-click on any message
- Menu should appear with options

**Mobile:**
- Long-press (hold for 500ms) on any message
- Menu should appear

**Menu Options:**
- ✅ Copy Text (text messages only)
- ✅ Share Message
- ✅ Pin Message (admin/owner only)
- ✅ Delete for Me
- ✅ Delete for All (admin/owner/sender)
- ✅ Report Message (other users' messages)

#### 2. Share Message (NEW) ⭐
1. Right-click message → "Share Message"
2. Modal opens with your groups
3. Search for groups
4. Select multiple groups
5. Click "Share to X Groups"
6. Check target groups for forwarded message

#### 3. Mute Group (NEW) ⭐
1. Click notifications icon in group header
2. Select mute duration:
   - 1 hour
   - 6 hours
   - 24 hours
   - 1 week
   - Forever
3. Icon changes to notifications_off
4. Reload page → Mute status persists
5. Click again to unmute

#### 4. Member Management (ENHANCED) ⭐
1. Click "Manage Members" button
2. For each member:
   - Click profile icon (blue) → Opens profile
   - Click chat icon (green) → Opens DM
   - Admin: Change role, mute, ban, remove

#### 5. Pin/Unpin Messages (NEW) ⭐
**As Admin/Owner:**
1. Right-click message → "Pin Message"
2. Yellow pin icon appears
3. Right-click again → "Unpin Message"
4. Pin icon disappears

**As Member:**
- Pin option should NOT appear

### MEDIUM PRIORITY - Test These Next

#### 6. Copy Message Text (NEW)
1. Right-click text message → "Copy Text"
2. Toast: "Message copied to clipboard"
3. Paste somewhere → Verify text

#### 7. Voice/Video Call Buttons (PLACEHOLDER)
1. Click voice call icon → Toast: "Coming soon"
2. Click video call icon → Toast: "Coming soon"

#### 8. Message Ordering & Timestamps
- Messages should be ordered oldest → newest
- Each message shows timestamp
- Recent messages: "2:30 PM"
- Older messages: "2 days ago"

#### 9. Typing Indicators
**Multi-user test:**
1. Open 2 browser windows (incognito)
2. Login as different users
3. Join same group
4. User 1 types → User 2 sees "User 1 is typing..."

#### 10. Real-time Message Delivery
**Multi-user test:**
1. User 1 sends message
2. User 2 sees message immediately (no refresh)
3. Both users see same message order

### LOW PRIORITY - Test If Time Permits

#### 11. Group Discovery
1. Go to "Discover" tab
2. See public groups
3. Search by name
4. Filter by category
5. Join group

#### 12. Add Members
1. Click "Add Members" button
2. See friends list
3. Search users
4. Select multiple
5. Add to group

#### 13. Invite Links
1. Click link icon (admin only)
2. Generate invite link
3. See QR code
4. Copy link
5. Share with others

#### 14. Group Settings
1. Click settings icon (admin only)
2. 5 tabs:
   - General (name, description, avatar)
   - Permissions (who can do what)
   - Media (auto-download settings)
   - Security (join method, privacy)
   - Danger Zone (delete group)

## 🎭 Permission Testing

Test with different roles:

### Owner (Full Access)
- ✅ Pin/unpin messages
- ✅ Delete any message
- ✅ Manage all members
- ✅ Change any role
- ✅ All settings
- ✅ Delete group

### Admin (Most Access)
- ✅ Pin/unpin messages
- ✅ Delete any message
- ✅ Manage members (except owner/admin)
- ✅ Change roles (except owner/admin)
- ✅ Most settings
- ❌ Cannot delete group

### Member (Basic Access)
- ✅ Send messages
- ✅ Delete own messages
- ✅ Copy/share messages
- ✅ View profiles
- ✅ Direct message
- ❌ Cannot pin messages
- ❌ Cannot manage members

## 🐛 Common Issues & Solutions

### Issue: Context menu doesn't appear
**Solution:** 
- Desktop: Make sure you're right-clicking (not left-clicking)
- Mobile: Hold for full 500ms (don't release early)

### Issue: Messages not in order
**Solution:** Refresh the page - messages should be oldest → newest

### Issue: Typing indicator not showing
**Solution:** 
- Check WebSocket connection (should see in console)
- Make sure both users are in same group
- Try typing again

### Issue: Mute status not persisting
**Solution:** 
- Check browser localStorage (should have `group_mute_${groupId}`)
- Try clearing cache and testing again

### Issue: Can't see admin features
**Solution:** 
- Check your role in the group
- Only owner/admin can see management features
- Try with bekajames@gmail.com (likely owner)

## 📱 Mobile Testing

**Important:** Test on actual mobile device or use browser dev tools:
1. Open Chrome DevTools (F12)
2. Click device toolbar icon (Ctrl+Shift+M)
3. Select mobile device
4. Test touch interactions

**Mobile-specific features:**
- Long-press for context menu
- Touch-friendly buttons
- Responsive layout
- Swipe gestures (if implemented)

## 🔍 What to Look For

### ✅ Good Signs:
- Messages appear in correct order
- Timestamps show correctly
- Context menu appears on right-click/long-press
- Toast notifications for all actions
- Real-time updates work
- No console errors
- Smooth animations
- Responsive design

### ❌ Bad Signs:
- Console errors (red text in F12)
- Messages out of order
- Context menu doesn't appear
- No toast notifications
- Real-time updates don't work
- Broken images/icons
- Layout issues
- Slow performance

## 📊 Testing Checklist

Copy this checklist and mark items as you test:

```
HIGH PRIORITY:
[ ] Message context menu (right-click)
[ ] Message context menu (long-press mobile)
[ ] Share message to multiple groups
[ ] Mute group (all time options)
[ ] Unmute group
[ ] View member profile
[ ] Direct message member
[ ] Pin message (admin)
[ ] Unpin message (admin)
[ ] Copy message text

MEDIUM PRIORITY:
[ ] Voice call button (placeholder)
[ ] Video call button (placeholder)
[ ] Message ordering (oldest → newest)
[ ] Timestamps (recent vs old)
[ ] Typing indicators (multi-user)
[ ] Real-time messages (multi-user)

LOW PRIORITY:
[ ] Group discovery
[ ] Add members
[ ] Invite links
[ ] Group settings
[ ] Permission system

MULTI-USER:
[ ] Test with 2 users
[ ] Real-time message delivery
[ ] Typing indicators
[ ] Member updates
[ ] Role changes

PERMISSIONS:
[ ] Test as owner
[ ] Test as admin
[ ] Test as member
[ ] Verify permission restrictions
```

## 🎉 Success Criteria

The implementation is successful if:

✅ All HIGH PRIORITY features work  
✅ No console errors  
✅ Real-time updates work with 2 users  
✅ Permissions work correctly  
✅ UI looks good (glassmorphism, colors, spacing)  
✅ Mobile responsive  
✅ Toast notifications appear  
✅ No broken features  

## 📞 Need Help?

If you encounter issues:

1. **Check Console:** Press F12 → Console tab → Look for errors
2. **Check Network:** F12 → Network tab → Look for failed requests
3. **Clear Cache:** Ctrl+Shift+Delete → Clear cache → Reload
4. **Try Incognito:** Ctrl+Shift+N → Test in fresh window
5. **Check Backend:** Make sure server is running on port 4000

## 🚀 Quick Commands

```bash
# Frontend (if not running)
cd client
npm run dev

# Backend (if not running)
node index.js

# Build frontend
cd client
npm run build

# Check for errors
cd client
npm run build 2>&1 | grep -i error
```

---

**Ready to test!** Start with HIGH PRIORITY features and work your way down. Good luck! 🎉
