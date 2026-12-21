# Google Stitch UI Design Prompt - Professional Meetings Platform

## Project Overview
Design a complete, modern UI for a professional meetings and webinars platform with glassmorphism design aesthetic. The platform supports meetings, webinars, classes, and events with real-time video/audio communication, screen sharing, recording, Q&A, polls, and breakout rooms.

## Design System & Brand Identity

### Color Palette
- **Primary Brand**: #0d59f2 (vibrant blue) - used for CTAs and key actions
- **Secondary**: #4913ec (deep purple) - used for accents and gradients
- **Success**: #10B981 (emerald green)
- **Warning**: #F59E0B (amber)
- **Error**: #EF4444 (red)
- **Background Gradients**: 
  - Dark mode: from-[#0d59f2]/20 via-purple-900/40 to-indigo-950/60
  - Light mode: from-blue-50 via-purple-50 to-indigo-50

### Glassmorphism Style
- **Glass panels**: backdrop-blur-md with bg-white/10 (dark) or bg-white/80 (light)
- **Borders**: border border-white/20 with subtle glow
- **Shadows**: shadow-[0_0_30px_rgba(73,19,236,0.4)] for emphasis
- **Hover effects**: transform hover:scale-105 with smooth transitions
- **Rounded corners**: rounded-xl (12px) for cards, rounded-full for buttons

### Typography
- **Headings**: font-bold, text-2xl to text-4xl
- **Body**: font-normal, text-sm to text-base
- **Colors**: text-white (dark mode), text-slate-900 (light mode)
- **Secondary text**: text-white/70 or text-slate-600

## Required Screens & Features

### 1. Meetings Landing Page
**Purpose**: Marketing/welcome page for the meetings platform

**Layout**:
- Hero section with gradient background
- Large heading: "Professional Meetings & Webinars Platform"
- Subheading explaining the platform
- Two prominent CTAs:
  - "Create Meeting" (primary gradient button)
  - "Browse Meetings" (glass button with border)
- Feature showcase grid (3-4 columns):
  - Video Conferencing (icon: 🎥)
  - Screen Sharing (icon: 🖥️)
  - Recording (icon: 📹)
  - Breakout Rooms (icon: 👥)
  - Q&A Sessions (icon: 💬)
  - Live Polls (icon: 📊)
- Statistics section showing:
  - Active meetings count
  - Total participants
  - Hours of meetings
- Footer with quick links

**Visual Style**:
- Full-screen gradient background
- Floating glass cards for features
- Animated gradient buttons
- Smooth scroll animations

### 2. Browse/Discover Meetings Page
**Purpose**: Browse all available meetings with advanced filtering

**Header Section**:
- Back button (arrow icon in glass circle)
- Page title: "Discover Meetings"
- Subtitle: "Browse meetings, webinars, classes, and events"
- "Create Meeting" button (top right, gradient with glow)

**Search & Filters**:
- Search bar with magnifying glass icon (glass panel, full width)
- Filter toggle button with funnel icon
- View mode toggles: Grid / List / Calendar icons
- Expandable filter panel showing:
  - Type filter: Meeting, Webinar, Class, Event, All
  - Status filter: Live Now, Upcoming, Recorded, All
  - Category filter: Gaming, Study, Music, Social, Work, Other, All
  - Sort dropdown: Most Popular, Starting Soon, Recently Created, Alphabetical

**Meeting Cards (Grid View)**:
Each card is a glass panel with:
- Top section:
  - Type badge (left): colored pill with icon (💼 Meeting, 🎤 Webinar, 📚 Class, 🎉 Event)
  - Status badge (right): colored pill with icon (🔴 Live Now, ⏰ Upcoming, ✓ Ended, 📹 Recorded)
- Meeting title (bold, large)
- Description (2 lines, truncated)
- Creator info:
  - Avatar (circular, 32px)
  - Creator name
- Participant count: 👥 5/100
- Tags (if any): #tag1 #tag2 (small pills)
- Hover effect: slight scale up, increased glow
- Click: Navigate to meeting details/join page

**Empty State**:
- Large calendar icon (📅)
- "No meetings found" message
- "Try adjusting your filters or create a new meeting!" subtext

**Loading State**:
- Spinning loader with brand colors
- "Loading meetings..." text

### 3. Create Meeting Modal
**Purpose**: Form to create a new meeting

**Modal Design**:
- Large glass modal (centered, max-width 600px)
- Close button (X icon, top right)
- Title: "Create New Meeting"

**Form Fields**:
1. Meeting Name (required)
   - Text input with glass styling
   - Placeholder: "Enter meeting name"

2. Description (optional)
   - Textarea with glass styling
   - Placeholder: "Describe your meeting"
   - Max 500 characters

3. Category (required)
   - Dropdown or button group
   - Options: Gaming, Study, Music, Social, Work, Other

4. Type (required)
   - Button group with icons
   - Options: Meeting 💼, Webinar 🎤, Class 📚, Event 🎉

5. Max Participants
   - Number input or slider
   - Range: 2-100
   - Default: 10

6. Privacy
   - Toggle switch
   - Public (anyone can join) / Private (invite only)

7. Settings (expandable section):
   - Allow screen sharing (toggle, default: on)
   - Allow recording (toggle, default: off)
   - Require approval to join (toggle, default: off)

8. Tags (optional)
   - Tag input (add multiple tags)
   - Max 5 tags

**Actions**:
- "Cancel" button (glass, secondary)
- "Create Meeting" button (gradient, primary)

**Validation**:
- Show error messages below fields
- Disable create button until required fields are filled

### 4. Meeting Join/Preview Page
**Purpose**: Preview meeting details before joining

**Layout**:
- Back button to browse page
- Meeting header section:
  - Meeting title (large, bold)
  - Type and status badges
  - Creator info with avatar
  - Created date
  - Category tag

**Meeting Details Card** (glass panel):
- Description (full text)
- Participant count: 👥 5/100
- Duration (if ongoing): ⏱️ 45 minutes
- Recording status (if applicable): 📹 Recording
- Tags section

**Settings Info**:
- Screen sharing: ✓ Allowed / ✗ Not allowed
- Recording: ✓ Enabled / ✗ Disabled
- Join mode: 🔓 Open / 🔒 Requires approval

**Actions**:
- Large "Join Meeting" button (gradient, full width, pulsing animation)
- "Copy Meeting Link" button (glass, with copy icon)
- "Share" button (glass, with share icon)

**Participants List** (if visible):
- Scrollable list of current participants
- Avatar + name for each
- Owner/Moderator badges

### 5. Active Meeting Room
**Purpose**: Main meeting interface with video/audio

**Layout Structure**:
```
┌─────────────────────────────────────────┐
│  Header (Meeting title, timer, code)   │
├─────────────────────────────────────────┤
│                                         │
│                                         │
│        Video Grid / Main View           │
│        (Participant tiles)              │
│                                         │
│                                         │
├─────────────────────────────────────────┤
│  Bottom Controls Bar                    │
└─────────────────────────────────────────┘
```

**Header Bar** (glass panel, top):
- Meeting title (left)
- Session duration timer (center): ⏱️ 00:45:32
- Meeting code (right): CODE: ABC123
- Participant count: 👥 5
- "End Meeting" button (red, owner only)

**Video Grid**:
- Responsive grid layout (1-4 columns based on participant count)
- Each participant tile:
  - Video feed (or avatar if camera off)
  - Name overlay (bottom)
  - Microphone icon (muted/unmuted indicator)
  - Speaking indicator (green border pulse when speaking)
  - Pin icon (hover): pin to main view
  - More options menu (hover): mute, kick (moderator only)

**Screen Share View**:
- When someone shares screen:
  - Main area shows shared screen (large)
  - Participant videos in sidebar (small tiles)
  - "Stop Sharing" button (if you're sharing)

**Bottom Controls Bar** (glass panel, fixed bottom):
Left section:
- 🎤 Microphone toggle (red when muted)
- 🎥 Camera toggle (red when off)
- 🖥️ Screen share button
- ⚙️ Settings dropdown (audio/video device selection)

Center section:
- 💬 Chat toggle (shows unread count badge)
- 👥 Participants list toggle
- ✋ Raise hand button
- 📊 Polls button (moderator)
- ❓ Q&A button

Right section:
- 📹 Record button (moderator only, red dot when recording)
- 🔒 Lock meeting (moderator only)
- 📤 Share/Invite button
- 🚪 Leave meeting button (red)

**Sidebar Panels** (slide in from right):
- **Chat Panel**:
  - Message list (scrollable)
  - Each message: avatar, name, timestamp, text
  - Input box at bottom
  - Send button

- **Participants Panel**:
  - Search participants
  - List of participants with:
    - Avatar + name
    - Microphone/camera status icons
    - Role badge (Owner/Moderator/Participant)
    - Hand raised indicator
    - More options (moderator): Mute, Make moderator, Remove

- **Q&A Panel**:
  - Submit question form
  - Questions list:
    - Question text
    - Upvote button with count
    - Answer (if answered)
    - Mark as answered (moderator)

- **Polls Panel**:
  - Active poll display:
    - Question
    - Options with radio buttons
    - Vote button
    - Results (after voting or poll closed)
  - Create poll form (moderator):
    - Question input
    - Add options (2-5)
    - Launch poll button

### 6. Meeting Settings Modal
**Purpose**: Configure audio/video devices

**Sections**:
1. **Video Settings**:
   - Camera preview (live feed)
   - Camera device dropdown
   - Video quality slider
   - Background blur toggle

2. **Audio Settings**:
   - Microphone device dropdown
   - Microphone test (volume indicator)
   - Speaker device dropdown
   - Speaker test button
   - Echo cancellation toggle
   - Noise suppression toggle

3. **General Settings**:
   - Display name input
   - Join with mic muted (toggle)
   - Join with camera off (toggle)

**Actions**:
- "Cancel" button
- "Save Settings" button

### 7. Recording Controls (Moderator Only)
**Purpose**: Control meeting recording

**Recording Bar** (appears when recording):
- 🔴 REC indicator (pulsing red dot)
- Recording duration: 00:15:32
- Pause button
- Stop button
- Recording size: 45 MB

**Recording Management Panel**:
- List of recordings:
  - Thumbnail
  - Recording name
  - Duration
  - File size
  - Date created
  - Download button
  - Delete button

### 8. Breakout Rooms (Advanced Feature)
**Purpose**: Split participants into smaller groups

**Breakout Rooms Modal**:
- Number of rooms selector (2-10)
- Assignment method:
  - Automatic (random)
  - Manual (drag and drop participants)
- Room duration timer
- "Create Rooms" button

**Active Breakout Rooms View**:
- List of rooms with participant counts
- "Broadcast Message" to all rooms
- "Close Rooms" button
- Timer showing time remaining

### 9. Waiting Room (If Enabled)
**Purpose**: Hold participants before admitting

**Waiting Screen** (Participant View):
- "Waiting for host to let you in..." message
- Meeting name
- Animated waiting indicator
- "Leave" button

**Waiting Room Panel** (Host View):
- List of waiting participants:
  - Avatar + name
  - "Admit" button (green)
  - "Deny" button (red)
- "Admit All" button (top)

### 10. Post-Meeting Summary
**Purpose**: Show meeting statistics after ending

**Summary Card** (glass panel):
- Meeting title
- Duration: ⏱️ 1h 23m
- Participants: 👥 12 people joined
- Recording: 📹 Available (if recorded)
- Chat transcript: 💬 Download
- Attendance report: 📊 Download

**Actions**:
- "View Recording" button
- "Download Report" button
- "Create New Meeting" button
- "Back to Browse" button

## Responsive Design Requirements

### Desktop (1920x1080+)
- Full feature set
- Multi-column layouts
- Sidebar panels
- Grid view for meetings (3-4 columns)

### Tablet (768px - 1024px)
- Adapted layouts (2 columns)
- Collapsible sidebars
- Touch-friendly controls

### Mobile (320px - 767px)
- Single column layouts
- Bottom sheet modals
- Simplified controls
- Swipe gestures
- Full-screen video
- Floating action buttons

## Interaction Patterns

### Hover States
- Cards: scale(1.05) + increased glow
- Buttons: brightness increase + scale
- Icons: color change + slight rotation

### Click/Tap Feedback
- Ripple effect on buttons
- Scale down then up animation
- Color flash for toggles

### Transitions
- All transitions: 200-300ms ease-in-out
- Page transitions: fade + slide
- Modal: fade + scale from center

### Loading States
- Skeleton screens for content
- Spinning loaders for actions
- Progress bars for uploads/downloads

### Error States
- Red border on invalid inputs
- Toast notifications for errors
- Inline error messages below fields

### Success States
- Green checkmark animations
- Toast notifications
- Confetti for milestones

## Accessibility Requirements

- WCAG 2.1 AA compliance
- Keyboard navigation support
- Screen reader friendly
- Focus indicators
- Alt text for images
- ARIA labels
- Color contrast ratios > 4.5:1
- Captions support for videos

## Animation & Motion

### Micro-interactions
- Button press: scale(0.95)
- Toggle switch: slide + color change
- Checkbox: checkmark draw animation
- Radio: circle fill animation

### Page Transitions
- Fade in: opacity 0 → 1
- Slide up: translateY(20px) → 0
- Scale: scale(0.95) → 1

### Attention Grabbers
- Pulse: for notifications, live indicators
- Shake: for errors, invalid actions
- Bounce: for new messages, raised hands

## Icon System
Use these emoji or similar icons consistently:
- 🎥 Video
- 🎤 Microphone
- 🖥️ Screen share
- 💬 Chat
- 👥 Participants
- ✋ Raise hand
- 📊 Polls
- ❓ Q&A
- 📹 Recording
- 🔒 Lock/Security
- ⚙️ Settings
- 📤 Share
- 🚪 Leave/Exit
- ⏱️ Timer
- 📅 Calendar
- 🔴 Live/Recording
- ✓ Success
- ✗ Error

## Technical Specifications

### Framework Compatibility
- React/Vue/Angular compatible
- Tailwind CSS for styling
- Responsive grid system
- CSS custom properties for theming

### Performance
- Lazy load images
- Code splitting for routes
- Optimize video rendering
- Debounce search inputs
- Virtual scrolling for long lists

### Browser Support
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## Additional Notes

- All glass panels should have subtle backdrop blur
- Maintain consistent spacing (4px, 8px, 12px, 16px, 24px, 32px)
- Use smooth gradients for backgrounds
- Ensure all interactive elements have clear hover/active states
- Add loading skeletons for async content
- Include empty states for all lists
- Show appropriate error messages
- Provide visual feedback for all user actions
- Support both light and dark modes
- Use consistent border radius throughout
- Maintain visual hierarchy with size and color
- Group related controls together
- Use progressive disclosure for advanced features

## Deliverables Expected from Google Stitch

1. High-fidelity mockups for all 10 screens
2. Desktop, tablet, and mobile versions
3. Light and dark mode variants
4. Interactive prototype with transitions
5. Component library with reusable elements
6. Design system documentation
7. Responsive breakpoint specifications
8. Animation specifications
9. Accessibility annotations
10. Developer handoff notes

---

**Design Philosophy**: Create a modern, professional, and delightful experience that makes virtual meetings feel seamless and engaging. The glassmorphism aesthetic should feel premium while maintaining excellent usability and accessibility.
