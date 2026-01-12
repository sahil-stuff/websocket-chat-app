# UI Redesign & Functionality Restoration - TODO List

**Goal:** Match React UI to old HTML/JS design exactly and restore all functionality

**Started:** January 12, 2026  
**Reference:** Old UI in `public/` folder (HTML/CSS/JS)

---

## 🎨 Phase 1: Global Layout & Theme (CRITICAL)

### 1.1 MainLayout Component Rebuild
- [ ] Create persistent **left sidebar navigation** (like old UI)
  - [ ] Logo/app name at top
  - [ ] Navigation items: Chat, Calls, Communities, Settings
  - [ ] User profile section at bottom
  - [ ] Collapse/expand functionality
  - [ ] Active state highlighting
- [ ] Fix dark theme colors globally
  - [ ] Background: `#101622` (dark blue-gray)
  - [ ] Cards: `#1a1f2e` or similar dark shade
  - [ ] Text: White/light gray
  - [ ] Accent: Purple/violet `#8B5CF6` or `#A855F7`
- [ ] Remove current top navigation bar
- [ ] Make layout: Sidebar (fixed) + Main content area

**Files to modify:**
- `client/src/components/layouts/MainLayout.jsx`
- `client/src/index.css` (global dark theme)

---

## 🏠 Phase 2: Home/Dashboard Page

### 2.1 Hero Section
- [ ] Purple gradient header banner
- [ ] "Welcome to ChatApp" title
- [ ] "Your complete social communication platform" subtitle
- [ ] "Start Chatting" and "Explore Communities" buttons

### 2.2 Stats Cards (4 across)
- [ ] Active Users (with count + icon)
- [ ] Communities (with count + icon)
- [ ] Direct Chats (with count + icon)
- [ ] Active Stories (with count + icon)
- [ ] Each card: dark background, rounded, with hover effect

### 2.3 Trending Now Section
- [ ] "Trending Hashtags" title with "View All" link
- [ ] Hashtag pills (Latest, Popular, All)
- [ ] Hashtag card with:
  - Profile image
  - Hashtag name
  - Post count
  - Trend indicator

### 2.4 Most Active Communities
- [ ] Section title with "Browse All" link
- [ ] Community card with:
  - Community name
  - Member count
  - "Open developers community" description

### 2.5 Live Voice Channels
- [ ] Section title with "View Channels" link
- [ ] Voice icon placeholder
- [ ] "No active voice channels" message
- [ ] "Create Channel" button

### 2.6 Quick Access Section
- [ ] Grid of action cards (7 items):
  - [ ] Messages (purple icon)
  - [ ] Events (purple icon)
  - [ ] Library (red icon)
  - [ ] Location (blue icon)
  - [ ] Profile (orange icon)
  - [ ] Settings (gray icon)
  - [ ] ChatGPT (yellow icon)

### 2.7 Need Help Section
- [ ] Help text
- [ ] Three buttons: Contact Support, Get Help, Help Center

**Files to modify:**
- `client/src/pages/Home.jsx`

---

## 💬 Phase 3: Chat Page (3-Column Layout)

### 3.1 Left Sidebar (Chat List)
- [ ] Search bar at top
- [ ] "Recent Chats" section header
- [ ] Chat item cards showing:
  - [ ] Avatar
  - [ ] Name
  - [ ] Last message preview
  - [ ] Timestamp
  - [ ] Online indicator (green dot)
  - [ ] Unread badge
- [ ] "+ New Chat" button at bottom (purple)
- [ ] Dark theme styling

### 3.2 Center Area (Conversation)
- [ ] Chat header:
  - [ ] Back button (mobile)
  - [ ] Contact avatar
  - [ ] Contact name
  - [ ] Online status
  - [ ] Video call icon
  - [ ] Voice call icon
  - [ ] Menu icon
- [ ] Messages area:
  - [ ] Sent messages (right, purple bubble)
  - [ ] Received messages (left, dark gray bubble)
  - [ ] Timestamps
  - [ ] Message status (sent/delivered/read)
  - [ ] Scroll to bottom
- [ ] Message input:
  - [ ] Attachment icon
  - [ ] Voice message icon
  - [ ] Text input field
  - [ ] Emoji picker
  - [ ] Send button

### 3.3 Right Sidebar (Contact Info - Optional)
- [ ] Contact avatar (large)
- [ ] Contact name
- [ ] Phone/email
- [ ] Action buttons:
  - [ ] Voice call
  - [ ] Video call
  - [ ] Search chat
  - [ ] Mute notifications
- [ ] Shared media section
- [ ] File attachments section

**Files to modify:**
- `client/src/pages/Chat.jsx`
- Create: `client/src/components/chat/ChatList.jsx`
- Create: `client/src/components/chat/ChatMessages.jsx`
- Create: `client/src/components/chat/ChatInput.jsx`

