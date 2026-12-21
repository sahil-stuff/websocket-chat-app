# 🎨 Google Stitch - Meetings Platform UI Design Brief

## 🎯 Project Overview
Design a modern, professional meetings platform UI with glassmorphism aesthetic. Think Zoom meets Apple's design language.

**Platform Types:** Meetings, Webinars, Classes, Events  
**Target Users:** Business professionals, educators, content creators  
**Key Features:** HD video, screen sharing, recording, breakout rooms, Q&A, polls

---

## 🎨 Design System

### Colors
**Primary Brand Colors:**
- `#0d59f2` - Vibrant blue (main CTAs, links)
- `#4913ec` - Deep purple (accents, gradients)

**Gradients:**
```
Primary Button: linear-gradient(135deg, #4913ec 0%, #0d59f2 100%)
Background: linear-gradient(135deg, rgba(13,89,242,0.2), rgba(147,51,234,0.4), rgba(67,56,202,0.6))
```

**Semantic Colors:**
- Success: `#10B981` (green)
- Warning: `#F59E0B` (amber)
- Error: `#EF4444` (red)
- Info: `#3B82F6` (blue)

### Glassmorphism Style
```css
background: rgba(255, 255, 255, 0.1);
backdrop-filter: blur(12px);
border: 1px solid rgba(255, 255, 255, 0.2);
border-radius: 16px;
box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
```

### Typography
- **Font:** Inter, system fonts
- **Headings:** 24-48px, weight 600-700
- **Body:** 14-16px, weight 400
- **Buttons:** 14-16px, weight 600

### Spacing
Base unit: 4px  
Common: 8px, 12px, 16px, 24px, 32px, 48px

---

## 📱 Required Screens

### 1. Landing Page
**Hero Section:**
- Large heading: "Professional Meetings & Webinars Platform"
- Two CTAs: "Create Meeting" (gradient button) + "Browse Meetings" (glass button)
- Animated gradient background

**Features Grid (3-4 columns):**
- HD Video 🎥
- Screen Sharing 🖥️
- Recording 📹
- Breakout Rooms 👥
- Q&A 💬
- Polls 📊

Each feature: Glass card with icon, title, description

**Stats Section:**
- Active meetings count
- Total participants
- Meeting hours

---

### 2. Browse/Discover Meetings
**Header:**
- Back button (glass circle)
- Title: "Discover Meetings"
- "Create Meeting" button (gradient, top right)

**Search & Filters:**
- Search bar (glass panel, full width)
- Filter button (toggles filter panel)
- View toggles: Grid / List / Calendar

**Filter Panel (expandable):**
- Type: Meeting, Webinar, Class, Event
- Status: Live Now, Upcoming, Recorded
- Category: Gaming, Study, Music, Social, Work
- Sort: Popular, Soon, Recent, Alphabetical

**Meeting Cards (Grid):**
Each card shows:
- Type badge (💼 Meeting, 🎤 Webinar, 📚 Class, 🎉 Event)
- Status badge (🔴 Live, ⏰ Upcoming, 📹 Recorded)
- Title + description (2 lines max)
- Creator avatar + name
- Participant count: 👥 5/100
- Tags (if any)
- Hover: Scale 1.03, glow effect

**Empty State:**
- 📅 Large icon
- "No meetings found"
- "Try adjusting filters..."

---

### 3. Create Meeting Modal
**Modal:** 600px width, glass panel, centered

**Form Fields:**
1. **Meeting Name** (required) - Text input
2. **Description** (optional) - Textarea, 500 char max
3. **Category** (required) - Button group: Gaming 🎮, Study 📚, Music 🎵, Social 👥, Work 💼, Other ⭐
4. **Type** (required) - Button group: Meeting 💼, Webinar 🎤, Class 📚, Event 🎉
5. **Max Participants** - Slider (2-100, default 10)
6. **Privacy** - Toggle: Public / Private
7. **Settings** (expandable):
   - Allow screen sharing (toggle, default ON)
   - Allow recording (toggle, default OFF)
   - Require approval (toggle, default OFF)
8. **Tags** (optional) - Tag input, max 5 tags

**Actions:**
- Cancel (glass button)
- Create Meeting (gradient button)

---

### 4. Meeting Preview/Join Page
**Layout:** Two columns (2:1 ratio)

**Left Column - Details:**
- Meeting title + badges (type, status, category)
- Creator info (avatar, name, handle)
- Description
- Stats: 👥 Participants, ⏱️ Duration, 📅 Created, 📹 Recording
- Settings: ✓ Screen sharing, ✓ Recording, etc.
- Tags

**Right Column - Join Card:**
- Large "Join Meeting" button (gradient, pulsing, 64px height)
- Meeting code display with copy button
- "Copy Link" button
- "Share" button
- Participants list (scrollable, max 300px)

---

### 5. Active Meeting Room
**Layout:**
```
┌─────────────────────────────────┐
│  Top Bar (title, timer, code)   │
├─────────────────────────────────┤
│                                 │
│  Video Grid (participant tiles) │
│                                 │
├─────────────────────────────────┤
│  Bottom Controls Bar            │
└─────────────────────────────────┘
```

**Top Bar:**
- Meeting title (left)
- Timer: ⏱️ 00:45:32 (center)
- Meeting code + participant count (right)
- "End Meeting" button (owner only, red)

**Video Grid:**
- Responsive grid: 1-4 columns based on participant count
- Each tile: Video feed or avatar, name overlay, mic/camera status
- Speaking indicator: Green border pulse
- Hover: Show pin icon + more options

**Screen Share Mode:**
- Main area: Shared screen (80% width)
- Sidebar: Participant tiles (20% width, stacked)

