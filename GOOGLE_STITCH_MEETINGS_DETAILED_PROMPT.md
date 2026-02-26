# 🎨 Google Stitch - Professional Meetings Platform UI Design Prompt

## 📋 Table of Contents
1. [Project Overview](#project-overview)
2. [Design System](#design-system)
3. [Screen Specifications](#screen-specifications)
4. [Component Library](#component-library)
5. [Interaction Patterns](#interaction-patterns)
6. [Responsive Guidelines](#responsive-guidelines)
7. [Accessibility Standards](#accessibility-standards)
8. [Animation Specifications](#animation-specifications)
9. [Technical Requirements](#technical-requirements)
10. [Deliverables](#deliverables)

---

## 🎯 Project Overview

### Platform Purpose
Design a complete, enterprise-grade UI for a professional meetings and webinars platform that rivals Zoom, Google Meet, and Microsoft Teams. The platform supports:
- **Meetings**: Standard video conferences (2-100 participants)
- **Webinars**: Large-scale presentations with Q&A (up to 1000 attendees)
- **Classes**: Educational sessions with breakout rooms and polls
- **Events**: Virtual conferences with multiple sessions

### Target Audience
- **Primary**: Business professionals, educators, content creators
- **Secondary**: Students, community organizers, event planners
- **Age Range**: 18-65 years
- **Tech Savviness**: Beginner to Advanced

### Platform Differentiators
1. **Glassmorphism Design**: Modern, premium aesthetic
2. **Intuitive UX**: Minimal learning curve
3. **Advanced Features**: Breakout rooms, polls, Q&A, recording
4. **Accessibility First**: WCAG 2.1 AA compliant
5. **Performance**: Optimized for low bandwidth

### User Journey
```
Landing Page → Browse Meetings → Join/Create → Pre-join Setup → 
Active Meeting → Interact (Chat/Q&A/Polls) → End Meeting → Summary
```

---

## 🎨 Design System

### Brand Identity

#### Color Palette (Exact Hex Values)


**Primary Colors:**
- **Brand Blue**: `#0d59f2` - Used for primary CTAs, links, active states
  - RGB: (13, 89, 242)
  - Usage: 40% of interactive elements
  - Contrast ratio: 4.8:1 on white, 8.2:1 on dark backgrounds

- **Brand Purple**: `#4913ec` - Used for secondary actions, accents, gradients
  - RGB: (73, 19, 236)
  - Usage: 30% of interactive elements
  - Contrast ratio: 5.1:1 on white

**Gradient Combinations:**
```css
/* Primary Gradient (Buttons, Headers) */
background: linear-gradient(135deg, #4913ec 0%, #0d59f2 100%);

/* Background Gradient (Dark Mode) */
background: linear-gradient(135deg, 
  rgba(13, 89, 242, 0.2) 0%, 
  rgba(147, 51, 234, 0.4) 50%, 
  rgba(67, 56, 202, 0.6) 100%
);

/* Background Gradient (Light Mode) */
background: linear-gradient(135deg, 
  #eff6ff 0%, 
  #f3e8ff 50%, 
  #eef2ff 100%
);
```

**Semantic Colors:**
- **Success**: `#10B981` (Emerald 500)
  - Use for: Confirmations, successful actions, online status
  - Icon: ✓ checkmark, 🟢 green dot

- **Warning**: `#F59E0B` (Amber 500)
  - Use for: Cautions, pending states, low battery
  - Icon: ⚠️ warning triangle, 🟡 yellow dot

- **Error**: `#EF4444` (Red 500)
  - Use for: Errors, destructive actions, disconnected status
  - Icon: ✗ cross, 🔴 red dot, ⛔ stop sign

- **Info**: `#3B82F6` (Blue 500)
  - Use for: Information, tips, neutral notifications
  - Icon: ℹ️ info, 💡 lightbulb

**Neutral Colors (Dark Mode):**
- Background: `#0f172a` (Slate 900)
- Surface: `rgba(255, 255, 255, 0.1)` (White 10% opacity)
- Border: `rgba(255, 255, 255, 0.2)` (White 20% opacity)
- Text Primary: `#ffffff` (White)
- Text Secondary: `rgba(255, 255, 255, 0.7)` (White 70% opacity)
- Text Tertiary: `rgba(255, 255, 255, 0.5)` (White 50% opacity)

**Neutral Colors (Light Mode):**
- Background: `#ffffff` (White)
- Surface: `rgba(255, 255, 255, 0.8)` (White 80% opacity)
- Border: `rgba(0, 0, 0, 0.1)` (Black 10% opacity)
- Text Primary: `#0f172a` (Slate 900)
- Text Secondary: `#475569` (Slate 600)
- Text Tertiary: `#94a3b8` (Slate 400)

#### Typography System

**Font Family:**
```css
font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', 
             'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', sans-serif;
```

**Type Scale:**


| Element | Size | Weight | Line Height | Letter Spacing | Usage |
|---------|------|--------|-------------|----------------|-------|
| Display | 48px | 700 | 1.2 | -0.02em | Hero headings |
| H1 | 36px | 700 | 1.2 | -0.01em | Page titles |
| H2 | 30px | 600 | 1.3 | -0.01em | Section headers |
| H3 | 24px | 600 | 1.4 | 0 | Card titles |
| H4 | 20px | 600 | 1.4 | 0 | Subsection headers |
| Body Large | 18px | 400 | 1.6 | 0 | Important body text |
| Body | 16px | 400 | 1.6 | 0 | Default body text |
| Body Small | 14px | 400 | 1.5 | 0 | Secondary text |
| Caption | 12px | 400 | 1.4 | 0.01em | Labels, timestamps |
| Button Large | 16px | 600 | 1 | 0.02em | Primary buttons |
| Button | 14px | 600 | 1 | 0.02em | Secondary buttons |

**Font Weight Usage:**
- 400 (Regular): Body text, descriptions
- 500 (Medium): Emphasized text, labels
- 600 (Semibold): Buttons, headings, important UI elements
- 700 (Bold): Display text, hero headings

#### Glassmorphism Specifications

**Glass Panel (Standard):**
```css
background: rgba(255, 255, 255, 0.1);
backdrop-filter: blur(12px);
-webkit-backdrop-filter: blur(12px);
border: 1px solid rgba(255, 255, 255, 0.2);
border-radius: 16px;
box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
```

**Glass Panel (Elevated):**
```css
background: rgba(255, 255, 255, 0.15);
backdrop-filter: blur(16px);
border: 1px solid rgba(255, 255, 255, 0.3);
border-radius: 20px;
box-shadow: 0 12px 48px rgba(0, 0, 0, 0.15),
            0 0 0 1px rgba(255, 255, 255, 0.1) inset;
```

**Glass Button:**
```css
background: rgba(255, 255, 255, 0.1);
backdrop-filter: blur(8px);
border: 1px solid rgba(255, 255, 255, 0.2);
border-radius: 12px;
transition: all 0.3s ease;

/* Hover State */
&:hover {
  background: rgba(255, 255, 255, 0.2);
  border-color: rgba(255, 255, 255, 0.3);
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}
```

**Gradient Button (Primary):**
```css
background: linear-gradient(135deg, #4913ec 0%, #0d59f2 100%);
border: none;
border-radius: 12px;
box-shadow: 0 0 30px rgba(73, 19, 236, 0.4);
transition: all 0.3s ease;

/* Hover State */
&:hover {
  transform: scale(1.05);
  box-shadow: 0 0 40px rgba(73, 19, 236, 0.6);
}

/* Active State */
&:active {
  transform: scale(0.98);
}
```

#### Spacing System

**Base Unit: 4px**

| Token | Value | Usage |
|-------|-------|-------|
| xs | 4px | Tight spacing, icon padding |
| sm | 8px | Small gaps, compact layouts |
| md | 12px | Default spacing |
| lg | 16px | Card padding, section gaps |
| xl | 24px | Large gaps, section padding |
| 2xl | 32px | Page margins, major sections |
| 3xl | 48px | Hero sections, large spacing |
| 4xl | 64px | Maximum spacing |

**Component Padding:**
- Buttons: 12px 24px (vertical horizontal)
- Cards: 24px
- Modals: 32px
- Page containers: 24px (mobile), 48px (desktop)

#### Border Radius System

| Size | Value | Usage |
|------|-------|-------|
| sm | 8px | Small elements, tags |
| md | 12px | Buttons, inputs |
| lg | 16px | Cards, panels |
| xl | 20px | Large cards, modals |
| 2xl | 24px | Hero sections |
| full | 9999px | Pills, avatars, circular buttons |

#### Shadow System

**Elevation Levels:**


```css
/* Level 1: Subtle (Cards on page) */
box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);

/* Level 2: Raised (Hover states) */
box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);

/* Level 3: Floating (Dropdowns, tooltips) */
box-shadow: 0 8px 32px rgba(0, 0, 0, 0.16);

/* Level 4: Modal (Modals, dialogs) */
box-shadow: 0 16px 64px rgba(0, 0, 0, 0.24);

/* Glow Effect (Primary actions) */
box-shadow: 0 0 30px rgba(73, 19, 236, 0.4);

/* Glow Effect (Success) */
box-shadow: 0 0 20px rgba(16, 185, 129, 0.4);

/* Glow Effect (Error) */
box-shadow: 0 0 20px rgba(239, 68, 68, 0.4);
```

---

## 📱 Screen Specifications

### Screen 1: Meetings Landing Page

**Purpose**: Marketing/welcome page to introduce the platform and drive user action

**Viewport**: Full screen, scrollable

**Layout Structure:**
```
┌─────────────────────────────────────────────────┐
│  Navigation Bar (transparent, fixed)            │
├─────────────────────────────────────────────────┤
│                                                  │
│  Hero Section (full viewport height)            │
│  - Headline                                      │
│  - Subheadline                                   │
│  - CTA Buttons                                   │
│  - Hero Image/Animation                          │
│                                                  │
├─────────────────────────────────────────────────┤
│  Features Grid (3-4 columns)                     │
├─────────────────────────────────────────────────┤
│  Statistics Section                              │
├─────────────────────────────────────────────────┤
│  Use Cases Section                               │
├─────────────────────────────────────────────────┤
│  Footer                                          │
└─────────────────────────────────────────────────┘
```

**Detailed Component Specifications:**

#### Navigation Bar
- **Position**: Fixed top, transparent with blur on scroll
- **Height**: 80px
- **Background**: `rgba(255, 255, 255, 0.05)` with `backdrop-filter: blur(12px)`
- **Border**: Bottom border `1px solid rgba(255, 255, 255, 0.1)`
- **Content**:
  - Logo (left): Brand name "Stitch Meetings" with icon
  - Navigation links (center): Features, Pricing, About, Contact
  - Auth buttons (right): "Sign In" (glass button), "Get Started" (gradient button)

#### Hero Section
- **Height**: 100vh (full viewport)
- **Background**: Animated gradient
  ```css
  background: linear-gradient(135deg, 
    rgba(13, 89, 242, 0.2) 0%, 
    rgba(147, 51, 234, 0.4) 50%, 
    rgba(67, 56, 202, 0.6) 100%
  );
  animation: gradientShift 15s ease infinite;
  ```

**Hero Content (Centered):**
- **Headline**: 
  - Text: "Professional Meetings & Webinars Platform"
  - Font: 48px, weight 700
  - Color: White
  - Animation: Fade in + slide up (0.8s delay)

- **Subheadline**:
  - Text: "Connect, collaborate, and create amazing experiences with HD video, screen sharing, recording, and advanced features"
  - Font: 20px, weight 400
  - Color: `rgba(255, 255, 255, 0.8)`
  - Max width: 600px
  - Animation: Fade in + slide up (1s delay)

- **CTA Buttons** (Horizontal layout, 16px gap):
  1. **Primary CTA**: "Create Meeting"
     - Size: 56px height, 200px width
     - Background: Gradient `#4913ec` to `#0d59f2`
     - Text: 18px, weight 600, white
     - Icon: ➕ Plus icon (left)
     - Shadow: `0 0 40px rgba(73, 19, 236, 0.6)`
     - Hover: Scale 1.05, increased glow
     - Animation: Fade in + slide up (1.2s delay)

  2. **Secondary CTA**: "Browse Meetings"
     - Size: 56px height, 200px width
     - Background: Glass `rgba(255, 255, 255, 0.1)`
     - Border: `1px solid rgba(255, 255, 255, 0.3)`
     - Text: 18px, weight 600, white
     - Icon: 🔍 Search icon (left)
     - Hover: Background `rgba(255, 255, 255, 0.2)`, translate up 2px
     - Animation: Fade in + slide up (1.4s delay)

- **Hero Visual**:
  - Floating mockup of meeting interface
  - Or animated illustration of people in video call
  - Position: Below CTAs or right side (desktop)
  - Animation: Float up and down subtly

#### Features Grid Section
- **Padding**: 120px vertical, 48px horizontal
- **Background**: Slightly darker than hero
- **Layout**: CSS Grid, 3 columns (desktop), 2 columns (tablet), 1 column (mobile)
- **Gap**: 32px

**Feature Card (6-8 cards):**


- **Size**: Auto height, equal width
- **Background**: Glass panel `rgba(255, 255, 255, 0.1)`
- **Padding**: 32px
- **Border radius**: 20px
- **Hover**: Scale 1.03, increased glow
- **Content**:
  - Icon (top): 64px emoji or icon, centered
  - Title: 24px, weight 600, white, centered
  - Description: 16px, weight 400, `rgba(255, 255, 255, 0.7)`, centered
  - Spacing: 16px between elements

**Feature List:**
1. **HD Video Conferencing**
   - Icon: 🎥
   - Title: "Crystal Clear Video"
   - Description: "High-definition video up to 1080p with adaptive quality"

2. **Screen Sharing**
   - Icon: 🖥️
   - Title: "Share Your Screen"
   - Description: "Share entire screen, window, or specific application"

3. **Recording**
   - Icon: 📹
   - Title: "Record Meetings"
   - Description: "Record and save meetings for later viewing"

4. **Breakout Rooms**
   - Icon: 👥
   - Title: "Breakout Rooms"
   - Description: "Split participants into smaller discussion groups"

5. **Live Q&A**
   - Icon: 💬
   - Title: "Interactive Q&A"
   - Description: "Engage audience with questions and upvoting"

6. **Live Polls**
   - Icon: 📊
   - Title: "Real-time Polls"
   - Description: "Create polls and see results instantly"

7. **Waiting Room**
   - Icon: 🚪
   - Title: "Waiting Room"
   - Description: "Control who joins with approval system"

8. **Chat & Reactions**
   - Icon: 💬
   - Title: "Chat & React"
   - Description: "Text chat and emoji reactions during meetings"

#### Statistics Section
- **Padding**: 80px vertical
- **Background**: Solid dark `#0f172a`
- **Layout**: Flex row, 3 columns, centered

**Stat Card (3 cards):**
- **Content**:
  - Number: 72px, weight 700, gradient text
  - Label: 18px, weight 400, `rgba(255, 255, 255, 0.7)`
  - Icon: 48px emoji above number

**Statistics:**
1. **Active Meetings**: "1,234+" with 🎥 icon
2. **Total Participants**: "50,000+" with 👥 icon
3. **Meeting Hours**: "100,000+" with ⏱️ icon

---

### Screen 2: Browse/Discover Meetings Page

**Purpose**: Allow users to discover and filter available meetings

**Viewport**: Full screen with scrollable content

**Layout Structure:**
```
┌─────────────────────────────────────────────────┐
│  Header Bar (fixed)                              │
│  - Back button | Title | Create button           │
├─────────────────────────────────────────────────┤
│  Search & Controls Bar                           │
│  - Search input | Filter button | View toggles   │
├─────────────────────────────────────────────────┤
│  [Filters Panel - Expandable]                    │
│  - Type | Status | Category | Sort               │
├─────────────────────────────────────────────────┤
│                                                  │
│  Meetings Grid/List (scrollable)                 │
│  - Meeting cards                                 │
│                                                  │
└─────────────────────────────────────────────────┘
```

**Detailed Component Specifications:**

#### Header Bar
- **Height**: 80px
- **Background**: Glass panel with blur
- **Padding**: 24px horizontal
- **Layout**: Flex row, space-between

**Left Section:**
- **Back Button**:
  - Size: 48px × 48px
  - Background: Glass `rgba(255, 255, 255, 0.1)`
  - Border radius: 12px
  - Icon: ← Arrow (24px, white)
  - Hover: Background `rgba(255, 255, 255, 0.2)`, scale 1.05

**Center Section:**
- **Title**: "Discover Meetings"
  - Font: 32px, weight 700, white
- **Subtitle**: "Browse meetings, webinars, classes, and events"
  - Font: 16px, weight 400, `rgba(255, 255, 255, 0.7)`

**Right Section:**
- **Create Meeting Button**:
  - Size: 48px height, auto width
  - Padding: 0 24px
  - Background: Gradient
  - Text: "Create Meeting" (16px, weight 600)
  - Icon: ➕ Plus (left, 20px)
  - Shadow: Glow effect
  - Hover: Scale 1.05

#### Search & Controls Bar
- **Height**: 72px
- **Padding**: 16px 24px
- **Layout**: Flex row, gap 16px

**Search Input (Flex 1):**
- **Background**: Glass panel
- **Height**: 48px
- **Border radius**: 12px
- **Padding**: 0 16px 0 48px
- **Icon**: 🔍 Magnifying glass (absolute left, 16px from left)
- **Placeholder**: "Search meetings..."
- **Text**: 16px, white
- **Focus**: Border glow with brand color

**Filter Button:**
- **Size**: 48px × 120px
- **Background**: Glass (inactive) or Gradient (active)
- **Border radius**: 12px
- **Icon**: 🔽 Funnel (20px)
- **Text**: "Filters" (16px, weight 600)
- **Layout**: Icon + text horizontal

**View Mode Toggles:**
- **Container**: Glass panel, 48px height
- **Border radius**: 12px
- **Padding**: 4px
- **Layout**: 3 buttons horizontal

**Toggle Buttons (3):**
1. Grid view: ⊞ Icon
2. List view: ☰ Icon
3. Calendar view: 📅 Icon
- **Size**: 40px × 40px each
- **Active**: Background `rgba(255, 255, 255, 0.2)`
- **Inactive**: Transparent
- **Hover**: Background `rgba(255, 255, 255, 0.1)`

#### Filters Panel (Expandable)
- **Height**: Auto (0 when collapsed)
- **Background**: Glass panel
- **Padding**: 24px
- **Border radius**: 16px
- **Margin**: 16px 24px
- **Animation**: Slide down + fade in (0.3s)

**Filter Sections (4 sections):**

**1. Type Filter:**
- **Label**: "Type" (16px, weight 600, white)
- **Options**: All, Meeting, Webinar, Class, Event
- **Layout**: Flex wrap, gap 8px
- **Button Style**:
  - Padding: 12px 20px
  - Border radius: 8px
  - Background: Glass (inactive) or Gradient (active)
  - Text: 14px, weight 600
  - Hover: Scale 1.02

**2. Status Filter:**
- **Label**: "Status"
- **Options**: All, Live Now, Upcoming, Recorded
- **Same button style as Type**

**3. Category Filter:**
- **Label**: "Category"
- **Options**: All, Gaming, Study, Music, Social, Work, Other
- **Same button style**

**4. Sort Dropdown:**
- **Label**: "Sort By"
- **Select Element**:
  - Width: 250px
  - Height: 40px
  - Background: Glass
  - Border radius: 8px
  - Padding: 0 16px
  - Options: Most Popular, Starting Soon, Recently Created, Alphabetical

#### Meetings Grid (Grid View Mode)
- **Layout**: CSS Grid
- **Columns**: 3 (desktop), 2 (tablet), 1 (mobile)
- **Gap**: 24px
- **Padding**: 24px

**Meeting Card:**


- **Size**: Auto height, equal width
- **Background**: Glass panel
- **Border radius**: 16px
- **Padding**: 20px
- **Cursor**: Pointer
- **Hover**: Scale 1.03, increased glow, background `rgba(255, 255, 255, 0.15)`
- **Transition**: All 0.3s ease

**Card Content Structure:**

**Top Section (Badges):**
- **Layout**: Flex row, space-between
- **Left**: Type badge
- **Right**: Status badge

**Type Badge:**
- **Size**: Auto width, 28px height
- **Padding**: 6px 12px
- **Border radius**: 6px
- **Border**: 1px solid (matching color)
- **Layout**: Icon + text
- **Variants**:
  - Meeting: `bg-blue-500/30 text-blue-400 border-blue-400/50` 💼
  - Webinar: `bg-purple-500/30 text-purple-400 border-purple-400/50` 🎤
  - Class: `bg-green-500/30 text-green-400 border-green-400/50` 📚
  - Event: `bg-orange-500/30 text-orange-400 border-orange-400/50` 🎉

**Status Badge:**
- **Same size and style as Type badge**
- **Variants**:
  - Live Now: `bg-red-500/30 text-red-400 border-red-400/50` 🔴
  - Upcoming: `bg-yellow-500/30 text-yellow-400 border-yellow-400/50` ⏰
  - Ended: `bg-gray-500/30 text-gray-400 border-gray-400/50` ✓
  - Recorded: `bg-purple-500/30 text-purple-400 border-purple-400/50` 📹

**Title Section:**
- **Margin top**: 16px
- **Title**: 
  - Font: 20px, weight 600, white
  - Max lines: 2
  - Overflow: Ellipsis
- **Description**:
  - Font: 14px, weight 400, `rgba(255, 255, 255, 0.7)`
  - Max lines: 2
  - Overflow: Ellipsis
  - Margin top: 8px

**Creator Section:**
- **Margin top**: 16px
- **Layout**: Flex row, gap 12px, align center

**Avatar:**
- **Size**: 32px × 32px
- **Border radius**: Full (circular)
- **Border**: 2px solid `rgba(255, 255, 255, 0.2)`
- **Image**: Creator's avatar or gradient placeholder

**Creator Info:**
- **Name**: 14px, weight 500, `rgba(255, 255, 255, 0.9)`
- **Handle**: 12px, weight 400, `rgba(255, 255, 255, 0.6)`

**Stats Section:**
- **Margin top**: 16px
- **Layout**: Flex row, space-between

**Participant Count:**
- **Icon**: 👥 (16px)
- **Text**: "5/100" (14px, `rgba(255, 255, 255, 0.7)`)

**Duration (if live):**
- **Icon**: ⏱️ (16px)
- **Text**: "45 min" (14px, `rgba(255, 255, 255, 0.7)`)

**Tags Section (if tags exist):**
- **Margin top**: 12px
- **Layout**: Flex wrap, gap 8px
- **Max tags shown**: 3

**Tag:**
- **Padding**: 4px 10px
- **Background**: `rgba(255, 255, 255, 0.1)`
- **Border radius**: 6px
- **Text**: 12px, `rgba(255, 255, 255, 0.7)`
- **Format**: "#tagname"

**Empty State:**
- **Container**: Glass panel, centered
- **Padding**: 80px 40px
- **Content**:
  - Icon: 📅 (96px)
  - Title: "No meetings found" (24px, weight 600, white)
  - Subtitle: "Try adjusting your filters or create a new meeting!" (16px, `rgba(255, 255, 255, 0.7)`)
  - Spacing: 16px between elements

**Loading State:**
- **Container**: Centered
- **Spinner**: 
  - Size: 48px
  - Border: 4px
  - Color: Gradient (animated rotation)
- **Text**: "Loading meetings..." (16px, `rgba(255, 255, 255, 0.7)`)
- **Spacing**: 16px between spinner and text

---

### Screen 3: Create Meeting Modal

**Purpose**: Form to create/schedule a new meeting

**Modal Specifications:**
- **Size**: 600px width, auto height (max 90vh)
- **Position**: Centered on screen
- **Background**: Glass panel with strong blur
- **Border radius**: 24px
- **Padding**: 32px
- **Shadow**: Level 4 (modal shadow)
- **Backdrop**: `rgba(0, 0, 0, 0.6)` with blur

**Modal Structure:**
```
┌─────────────────────────────────────┐
│  Header (Title + Close button)      │
├─────────────────────────────────────┤
│                                     │
│  Form Fields (scrollable)           │
│  - Meeting Name                     │
│  - Description                      │
│  - Category                         │
│  - Type                             │
│  - Max Participants                 │
│  - Privacy                          │
│  - Settings (expandable)            │
│  - Tags                             │
│                                     │
├─────────────────────────────────────┤
│  Actions (Cancel | Create)          │
└─────────────────────────────────────┘
```

**Header:**
- **Layout**: Flex row, space-between
- **Title**: "Create New Meeting" (28px, weight 700, white)
- **Close Button**:
  - Size: 40px × 40px
  - Background: `rgba(255, 255, 255, 0.1)`
  - Border radius: 8px
  - Icon: ✕ (20px, white)
  - Hover: Background `rgba(255, 255, 255, 0.2)`, rotate 90deg

**Form Fields:**

**1. Meeting Name (Required):**
- **Label**: "Meeting Name" (14px, weight 600, white)
- **Required indicator**: Red asterisk
- **Input**:
  - Height: 48px
  - Background: `rgba(255, 255, 255, 0.05)`
  - Border: 1px solid `rgba(255, 255, 255, 0.2)`
  - Border radius: 12px
  - Padding: 0 16px
  - Text: 16px, white
  - Placeholder: "Enter meeting name"
  - Focus: Border color brand blue, glow effect
- **Error state**: Red border, error message below
- **Margin bottom**: 20px

**2. Description (Optional):**
- **Label**: "Description" (14px, weight 600, white)
- **Textarea**:
  - Height: 96px
  - Same styling as input
  - Resize: Vertical only
  - Placeholder: "Describe your meeting (optional)"
  - Max length: 500 characters
- **Character count**: "0/500" (12px, `rgba(255, 255, 255, 0.5)`, right-aligned)
- **Margin bottom**: 20px

**3. Category (Required):**
- **Label**: "Category" (14px, weight 600, white)
- **Button Group**:
  - Layout: Flex wrap, gap 8px
  - Options: Gaming, Study, Music, Social, Work, Other

**Category Button:**
- **Size**: Auto width, 40px height
- **Padding**: 0 20px
- **Border radius**: 10px
- **Background**: Glass (inactive) or Gradient (active)
- **Text**: 14px, weight 600
- **Icon**: Emoji (20px, left)
  - Gaming: 🎮
  - Study: 📚
  - Music: 🎵
  - Social: 👥
  - Work: 💼
  - Other: ⭐
- **Margin bottom**: 20px

**4. Type (Required):**
- **Label**: "Meeting Type" (14px, weight 600, white)
- **Button Group**: Same as Category
- **Options**:
  - Meeting 💼
  - Webinar 🎤
  - Class 📚
  - Event 🎉
- **Margin bottom**: 20px

**5. Max Participants:**
- **Label**: "Maximum Participants" (14px, weight 600, white)
- **Slider**:
  - Width: 100%
  - Height: 6px
  - Track: `rgba(255, 255, 255, 0.2)`
  - Thumb: 20px circle, gradient
  - Range: 2-100
  - Default: 10
- **Value display**: "10 participants" (16px, weight 600, white, centered)
- **Margin bottom**: 20px

**6. Privacy:**
- **Label**: "Privacy" (14px, weight 600, white)
- **Toggle Switch**:
  - Width: 56px
  - Height: 32px
  - Border radius: Full
  - Background: Gray (off) or Gradient (on)
  - Thumb: 28px circle, white
  - Animation: Slide + color change (0.3s)
- **Labels**:
  - Left: "Private" (14px)
  - Right: "Public" (14px)
- **Description**: "Public meetings can be discovered by anyone" (12px, `rgba(255, 255, 255, 0.6)`)
- **Margin bottom**: 20px

**7. Settings (Expandable Section):**
- **Header**: 
  - Text: "Advanced Settings" (14px, weight 600, white)
  - Icon: ▼ Chevron (rotates when expanded)
  - Clickable to expand/collapse
- **Content** (when expanded):
  - Padding: 16px
  - Background: `rgba(255, 255, 255, 0.05)`
  - Border radius: 12px

**Settings Options (3 toggles):**


1. **Allow Screen Sharing**
   - Toggle switch (same style as Privacy)
   - Default: ON
   - Label: "Allow screen sharing"

2. **Allow Recording**
   - Toggle switch
   - Default: OFF
   - Label: "Allow recording"

3. **Require Approval to Join**
   - Toggle switch
   - Default: OFF
   - Label: "Require approval to join (Waiting room)"

- **Margin bottom**: 20px

**8. Tags (Optional):**
- **Label**: "Tags" (14px, weight 600, white)
- **Tag Input**:
  - Height: 48px
  - Background: `rgba(255, 255, 255, 0.05)`
  - Border: 1px solid `rgba(255, 255, 255, 0.2)`
  - Border radius: 12px
  - Padding: 8px 16px
  - Placeholder: "Add tags (press Enter)"
- **Tag Display** (below input):
  - Layout: Flex wrap, gap 8px
  - Max tags: 5

**Tag Chip:**
- **Padding**: 6px 12px
- **Background**: Gradient
- **Border radius**: 8px
- **Text**: 14px, weight 500, white
- **Remove button**: ✕ icon (hover to show)
- **Animation**: Fade in + scale

**Actions Bar:**
- **Margin top**: 32px
- **Layout**: Flex row, gap 16px, justify end

**Cancel Button:**
- **Size**: 48px height, 120px width
- **Background**: Glass
- **Border**: 1px solid `rgba(255, 255, 255, 0.2)`
- **Text**: "Cancel" (16px, weight 600, white)
- **Hover**: Background `rgba(255, 255, 255, 0.2)`

**Create Button:**
- **Size**: 48px height, 160px width
- **Background**: Gradient
- **Text**: "Create Meeting" (16px, weight 600, white)
- **Icon**: ➕ Plus (left)
- **Shadow**: Glow effect
- **Hover**: Scale 1.05
- **Disabled state**: Opacity 0.5, cursor not-allowed

**Validation:**
- Show red border on invalid fields
- Display error message below field (12px, red)
- Disable Create button until required fields valid
- Show toast notification on successful creation

---

### Screen 4: Meeting Join/Preview Page

**Purpose**: Preview meeting details before joining

**Layout Structure:**
```
┌─────────────────────────────────────────────────┐
│  Header (Back button + Meeting title)           │
├─────────────────────────────────────────────────┤
│                                                  │
│  Meeting Hero Section                            │
│  - Title, badges, creator                        │
│                                                  │
├─────────────────────────────────────────────────┤
│  Two Column Layout                               │
│  ┌──────────────────┬──────────────────┐        │
│  │  Left Column     │  Right Column    │        │
│  │  - Details       │  - Join Card     │        │
│  │  - Description   │  - Participants  │        │
│  │  - Settings      │                  │        │
│  └──────────────────┴──────────────────┘        │
│                                                  │
└─────────────────────────────────────────────────┘
```

**Header:**
- **Height**: 80px
- **Background**: Glass panel
- **Padding**: 24px
- **Layout**: Flex row, align center, gap 16px

**Back Button:**
- Same style as Browse page back button

**Meeting Title:**
- **Font**: 28px, weight 700, white
- **Max width**: 70%
- **Overflow**: Ellipsis

**Meeting Hero Section:**
- **Padding**: 48px 24px
- **Background**: Gradient overlay
- **Layout**: Centered content

**Badges Row:**
- **Layout**: Flex row, gap 12px, justify center
- **Type Badge**: Same as Browse page
- **Status Badge**: Same as Browse page
- **Category Badge**: 
  - Same style as Type badge
  - Shows category (Gaming, Study, etc.)

**Creator Section:**
- **Margin top**: 24px
- **Layout**: Flex row, gap 16px, justify center, align center

**Creator Avatar:**
- **Size**: 48px × 48px
- **Border radius**: Full
- **Border**: 2px solid white

**Creator Info:**
- **Name**: 20px, weight 600, white
- **Handle**: 16px, weight 400, `rgba(255, 255, 255, 0.7)`
- **Join date**: 14px, weight 400, `rgba(255, 255, 255, 0.6)`

**Two Column Layout:**
- **Padding**: 48px 24px
- **Gap**: 32px
- **Layout**: Grid 2 columns (desktop), 1 column (mobile)
- **Column ratio**: 2:1 (left wider)

**Left Column - Details Card:**
- **Background**: Glass panel
- **Border radius**: 20px
- **Padding**: 32px

**Description Section:**
- **Title**: "About this meeting" (20px, weight 600, white)
- **Description**: 16px, weight 400, `rgba(255, 255, 255, 0.8)`, line-height 1.6
- **Margin bottom**: 24px

**Stats Grid:**
- **Layout**: Grid 2 columns, gap 16px
- **Margin bottom**: 24px

**Stat Item:**
- **Layout**: Flex row, gap 12px, align center
- **Icon**: 24px emoji
- **Label**: 14px, `rgba(255, 255, 255, 0.6)`
- **Value**: 16px, weight 600, white

**Stats:**
1. **Participants**: 👥 "5/100 joined"
2. **Duration**: ⏱️ "45 minutes" (if live)
3. **Created**: 📅 "2 hours ago"
4. **Recording**: 📹 "Enabled" or "Disabled"

**Settings Section:**
- **Title**: "Meeting Settings" (18px, weight 600, white)
- **Margin top**: 24px
- **Layout**: Vertical list, gap 12px

**Setting Item:**
- **Layout**: Flex row, gap 12px, align center
- **Icon**: 20px (✓ or ✗)
- **Text**: 16px, weight 400, white
- **Color**: Green (allowed) or Red (not allowed)

**Settings:**
1. ✓ "Screen sharing allowed"
2. ✓ "Recording enabled"
3. ✗ "Waiting room required"
4. ✓ "Chat enabled"

**Tags Section:**
- **Margin top**: 24px
- **Title**: "Tags" (18px, weight 600, white)
- **Tags**: Same style as Create modal

**Right Column - Join Card:**
- **Background**: Glass panel with stronger glow
- **Border radius**: 20px
- **Padding**: 32px
- **Position**: Sticky (stays visible on scroll)

**Join Button (Primary):**
- **Width**: 100%
- **Height**: 64px
- **Background**: Gradient with pulsing animation
- **Text**: "Join Meeting" (20px, weight 700, white)
- **Icon**: 🎥 Video (left, 28px)
- **Shadow**: Strong glow
- **Animation**: Pulse (scale 1 to 1.02, infinite)
- **Hover**: Scale 1.05, increased glow
- **Margin bottom**: 16px

**Meeting Code Section:**
- **Background**: `rgba(255, 255, 255, 0.05)`
- **Border radius**: 12px
- **Padding**: 16px
- **Margin bottom**: 16px

**Code Display:**
- **Label**: "Meeting Code" (12px, `rgba(255, 255, 255, 0.6)`)
- **Code**: "ABC123" (24px, weight 700, white, monospace)
- **Copy Button**: 
  - Icon: 📋 (20px)
  - Position: Absolute right
  - Hover: Show tooltip "Copy"

**Action Buttons:**
- **Layout**: Vertical stack, gap 12px

**Copy Link Button:**
- **Width**: 100%
- **Height**: 48px
- **Background**: Glass
- **Text**: "Copy Meeting Link" (16px, weight 600, white)
- **Icon**: 🔗 Link (left)
- **Hover**: Background `rgba(255, 255, 255, 0.2)`

**Share Button:**
- **Same style as Copy Link**
- **Text**: "Share Meeting"
- **Icon**: 📤 Share

**Participants List:**
- **Margin top**: 24px
- **Title**: "Participants (5)" (16px, weight 600, white)
- **Max height**: 300px
- **Overflow**: Scroll
- **Margin top**: 12px

**Participant Item:**
- **Layout**: Flex row, gap 12px, align center
- **Padding**: 12px
- **Border radius**: 8px
- **Hover**: Background `rgba(255, 255, 255, 0.05)`

**Participant Avatar:**
- **Size**: 32px × 32px
- **Border radius**: Full

**Participant Info:**
- **Name**: 14px, weight 500, white
- **Role Badge**: 
  - Text: "Owner" or "Moderator" (if applicable)
  - Size: 10px
  - Padding: 2px 6px
  - Background: Gradient
  - Border radius**: 4px

**Status Indicators:**
- **Microphone**: 🎤 (muted) or 🔇 (unmuted)
- **Camera**: 🎥 (on) or 📷 (off)

---

### Screen 5: Active Meeting Room (Main Interface)

**Purpose**: Main meeting interface with video/audio communication

**Layout Structure:**
```
┌─────────────────────────────────────────────────┐
│  Top Bar (Meeting info, timer, controls)        │
├─────────────────────────────────────────────────┤
│                                                  │
│                                                  │
│         Video Grid / Screen Share View           │
│         (Participant video tiles)                │
│                                                  │
│                                                  │
├─────────────────────────────────────────────────┤
│  Bottom Controls Bar (Mic, Camera, etc.)        │
└─────────────────────────────────────────────────┘
│  Sidebar Panel (Chat/Participants/Q&A/Polls)    │
└─────────────────────────────────────────────────┘
```

**Top Bar:**
- **Height**: 72px
- **Background**: Glass panel with strong blur
- **Padding**: 16px 24px
- **Position**: Fixed top
- **Z-index**: 100
- **Layout**: Flex row, space-between

**Left Section:**
- **Meeting Title**: 18px, weight 600, white, max-width 300px, ellipsis
- **Participant Count**: 👥 "5 participants" (14px, `rgba(255, 255, 255, 0.7)`)

**Center Section:**
- **Timer**: ⏱️ "00:45:32" (20px, weight 600, white, monospace)
- **Recording Indicator** (if recording):
  - 🔴 Red dot (pulsing)
  - Text: "REC" (14px, weight 700, red)

**Right Section:**
- **Meeting Code**: 
  - Background: `rgba(255, 255, 255, 0.1)`
  - Padding: 8px 16px
  - Border radius: 8px
  - Text: "CODE: ABC123" (14px, weight 600, white)
  - Copy icon (hover)

- **End Meeting Button** (Owner only):
  - Size: 40px height, auto width
  - Padding: 0 20px
  - Background: Red gradient
  - Text: "End" (14px, weight 600, white)
  - Icon: 🚪 (left)
  - Hover: Scale 1.05

**Video Grid:**
- **Position**: Absolute, fills space between top and bottom bars
- **Background**: Dark `#0f172a`
- **Padding**: 16px
- **Layout**: CSS Grid, responsive columns

**Grid Layouts by Participant Count:**
- 1 participant: 1 column (full screen)
- 2-4 participants: 2×2 grid
- 5-9 participants: 3×3 grid
- 10-16 participants: 4×4 grid
- 17+ participants: Scrollable grid

**Participant Video Tile:**


- **Aspect ratio**: 16:9
- **Background**: Black (when video off) or video feed
- **Border radius**: 12px
- **Overflow**: Hidden
- **Position**: Relative

**Video Tile Content:**

**Video Feed / Avatar:**
- If camera on: Video element (100% width/height, object-fit: cover)
- If camera off: 
  - Gradient background
  - Large avatar (96px) centered
  - Or initials in circle

**Name Overlay (Bottom):**
- **Position**: Absolute bottom
- **Background**: `rgba(0, 0, 0, 0.7)` with blur
- **Padding**: 8px 12px
- **Width**: 100%
- **Text**: 14px, weight 600, white
- **Max width**: 80%
- **Overflow**: Ellipsis

**Status Indicators (Top Right):**
- **Position**: Absolute top right
- **Padding**: 8px
- **Layout**: Flex row, gap 4px

**Microphone Icon:**
- **Size**: 24px
- **Color**: White (unmuted) or Red (muted)
- **Background**: `rgba(0, 0, 0, 0.6)`
- **Border radius**: 6px
- **Padding**: 4px
- **Icon**: 🎤 or 🔇

**Speaking Indicator:**
- **Border**: 3px solid green (pulsing)
- **Animation**: Pulse when user is speaking
- **Applied to**: Entire tile border

**Pin Icon (Top Left, on hover):**
- **Size**: 32px
- **Background**: `rgba(0, 0, 0, 0.6)`
- **Border radius**: 6px
- **Icon**: 📌 (20px, white)
- **Hover**: Background `rgba(0, 0, 0, 0.8)`
- **Click**: Pin video to main view

**More Options Menu (Top Left, on hover):**
- **Size**: 32px
- **Background**: `rgba(0, 0, 0, 0.6)`
- **Icon**: ⋮ Three dots
- **Click**: Show dropdown menu

**Dropdown Menu:**
- **Background**: Glass panel
- **Border radius**: 8px
- **Padding**: 8px
- **Shadow**: Level 3
- **Options** (Moderator only):
  - "Mute participant"
  - "Turn off camera"
  - "Make moderator"
  - "Remove from meeting"

**Screen Share View:**
When someone shares screen, layout changes:

**Main Area (80% width):**
- **Shared screen**: Large view, centered
- **Background**: Black
- **Border radius**: 12px

**Sidebar (20% width, right):**
- **Participant tiles**: Smaller (stacked vertically)
- **Scrollable**: If many participants
- **Same tile design**: But smaller (150px height)

**Stop Sharing Button** (if you're sharing):
- **Position**: Fixed bottom center
- **Size**: 56px height, auto width
- **Padding**: 0 32px
- **Background**: Red gradient
- **Text**: "Stop Sharing" (16px, weight 600, white)
- **Icon**: 🛑 Stop (left)
- **Shadow**: Strong glow
- **Animation**: Pulse

**Bottom Controls Bar:**
- **Height**: 88px
- **Background**: Glass panel with strong blur
- **Padding**: 16px 24px
- **Position**: Fixed bottom
- **Z-index**: 100
- **Layout**: Flex row, space-between

**Left Section (Primary Controls):**
- **Layout**: Flex row, gap 12px

**Control Button (Standard):**
- **Size**: 56px × 56px
- **Border radius**: 12px
- **Background**: `rgba(255, 255, 255, 0.1)`
- **Border**: 1px solid `rgba(255, 255, 255, 0.2)`
- **Icon**: 28px, white
- **Hover**: Background `rgba(255, 255, 255, 0.2)`, scale 1.05
- **Active/On**: Background gradient
- **Muted/Off**: Background red, icon white

**Microphone Button:**
- **Icon**: 🎤 (unmuted) or 🔇 (muted)
- **State**: Toggle
- **Muted**: Red background
- **Tooltip**: "Mute" or "Unmute"

**Camera Button:**
- **Icon**: 🎥 (on) or 📷 (off)
- **State**: Toggle
- **Off**: Red background
- **Tooltip**: "Turn off camera" or "Turn on camera"

**Screen Share Button:**
- **Icon**: 🖥️
- **State**: Toggle
- **Active**: Gradient background
- **Tooltip**: "Share screen" or "Stop sharing"

**Settings Button:**
- **Icon**: ⚙️
- **Click**: Open settings modal
- **Tooltip**: "Settings"

**Center Section (Secondary Controls):**
- **Layout**: Flex row, gap 12px

**Chat Button:**
- **Icon**: 💬
- **Badge**: Unread count (if any)
  - Position: Absolute top right
  - Size: 20px × 20px
  - Background: Red
  - Text: Count (10px, white, weight 700)
  - Border radius: Full
- **Click**: Toggle chat sidebar
- **Active**: Gradient background
- **Tooltip**: "Chat"

**Participants Button:**
- **Icon**: 👥
- **Text**: Count "5" (12px, below icon)
- **Click**: Toggle participants sidebar
- **Active**: Gradient background
- **Tooltip**: "Participants"

**Raise Hand Button:**
- **Icon**: ✋
- **State**: Toggle
- **Active**: Yellow background, pulsing
- **Tooltip**: "Raise hand" or "Lower hand"

**Polls Button** (Moderator only):
- **Icon**: 📊
- **Click**: Toggle polls sidebar
- **Tooltip**: "Polls"

**Q&A Button:**
- **Icon**: ❓
- **Badge**: Unanswered questions count
- **Click**: Toggle Q&A sidebar
- **Tooltip**: "Q&A"

**Right Section (Meeting Controls):**
- **Layout**: Flex row, gap 12px

**Record Button** (Moderator only):
- **Size**: 56px × 56px
- **Icon**: 📹
- **State**: Toggle
- **Recording**: Red background, pulsing dot
- **Tooltip**: "Start recording" or "Stop recording"

**Lock Meeting Button** (Moderator only):
- **Icon**: 🔒 (locked) or 🔓 (unlocked)
- **State**: Toggle
- **Tooltip**: "Lock meeting" or "Unlock meeting"

**Share/Invite Button:**
- **Icon**: 📤
- **Click**: Show share modal
- **Tooltip**: "Invite participants"

**Leave Meeting Button:**
- **Size**: 56px height, auto width
- **Padding**: 0 24px
- **Background**: Red gradient
- **Text**: "Leave" (16px, weight 600, white)
- **Icon**: 🚪 (left)
- **Hover**: Scale 1.05
- **Click**: Show confirmation modal

**Sidebar Panel (Slide-in from right):**
- **Width**: 400px (desktop), 100% (mobile)
- **Height**: Calc(100vh - top bar - bottom bar)
- **Background**: Glass panel
- **Position**: Fixed right
- **Z-index**: 90
- **Animation**: Slide in from right (0.3s)
- **Shadow**: Level 3

**Sidebar Header:**
- **Height**: 64px
- **Padding**: 16px 24px
- **Border bottom**: 1px solid `rgba(255, 255, 255, 0.1)`
- **Layout**: Flex row, space-between

**Title**: 20px, weight 600, white
**Close Button**: ✕ icon (24px)

**Sidebar Content:**
- **Padding**: 24px
- **Overflow**: Scroll
- **Max height**: Calc(100% - header)

---

### Screen 6: Chat Sidebar Panel

**Purpose**: Text chat during meeting

**Header:**
- **Title**: "Chat"
- **Participant count**: "(5 participants)"

**Messages List:**
- **Padding**: 0
- **Overflow**: Scroll
- **Flex direction**: Column
- **Gap**: 16px

**Message Item:**
- **Layout**: Flex row, gap 12px
- **Align**: Start

**Avatar:**
- **Size**: 32px × 32px
- **Border radius**: Full

**Message Content:**
- **Flex**: 1

**Header Row:**
- **Layout**: Flex row, space-between
- **Name**: 14px, weight 600, white
- **Timestamp**: 12px, `rgba(255, 255, 255, 0.5)`

**Message Text:**
- **Font**: 14px, weight 400, white
- **Line height**: 1.5
- **Word wrap**: Break word
- **Margin top**: 4px

**System Message** (e.g., "User joined"):
- **Background**: `rgba(255, 255, 255, 0.05)`
- **Padding**: 8px 12px
- **Border radius**: 8px
- **Text**: 14px, `rgba(255, 255, 255, 0.7)`, centered
- **Icon**: Emoji (left)

**Message Input:**
- **Position**: Sticky bottom
- **Background**: `rgba(255, 255, 255, 0.05)`
- **Border**: 1px solid `rgba(255, 255, 255, 0.2)`
- **Border radius**: 12px
- **Padding**: 12px 16px
- **Layout**: Flex row, gap 12px

**Text Input:**
- **Flex**: 1
- **Background**: Transparent
- **Border**: None
- **Text**: 14px, white
- **Placeholder**: "Type a message..."

**Send Button:**
- **Size**: 40px × 40px
- **Background**: Gradient
- **Border radius**: 8px
- **Icon**: ➤ Send (20px, white)
- **Hover**: Scale 1.05
- **Disabled**: Opacity 0.5 (when input empty)

**Emoji Button:**
- **Size**: 40px × 40px
- **Background**: Transparent
- **Icon**: 😊 (24px)
- **Click**: Show emoji picker

---

### Screen 7: Participants Sidebar Panel

**Purpose**: View and manage participants

**Header:**
- **Title**: "Participants (5)"
- **Search icon**: 🔍 (click to show search)

**Search Bar** (when active):
- **Height**: 40px
- **Background**: `rgba(255, 255, 255, 0.05)`
- **Border radius**: 8px
- **Padding**: 0 12px
- **Placeholder**: "Search participants..."

**Participants List:**
- **Padding**: 0
- **Overflow**: Scroll
- **Gap**: 8px

**Participant Item:**
- **Padding**: 12px
- **Background**: `rgba(255, 255, 255, 0.05)`
- **Border radius**: 8px
- **Layout**: Flex row, gap 12px, align center
- **Hover**: Background `rgba(255, 255, 255, 0.1)`

**Avatar:**
- **Size**: 40px × 40px
- **Border radius**: Full

**Info Section:**
- **Flex**: 1

**Name:**
- **Font**: 14px, weight 600, white

**Role Badge:**
- **Padding**: 2px 8px
- **Background**: Gradient (owner) or Glass (moderator)
- **Border radius**: 4px
- **Text**: 10px, weight 600, white
- **Options**: "Owner", "Moderator", "Participant"

**Status Indicators:**
- **Layout**: Flex row, gap 8px

**Microphone Status:**
- **Icon**: 🎤 (unmuted, green) or 🔇 (muted, red)
- **Size**: 20px

**Camera Status:**
- **Icon**: 🎥 (on, green) or 📷 (off, gray)
- **Size**: 20px

**Hand Raised:**
- **Icon**: ✋ (yellow, pulsing)
- **Size**: 20px
- **Only show**: When hand is raised

**More Options** (Moderator only):
- **Icon**: ⋮ Three dots (20px)
- **Click**: Show dropdown menu
- **Options**:
  - "Mute"
  - "Turn off camera"
  - "Make moderator"
  - "Remove"

---

### Screen 8: Q&A Sidebar Panel

**Purpose**: Interactive Q&A session

**Header:**
- **Title**: "Q&A"
- **Filter**: "All" / "Answered" / "Unanswered" tabs

**Submit Question Form:**
- **Background**: `rgba(255, 255, 255, 0.05)`
- **Padding**: 16px
- **Border radius**: 12px
- **Margin bottom**: 16px

**Textarea:**
- **Height**: 80px
- **Background**: `rgba(255, 255, 255, 0.05)`
- **Border**: 1px solid `rgba(255, 255, 255, 0.2)`
- **Border radius**: 8px
- **Padding**: 12px
- **Text**: 14px, white
- **Placeholder**: "Ask a question..."

**Submit Button:**
- **Width**: 100%
- **Height**: 40px
- **Background**: Gradient
- **Text**: "Submit Question" (14px, weight 600, white)
- **Margin top**: 12px

**Questions List:**
- **Overflow**: Scroll
- **Gap**: 16px

**Question Card:**
- **Background**: `rgba(255, 255, 255, 0.05)`
- **Padding**: 16px
- **Border radius**: 12px
- **Border left**: 4px solid (green if answered, yellow if pending)

**Question Header:**
- **Layout**: Flex row, space-between

**Asker Info:**
- **Avatar**: 24px
- **Name**: 14px, weight 600, white

**Timestamp:**
- **Text**: 12px, `rgba(255, 255, 255, 0.5)`

**Question Text:**
- **Font**: 14px, weight 400, white
- **Line height**: 1.5
- **Margin**: 12px 0

**Actions Row:**
- **Layout**: Flex row, space-between

**Upvote Button:**
- **Layout**: Flex row, gap 4px
- **Icon**: ⬆️ (16px)
- **Count**: 14px, weight 600
- **Padding**: 6px 12px
- **Background**: `rgba(255, 255, 255, 0.1)`
- **Border radius**: 6px
- **Hover**: Background gradient
- **Active**: Gradient background

**Answer Button** (Moderator only):
- **Text**: "Answer" (14px, weight 600)
- **Background**: Gradient
- **Padding**: 6px 16px
- **Border radius**: 6px

**Answer Section** (if answered):
- **Background**: `rgba(16, 185, 129, 0.1)`
- **Padding**: 12px
- **Border radius**: 8px
- **Margin top**: 12px

**Answer Label:**
- **Text**: "Answer" (12px, weight 600, green)
- **Icon**: ✓ (left)

**Answer Text:**
- **Font**: 14px, weight 400, white
- **Margin top**: 8px

---

### Screen 9: Polls Sidebar Panel

**Purpose**: Create and vote on polls

**Header:**
- **Title**: "Polls"
- **Create Poll Button** (Moderator only):
  - Icon: ➕
  - Text: "Create"
  - Size: 32px height
  - Background: Gradient

**Create Poll Form** (Moderator, when creating):
- **Background**: `rgba(255, 255, 255, 0.05)`
- **Padding**: 16px
- **Border radius**: 12px

**Question Input:**
- **Label**: "Question"
- **Input**: Same style as other inputs
- **Placeholder**: "Enter poll question"

**Options Section:**
- **Label**: "Options"
- **Min options**: 2
- **Max options**: 5

**Option Input:**
- **Layout**: Flex row, gap 8px
- **Input**: Flex 1
- **Remove button**: ✕ icon (if > 2 options)

**Add Option Button:**
- **Text**: "+ Add option"
- **Background**: Transparent
- **Color**: Brand blue
- **Hover**: Underline

**Actions:**
- **Cancel**: Glass button
- **Launch Poll**: Gradient button

**Active Poll:**
- **Background**: `rgba(255, 255, 255, 0.05)`
- **Padding**: 20px
- **Border radius**: 12px
- **Border**: 2px solid gradient

**Poll Question:**
- **Font**: 18px, weight 600, white
- **Margin bottom**: 16px

**Poll Options:**
- **Layout**: Vertical stack, gap 12px

**Option Button** (before voting):
- **Width**: 100%
- **Height**: 48px
- **Background**: `rgba(255, 255, 255, 0.1)`
- **Border**: 1px solid `rgba(255, 255, 255, 0.2)`
- **Border radius**: 8px
- **Text**: 16px, weight 500, white, left-aligned
- **Padding**: 0 16px
- **Hover**: Background `rgba(255, 255, 255, 0.15)`, scale 1.02

**Option Result** (after voting):
- **Width**: 100%
- **Height**: 48px
- **Background**: Progress bar
- **Border radius**: 8px
- **Layout**: Relative

**Progress Bar:**
- **Background**: Gradient (for voted option) or `rgba(255, 255, 255, 0.1)`
- **Width**: Percentage of votes
- **Height**: 100%
- **Border radius**: 8px
- **Animation**: Width transition (0.5s)

**Option Content:**
- **Position**: Absolute, full width
- **Layout**: Flex row, space-between
- **Padding**: 0 16px
- **Z-index**: 1

**Option Text:**
- **Font**: 16px, weight 500, white

**Vote Count:**
- **Font**: 14px, weight 600, white
- **Format**: "45%" or "12 votes"

**Poll Footer:**
- **Margin top**: 16px
- **Layout**: Flex row, space-between

**Total Votes:**
- **Text**: "24 votes" (14px, `rgba(255, 255, 255, 0.7)`)

**Close Poll Button** (Moderator only):
- **Text**: "Close Poll"
- **Background**: Red
- **Padding**: 8px 16px
- **Border radius**: 6px

---

### Screen 10: Meeting Settings Modal

**Purpose**: Configure audio/video devices

**Modal Size:**
- **Width**: 700px
- **Height**: Auto (max 80vh)
- **Background**: Glass panel
- **Border radius**: 24px
- **Padding**: 32px

**Tabs:**
- **Layout**: Flex row, gap 16px
- **Margin bottom**: 24px

**Tab Button:**
- **Padding**: 12px 24px
- **Background**: Transparent (inactive) or Gradient (active)
- **Border radius**: 8px
- **Text**: 16px, weight 600, white
- **Tabs**: "Video", "Audio", "General"

**Video Settings Tab:**

**Camera Preview:**
- **Aspect ratio**: 16:9
- **Width**: 100%
- **Max height**: 300px
- **Background**: Black
- **Border radius**: 12px
- **Margin bottom**: 24px
- **Content**: Live camera feed or "Camera off" message

**Camera Device Dropdown:**
- **Label**: "Camera"
- **Select**: Full width, 48px height
- **Options**: List of available cameras

**Video Quality Slider:**
- **Label**: "Video Quality"
- **Slider**: Full width
- **Options**: Low (360p), Medium (720p), High (1080p)
- **Value display**: Below slider

**Background Blur Toggle:**
- **Label**: "Background Blur"
- **Toggle**: Switch
- **Description**: "Blur your background"

**Audio Settings Tab:**

**Microphone Test:**
- **Label**: "Microphone"
- **Device dropdown**: Full width
- **Test button**: "Test Microphone"
- **Volume indicator**: Visual bars showing input level

**Speaker Test:**
- **Label**: "Speaker"
- **Device dropdown**: Full width
- **Test button**: "Test Speaker" (plays sound)

**Echo Cancellation:**
- **Toggle**: Switch
- **Label**: "Echo Cancellation"

**Noise Suppression:**
- **Toggle**: Switch
- **Label**: "Noise Suppression"

**General Settings Tab:**

**Display Name:**
- **Label**: "Display Name"
- **Input**: Text input
- **Current value**: User's name

**Join Preferences:**
- **Join with mic muted**: Toggle
- **Join with camera off**: Toggle

**Actions:**
- **Cancel**: Glass button
- **Save Settings**: Gradient button

---

## 🎭 Component Library

### Reusable Components

**1. GlassButton**
- Variants: Primary (gradient), Secondary (glass), Danger (red)
- Sizes: Small (32px), Medium (48px), Large (56px)
- States: Default, Hover, Active, Disabled, Loading

**2. GlassCard**
- Padding options: Compact (16px), Default (24px), Spacious (32px)
- Hover effect: Optional
- Border: Optional glow

**3. GlassInput**
- Types: Text, Textarea, Number, Select
- States: Default, Focus, Error, Disabled
- Icons: Optional left/right icons

**4. GlassModal**
- Sizes: Small (400px), Medium (600px), Large (800px), Full
- Close methods: X button, Backdrop click, ESC key
- Animation: Fade + scale

**5. Badge**
- Types: Status, Role, Count
- Colors: Blue, Purple, Green, Yellow, Red, Gray
- Sizes: Small (20px), Medium (28px), Large (36px)

**6. Avatar**
- Sizes: XS (24px), SM (32px), MD (40px), LG (48px), XL (64px)
- Fallback: Initials or gradient
- Status indicator: Optional online/offline dot

**7. Toggle Switch**
- Sizes: Small (40px), Medium (56px)
- States: On (gradient), Off (gray)
- Animation: Slide + color change

**8. Tooltip**
- Position: Top, Bottom, Left, Right
- Background: Dark with blur
- Arrow: Pointing to element
- Delay: 300ms

**9. Dropdown Menu**
- Background: Glass panel
- Items: Icon + text
- Hover: Background change
- Dividers: Between sections

**10. Progress Bar**
- Types: Linear, Circular
- Colors: Gradient, Solid
- Animation: Smooth transition
- Label: Optional percentage

---

## 🎬 Animation Specifications

### Page Transitions
```css
/* Fade In */
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
animation: fadeIn 0.3s ease-out;

/* Slide Up */
@keyframes slideUp {
  from { 
    opacity: 0;
    transform: translateY(20px);
  }
  to { 
    opacity: 1;
    transform: translateY(0);
  }
}
animation: slideUp 0.4s ease-out;

/* Scale In */
@keyframes scaleIn {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
animation: scaleIn 0.3s ease-out;
```

### Micro-interactions
```css
/* Button Press */
.button:active {
  transform: scale(0.95);
  transition: transform 0.1s ease;
}

/* Hover Lift */
.card:hover {
  transform: translateY(-4px);
  transition: transform 0.3s ease;
}

/* Pulse (for live indicators) */
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}
animation: pulse 2s ease-in-out infinite;

/* Glow Pulse */
@keyframes glowPulse {
  0%, 100% { 
    box-shadow: 0 0 20px rgba(73, 19, 236, 0.4);
  }
  50% { 
    box-shadow: 0 0 40px rgba(73, 19, 236, 0.8);
  }
}
animation: glowPulse 2s ease-in-out infinite;
```

### Loading States
```css
/* Spinner */
@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
animation: spin 1s linear infinite;

/* Skeleton Shimmer */
@keyframes shimmer {
  0% { background-position: -1000px 0; }
  100% { background-position: 1000px 0; }
}
background: linear-gradient(
  90deg,
  rgba(255,255,255,0.05) 0%,
  rgba(255,255,255,0.1) 50%,
  rgba(255,255,255,0.05) 100%
);
background-size: 1000px 100%;
animation: shimmer 2s infinite;
```

---

## 📱 Responsive Guidelines

### Breakpoints
```css
/* Mobile */
@media (max-width: 767px) {
  /* Single column layouts */
  /* Bottom sheets instead of modals */
  /* Simplified navigation */
}

/* Tablet */
@media (min-width: 768px) and (max-width: 1023px) {
  /* 2-column grids */
  /* Collapsible sidebars */
  /* Touch-optimized controls */
}

/* Desktop */
@media (min-width: 1024px) {
  /* Multi-column layouts */
  /* Persistent sidebars */
  /* Hover interactions */
}

/* Large Desktop */
@media (min-width: 1920px) {
  /* Max content width: 1600px */
  /* Larger video tiles */
  /* More grid columns */
}
```

### Mobile Adaptations

**Navigation:**
- Bottom tab bar instead of top nav
- Hamburger menu for secondary options
- Floating action button for primary action

**Meeting Room:**
- Swipe gestures to switch between video/chat/participants
- Full-screen video tiles
- Collapsible controls (auto-hide after 3s)
- Bottom sheet for settings

**Forms:**
- Full-screen modals
- Larger touch targets (min 44px)
- Native select inputs
- Simplified multi-step forms

---

## ♿ Accessibility Standards

### WCAG 2.1 AA Compliance

**Color Contrast:**
- Text on background: Minimum 4.5:1
- Large text (18px+): Minimum 3:1
- Interactive elements: Minimum 3:1

**Keyboard Navigation:**
- All interactive elements focusable
- Logical tab order
- Visible focus indicators
- Keyboard shortcuts for common actions

**Screen Reader Support:**
- Semantic HTML elements
- ARIA labels for icons
- ARIA live regions for dynamic content
- Alt text for images

**Focus Management:**
- Focus trap in modals
- Return focus after modal close
- Skip to main content link
- Focus visible on all interactive elements

**Captions & Transcripts:**
- Live captions option
- Transcript download
- Visual indicators for audio

---

## 🎯 Deliverables Expected

### Design Files
1. **Figma/Sketch Files**
   - All 10 screens
   - Desktop, tablet, mobile variants
   - Light and dark modes
   - Component library
   - Design system documentation

2. **Interactive Prototype**
   - Clickable flows
   - Transition animations
   - Hover states
   - Loading states

3. **Assets**
   - Icons (SVG)
   - Illustrations
   - Logos
   - Patterns

4. **Documentation**
   - Component specifications
   - Spacing guidelines
   - Typography scale
   - Color palette
   - Animation timings

5. **Developer Handoff**
   - CSS specifications
   - Responsive breakpoints
   - Animation code
   - Accessibility notes

---

## 📝 Design Notes

**Brand Personality:**
- Professional yet approachable
- Modern and innovative
- Trustworthy and reliable
- Inclusive and accessible

**User Experience Principles:**
- Clarity over cleverness
- Consistency across all screens
- Feedback for every action
- Progressive disclosure
- Error prevention and recovery

**Performance Considerations:**
- Optimize images and assets
- Lazy load non-critical content
- Minimize animations on low-end devices
- Efficient video rendering

**Future Scalability:**
- Modular component system
- Themeable design tokens
- Internationalization support
- Plugin architecture ready

---

**This prompt provides Google Stitch with everything needed to create production-ready, pixel-perfect UI designs for a professional meetings platform that rivals industry leaders while maintaining your unique glassmorphism aesthetic.**