---

## 📖 Phase 4: Stories Page

### 4.1 Stories Grid
- [ ] "Add Story" card (first position, purple, + icon)
- [ ] User story cards in grid:
  - [ ] Circular avatar with gradient ring
  - [ ] Username below
  - [ ] Timestamp
  - [ ] Click to view story
- [ ] Story viewer modal:
  - [ ] Full-screen view
  - [ ] Progress bar at top
  - [ ] Previous/Next navigation
  - [ ] Close button
  - [ ] Tap left/right to navigate
  - [ ] Auto-advance (5 seconds)

**Files to modify:**
- `client/src/pages/Stories.jsx`
- Create: `client/src/components/stories/StoryViewer.jsx`
- Create: `client/src/components/stories/StoryCard.jsx`

---

## 👤 Phase 5: Profile Page

### 5.1 Profile Header
- [ ] Large circular avatar (centered)
- [ ] Username/handle below
- [ ] Bio text
- [ ] Stats row (Posts, Followers, Following)
- [ ] "Edit Profile" button (purple, for own profile)
- [ ] "Follow" button (for other profiles)

### 5.2 Stories Section
- [ ] Circular story thumbnails
- [ ] "+" to add new story

### 5.3 Tabs Section
- [ ] Tabs: Posts, Connections, Shared Feeds, Activity
- [ ] Active tab indicator (purple underline)

### 5.4 Posts Tab
- [ ] Post cards in grid/list:
  - [ ] Image/video thumbnail
  - [ ] Caption
  - [ ] Like count
  - [ ] Comment count
  - [ ] Share button
- [ ] "No posts yet" placeholder

### 5.5 Other Tabs
- [ ] Connections: Friends list
- [ ] Shared Feeds: Shared content
- [ ] Activity: Recent activity log

**Files to modify:**
- `client/src/pages/Profile.jsx`
- Create: `client/src/components/profile/ProfileHeader.jsx`
- Create: `client/src/components/profile/PostCard.jsx`

---

## 🏘️ Phase 6: Communities Page

### 6.1 Communities List
- [ ] "My Communities" section
- [ ] Community cards:
  - [ ] Cover image
  - [ ] Community name
  - [ ] Member count
  - [ ] Description
  - [ ] "Join" or "Open" button
- [ ] "+ Create Community" button

### 6.2 Community Detail Page
- [ ] Community header:
  - [ ] Cover banner
  - [ ] Community name
  - [ ] Member count
  - [ ] Join/Leave button
- [ ] Channels list (sidebar)
- [ ] Channel messages (main area)
- [ ] Member list (right sidebar)

**Files to modify:**
- `client/src/pages/Communities.jsx`
- `client/src/pages/CommunityDetail.jsx`
- `client/src/pages/CommunityChannel.jsx`

---

## ⚙️ Phase 7: Settings Page

### 7.1 Settings Sidebar
- [ ] Navigation list:
  - [ ] Account
  - [ ] Appearance (theme toggle)
  - [ ] Privacy
  - [ ] Notifications
  - [ ] Security
  - [ ] Blocked Users
- [ ] Logout button at bottom (red)

### 7.2 Account Settings
- [ ] Profile photo upload
- [ ] Name edit
- [ ] Email edit
- [ ] Phone edit
- [ ] Username edit
- [ ] Bio edit
- [ ] Save button

### 7.3 Appearance Settings
- [ ] Theme selector (Light/Dark/Auto)
- [ ] Font size
- [ ] Language

### 7.4 Privacy Settings
- [ ] Profile visibility
- [ ] Story visibility
- [ ] Last seen visibility
- [ ] Read receipts toggle
- [ ] Online status toggle

### 7.5 Notification Settings
- [ ] Toggle switches for:
  - [ ] Messages
  - [ ] Comments
  - [ ] Likes
  - [ ] Follows
  - [ ] Stories
  - [ ] Email notifications
  - [ ] Push notifications

### 7.6 Security Settings
- [ ] Change password
- [ ] Two-factor authentication
- [ ] Active sessions
- [ ] Security questions

**Files already exist, need styling updates:**
- `client/src/pages/Settings.jsx`

---

## 🔐 Phase 8: Auth Pages (Login/Register)

### 8.1 Login Page
- [ ] Centered card layout
- [ ] Purple gradient background
- [ ] Logo at top
- [ ] "Welcome Back" title
- [ ] Email input
- [ ] Password input (with show/hide)
- [ ] "Remember me" checkbox
- [ ] "Forgot password?" link
- [ ] Login button (purple)
- [ ] "Don't have account?" link to register
- [ ] Social login buttons (optional)