**Bottom Controls Bar:**

**Left (Primary):**
- 🎤 Microphone (red when muted)
- 🎥 Camera (red when off)
- 🖥️ Screen share
- ⚙️ Settings

**Center (Secondary):**
- 💬 Chat (with unread badge)
- 👥 Participants (with count)
- ✋ Raise hand
- 📊 Polls (moderator)
- ❓ Q&A

**Right (Meeting):**
- 📹 Record (moderator, red when recording)
- 🔒 Lock meeting (moderator)
- 📤 Share/Invite
- 🚪 Leave (red)

All buttons: 56px × 56px, glass background, hover scale 1.05

---

### 6. Sidebar Panels (400px width, slide from right)

**Chat Panel:**
- Messages list (scrollable)
- Each message: Avatar, name, timestamp, text
- Input box at bottom with send button
- Emoji picker button

**Participants Panel:**
- Search bar
- Participant list with:
  - Avatar + name
  - Role badge (Owner/Moderator)
  - Mic/camera status icons
  - Hand raised indicator
  - More options (moderator: mute, remove, etc.)

**Q&A Panel:**
- Submit question form (textarea + button)
- Questions list:
  - Question text
  - Upvote button with count
  - Answer section (if answered)
  - "Answer" button (moderator)

**Polls Panel:**
- Create poll form (moderator):
  - Question input
  - 2-5 options
  - Launch button
- Active poll:
  - Question
  - Options (buttons before voting, progress bars after)
  - Total votes
  - Close button (moderator)

---

### 7. Settings Modal
**Tabs:** Video, Audio, General

**Video Tab:**
- Camera preview (16:9, live feed)
- Camera device dropdown
- Video quality slider (360p, 720p, 1080p)
- Background blur toggle

**Audio Tab:**
- Microphone device dropdown + test button
- Speaker device dropdown + test button
- Echo cancellation toggle
- Noise suppression toggle

**General Tab:**
- Display name input
- Join with mic muted toggle
- Join with camera off toggle

**Actions:** Cancel + Save Settings

---

### 8. Breakout Rooms (Moderator)
**Create Modal:**
- Number of rooms (2-10)
- Assignment: Automatic / Manual
- Duration timer
- Create button

**Active View:**
- List of rooms with participant counts
- Broadcast message button
- Close rooms button
- Timer

---

### 9. Waiting Room
**Participant View:**
- "Waiting for host..." message
- Meeting name
- Animated spinner
- Leave button

**Host View (Panel):**
- List of waiting participants
- Admit button (green) per person
- Deny button (red) per person
- "Admit All" button

---

### 10. Post-Meeting Summary
**Summary Card:**
- Meeting title
- Duration: ⏱️ 1h 23m
- Participants: 👥 12 joined
- Recording: 📹 Available (if recorded)
- Chat transcript: 💬 Download
- Attendance report: 📊 Download

**Actions:**
- View Recording
- Download Report
- Create New Meeting
- Back to Browse

---

## 🎭 Key Components

### Buttons
- **Primary:** Gradient background, white text, glow shadow
- **Secondary:** Glass background, white text, border
- **Danger:** Red gradient, white text
- **Sizes:** 32px (small), 48px (medium), 56px (large)
- **Hover:** Scale 1.05, increased glow

### Cards
- Glass panel background
- 16-24px padding
- 16-20px border radius
- Hover: Scale 1.03, glow

### Inputs
- Glass background
- 48px height
- 12px border radius
- White text
- Focus: Blue border glow

### Badges
- Small pills (6px padding, 6px radius)
- Colored backgrounds with borders
- Icon + text

### Avatars
- Circular
- Sizes: 24px, 32px, 40px, 48px, 64px
- Fallback: Initials or gradient

### Modals
- Glass panel, centered
- 24px border radius
- 32px padding
- Backdrop: rgba(0,0,0,0.6) with blur
- Close button (top right)

---

## 🎬 Animations

**Page Transitions:**
- Fade in: 0.3s
- Slide up: 0.4s
- Scale in: 0.3s

**Interactions:**
- Button press: Scale 0.95
- Hover lift: TranslateY(-4px)
- Pulse (live indicators): 2s infinite
- Glow pulse: 2s infinite

**Loading:**
- Spinner: Rotate 360deg, 1s infinite
- Skeleton shimmer: 2s infinite

---

## 📱 Responsive

**Mobile (< 768px):**
- Single column layouts
- Bottom sheet modals
- Full-screen video
- Swipe gestures
- Auto-hide controls

**Tablet (768-1023px):**
- 2-column grids
- Collapsible sidebars
- Touch-optimized (44px min)

**Desktop (1024px+):**
- Multi-column layouts
- Persistent sidebars
- Hover interactions
- 3-4 column grids

---

## ♿ Accessibility

- WCAG 2.1 AA compliant
- Keyboard navigation (all interactive elements)
- Focus indicators (visible on all elements)
- Screen reader support (ARIA labels)
- Color contrast: 4.5:1 minimum
- Captions support

---

## 🎯 Design Principles

1. **Clarity:** Every element has clear purpose
2. **Consistency:** Same patterns across all screens
3. **Feedback:** Visual response to every action
4. **Simplicity:** Clean, uncluttered interfaces
5. **Accessibility:** Usable by everyone

---

## 📦 Deliverables

1. High-fidelity mockups (all 10 screens)
2. Desktop + tablet + mobile versions
3. Light and dark mode variants
4. Interactive prototype with transitions
5. Component library
6. Design system documentation
7. Developer handoff specs

---

**Design Goal:** Create a modern, professional, delightful meeting experience with premium glassmorphism aesthetic that feels seamless and engaging.
