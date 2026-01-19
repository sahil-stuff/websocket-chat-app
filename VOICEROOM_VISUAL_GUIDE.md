# VoiceRoom Component - Visual Guide

## Component Architecture

```
VoiceRoom.jsx
├── useVoiceRoom() Hook
│   ├── WebRTC Management
│   ├── Audio Stream Control
│   ├── Participant State
│   └── Socket.io Events
│
├── Header Section
│   ├── Channel Info (Name + Description)
│   ├── Session Timer
│   ├── Admin Controls
│   └── Leave Button
│
├── Main Content
│   ├── Connection Status
│   ├── Microphone Button (Large Circle)
│   ├── Audio Visualizer Canvas
│   └── Control Panel
│       ├── Speaker Toggle
│       └── Leave Button
│
└── Participants Sidebar
    ├── Participant Count
    └── Participant Cards
        ├── Avatar
        ├── Name
        ├── Speaking Indicator
        ├── Audio Level Bar
        └── Mute Status
```

## Screen Layout

```
┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃ 🎙️ Voice Channel Name            [Invite] [Settings] [Leave]  ┃
┃ Channel description              Duration: 12:34               ┃
┣━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━━━━━┫
┃                                           ┃ 👥 Participants(3)┃
┃                                           ┃ ┏━━━━━━━━━━━━━━━┓ ┃
┃          🎤  (Microphone Button)          ┃ ┃ 🎤  You        ┃ ┃
┃           Microphone Active               ┃ ┃ Active ▓▓▓▓░  ┃ ┃
┃                                           ┃ ┗━━━━━━━━━━━━━━━┛ ┃
┃   ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓    ┃ ┏━━━━━━━━━━━━━━━┓ ┃
┃   ┃  Audio Visualizer (Bars)       ┃    ┃ ┃ 🎤  Alice      ┃ ┃
┃   ┃  ▂▃▅▇▇▅▃▂ ▂▃▅▇▇▅▃▂ ▂▃▅▇▇▅▃▂  ┃    ┃ ┃ Active ▓▓░░░  ┃ ┃
┃   ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛    ┃ ┗━━━━━━━━━━━━━━━┛ ┃
┃                                           ┃ ┏━━━━━━━━━━━━━━━┓ ┃
┃         [🔊 Speaker] [📞 Leave]           ┃ ┃ 🔇  Bob (Muted)┃ ┃
┃                                           ┃ ┃ Muted         ┃ ┃
┃                                           ┃ ┗━━━━━━━━━━━━━━━┛ ┃
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┻━━━━━━━━━━━━━━━━━━━┛
```

## Color Palette

### Background
- Gradient: `violet-600 → purple-600 → indigo-700`
- Dark mode: `violet-900 → purple-900 → indigo-950`

### Microphone Button
- **Active:** Green gradient `#25d366 → #22c55e`
- **Muted:** Red gradient `#ef4444 → #dc2626`
- Shadow: Colored glow matching state

### Sidebar
- Background: `black/30` with backdrop blur
- Cards: `white/10` with hover `white/20`
- Current user: Green border `border-green-400/50`

### Audio Visualizer
- Background: `gray-50` / `gray-800` (dark mode)
- Bars: Gradient `#8b5cf6 → #6366f1` (purple to indigo)

## State Flow

```
User Opens Page
     ↓
Request Mic Permission
     ↓
Get Audio Stream
     ↓
Setup Audio Analyzer
     ↓
Connect to Socket.io
     ↓
Emit: voice-room:join
     ↓
Receive: existing-users
     ↓
Create Peer Connections
     ↓
Exchange Offers/Answers
     ↓
Connected! 🎉
     ↓
Monitor Audio Levels
     ↓
Update Visualizer & UI
```

## WebRTC Flow

```
User A                    Socket.io Server              User B
  |                              |                        |
  |------ join room ------------>|                        |
  |                              |<----- join room -------|
  |                              |                        |
  |<--- user-joined (B) ---------|                        |
  |                              |                        |
  |------ create offer --------->|                        |
  |                              |------- offer --------->|
  |                              |                        |
  |                              |<----- answer ----------|
  |<------- answer --------------|                        |
  |                              |                        |
  |------ ICE candidate -------->|                        |
  |                              |--- ICE candidate ----->|
  |                              |                        |
  |<============ WebRTC Audio Connection ================>|
  |                              |                        |
  |                   Audio Streaming                     |
```

## Participant Card States

### Active Speaker
```
┏━━━━━━━━━━━━━━━━━┓
┃  👤  Alice      ┃  ← Avatar with speaking dot
┃  🟢  Active     ┃  ← Green status
┃  ▓▓▓▓▓▓▓░░░ 🎤 ┃  ← Audio level bar + mic icon
┗━━━━━━━━━━━━━━━━━┛
```

### Muted User
```
┏━━━━━━━━━━━━━━━━━┓
┃  👤  Bob        ┃  ← Avatar (no dot)
┃  🔴  Muted      ┃  ← Red status
┃               🔇┃  ← Muted icon
┗━━━━━━━━━━━━━━━━━┛
```

### Current User (You)
```
┏━━━━━━━━━━━━━━━━━┓  ← Green gradient border
┃  👤  You ⭐     ┃  ← Special label + admin badge
┃  🟢  Active     ┃
┃  ▓▓▓░░░░░░░ 🎤 ┃
┗━━━━━━━━━━━━━━━━━┛
```

## Audio Visualizer Details

### Canvas Rendering
- **Width:** 800px (responsive)
- **Height:** 120px
- **Update Rate:** 60 FPS (requestAnimationFrame)
- **FFT Size:** 256
- **Bars:** ~100 bars
- **Bar Width:** Dynamic based on canvas width
- **Height:** Proportional to frequency amplitude (0-80% of canvas height)

### Gradient Bars
```
Top (0%)    → #8b5cf6 (violet)
Bottom (100%) → #6366f1 (indigo)
```

## Responsive Breakpoints

### Mobile (< 1024px)
- Sidebar: Fixed overlay (slide in/out)
- Controls: Stacked vertically
- Visualizer: Full width
- Mic button: Smaller (96px)

### Tablet (1024px - 1280px)
- Sidebar: Always visible
- Controls: Horizontal
- Visualizer: Constrained to 600px
- Mic button: Standard (128px)

### Desktop (> 1280px)
- Full layout as designed
- Max width: 7xl (1280px)
- Sidebar: 320px fixed width

## Keyboard Shortcuts (Future)
- `M` - Toggle microphone
- `S` - Toggle speaker
- `L` - Leave room
- `I` - Invite members (admin)
- `Esc` - Close sidebar (mobile)

## Performance Metrics

### Target Performance
- 60 FPS visualizer
- < 50ms audio latency
- < 100ms WebRTC connection time
- < 10% CPU usage per participant

### Memory Management
- Auto-cleanup on unmount
- Stream track disposal
- Peer connection closure
- Audio element removal
- Canvas context cleanup

---

**Component Status:** ✅ Production Ready

**Last Updated:** January 15, 2026