### 8.2 Register Page
- [ ] Similar layout to login
- [ ] "Create Account" title
- [ ] Name, Email, Username fields
- [ ] Password fields (with strength indicator)
- [ ] Date of birth picker
- [ ] Gender selector
- [ ] Avatar selection (gender-based) ✅ DONE
- [ ] Security questions ✅ DONE
- [ ] Terms acceptance checkbox
- [ ] Register button
- [ ] "Already have account?" link

**Files:**
- `client/src/pages/auth/Login.jsx`
- `client/src/pages/auth/Register.jsx`
- `client/src/components/layouts/AuthLayout.jsx`

---

## 🔧 Phase 9: Functionality Implementation

### 9.1 Real-time Chat
- [ ] Socket.io connection
- [ ] Send messages
- [ ] Receive messages (real-time)
- [ ] Typing indicators
- [ ] Online/offline status
- [ ] Message delivery status
- [ ] Message read receipts

### 9.2 Stories Functionality
- [ ] Upload story (image/video)
- [ ] View stories
- [ ] Story reactions
- [ ] Story deletion (24hr auto-delete)
- [ ] Story privacy settings

### 9.3 Profile Functionality
- [ ] Edit profile
- [ ] Upload avatar
- [ ] Create posts
- [ ] Like/unlike posts
- [ ] Comment on posts
- [ ] Follow/unfollow users
- [ ] View followers/following

### 9.4 Communities Functionality
- [ ] Create community
- [ ] Join/leave community
- [ ] Post in community
- [ ] Create channels
- [ ] Moderate community

### 9.5 Friend Management
- [ ] Send friend request
- [ ] Accept/reject requests
- [ ] Remove friend
- [ ] Block/unblock user
- [ ] View friends list

### 9.6 Notifications
- [ ] In-app notifications
- [ ] Notification badge counter
- [ ] Mark as read
- [ ] Notification dropdown
- [ ] Push notifications (optional)

### 9.7 Search
- [ ] Search users
- [ ] Search messages
- [ ] Search communities
- [ ] Search hashtags

---

## 🎨 Phase 10: Component Library

### 10.1 Reusable Components to Create
- [ ] Button (primary, secondary, outline)
- [ ] Input (text, email, password)
- [ ] Card (dark theme)
- [ ] Avatar (with status indicator)
- [ ] Badge (count, status)
- [ ] Modal (overlay)
- [ ] Dropdown
- [ ] Tooltip
- [ ] Loading spinner
- [ ] Empty state placeholder
- [ ] Error boundary

**Create in:**
- `client/src/components/common/`

---

## 🐛 Phase 11: Bug Fixes & Polish

### 11.1 Responsive Design
- [ ] Mobile layout (< 768px)
- [ ] Tablet layout (768px - 1024px)
- [ ] Desktop layout (> 1024px)
- [ ] Touch gestures for mobile

### 11.2 Performance
- [ ] Lazy load images
- [ ] Virtualized lists (chat, stories)
- [ ] Code splitting
- [ ] Optimize bundle size

### 11.3 Accessibility
- [ ] Keyboard navigation
- [ ] ARIA labels
- [ ] Screen reader support
- [ ] Focus indicators

### 11.4 Error Handling
- [ ] Network error messages
- [ ] Form validation
- [ ] 404 page
- [ ] Error boundaries
- [ ] Retry mechanisms

---

## ✅ Current Status

### Completed ✅
- [x] Backend running (port 4000)
- [x] React client setup (port 5174)
- [x] All API services updated
- [x] Theme toggle infrastructure
- [x] Avatar selection in register
- [x] Security questions in register
- [x] Login/register forms working
- [x] Token validation

### In Progress 🔄
- [ ] MainLayout sidebar
- [ ] Home page redesign
- [ ] Chat page layout

### Not Started ❌
- [ ] Stories page
- [ ] Profile page redesign
- [ ] Communities page
- [ ] Real-time functionality
- [ ] All other features

---

## 📝 Notes

### Design System
- **Primary Color:** `#8B5CF6` (Purple)
- **Background Dark:** `#101622`
- **Card Dark:** `#1a1f2e`
- **Text Light:** `#ffffff`
- **Text Muted:** `#9ca3af`
- **Border:** `#374151`

### Typography
- **Font Family:** Spline Sans
- **Headings:** Bold, various sizes
- **Body:** Normal weight

### Spacing
- **Card Padding:** 16px - 24px
- **Section Gap:** 24px - 32px
- **Element Gap:** 8px - 16px

---

## 🚀 Execution Plan

1. **Week 1:** Layout & Theme (Phase 1-2)
2. **Week 2:** Core Pages (Phase 3-5)
3. **Week 3:** Additional Pages & Components (Phase 6-8, 10)
4. **Week 4:** Functionality & Real-time (Phase 9)
5. **Week 5:** Polish & Testing (Phase 11)

---

**Last Updated:** January 12, 2026  
**Progress:** 15% Complete
