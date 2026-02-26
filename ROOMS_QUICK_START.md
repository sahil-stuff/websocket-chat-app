# Rooms - Quick Start Guide
**Voice Channels → Rooms Transformation**

---

## 🚀 Quick Start

### 1. Start the Application

```bash
# Terminal 1: Backend
node index.js

# Terminal 2: Frontend
cd client
npm run dev
```

### 2. Access Rooms

**New Routes:**
- Browse rooms: `http://localhost:5173/rooms`
- Join room: `http://localhost:5173/rooms/:roomId`

**Old Routes (Still Work):**
- `http://localhost:5173/voice/:channelId`
- `http://localhost:5173/channels`

---

## 📍 What Changed

### User-Facing
- ✅ "Voice Channels" → "Rooms" (terminology)
- ✅ Modern glassmorphism design
- ✅ Better visual feedback
- ✅ Improved mobile experience

### Developer-Facing
- ✅ New `roomsAPI` service
- ✅ New reusable components
- ✅ New routes available
- ✅ Old code still works

---

## 🎨 New Components

### GlassPanel
```jsx
import GlassPanel from '../components/rooms/GlassPanel';

<GlassPanel blur="xl" glow={true} glowColor="purple">
  {children}
</GlassPanel>
```

### Room (Main Interface)
```jsx
import Room from '../pages/rooms/Room';

// Route: /rooms/:channelId
// Features: Participant grid, controls, sidebar
```

### RoomsList (Discovery)
```jsx
import RoomsList from '../pages/rooms/RoomsList';

// Route: /rooms
// Features: Search, filters, room cards
```

### WaitingRoom (Pre-Join)
```jsx
import WaitingRoom from '../components/rooms/WaitingRoom';

// Features: Camera/mic test, device selection
// Status: Ready but not yet integrated
```

---

## 🔌 API Usage

### New API (Recommended)
```javascript
import roomsAPI from './services/roomsAPI';

// Get all rooms
const rooms = await roomsAPI.getRooms();

// Get specific room
const room = await roomsAPI.getRoom(roomId);

// Create room
const newRoom = await roomsAPI.createRoom(data);

// Join room
await roomsAPI.joinRoom(roomId);

// Leave room
await roomsAPI.leaveRoom(roomId);
```

### Old API (Still Works)
```javascript
import { voiceChannelAPI } from './services/api';

// All existing code continues to work
```

---

## 🧪 Testing

### Quick Test
```bash
# 1. Build check
cd client && npm run build

# 2. Start app
npm run dev

# 3. Navigate to /rooms
# 4. Create or join a room
# 5. Test controls
```

### Multi-User Test
```bash
# 1. Open 2 incognito windows
# 2. Login as different users
# 3. Both join same room
# 4. Verify real-time updates
```

---

## 📚 Documentation

### Full Documentation
- `tasks/completed/ROOMS_TRANSFORMATION_COMPLETE_2026-02-17.md` - Complete summary
- `tasks/pending/ROOMS_TRANSFORMATION_MASTER_PLAN.md` - Master plan
- `tasks/pending/ROOMS_TESTING_GUIDE.md` - Testing guide
- `tasks/pending/ROOMS_IMPLEMENTATION_SUMMARY.md` - Implementation details

### Key Files
- `client/src/services/roomsAPI.js` - API service
- `client/src/components/rooms/GlassPanel.jsx` - Reusable component
- `client/src/pages/rooms/Room.jsx` - Main room interface
- `client/src/pages/rooms/RoomsList.jsx` - Discovery page

---

## 🎯 Key Features

### Implemented ✅
- Participant grid with speaking indicators
- Glassmorphism design throughout
- Responsive layouts (mobile, tablet, desktop)
- Audio/video controls
- Hand raise feature
- Session duration tracking
- Real-time WebSocket updates

### Ready But Not Wired ⏳
- Waiting room (component ready)
- Screen sharing view
- Enhanced reactions
- Chat sidebar
- Recording UI

---

## 🐛 Troubleshooting

### Build Fails
```bash
cd client
npm install
npm run build
```

### Room Doesn't Load
1. Check backend is running
2. Check WebSocket connection (DevTools → Network → WS)
3. Check browser console for errors

### Real-Time Not Working
1. Verify WebSocket connected
2. Check both users in same room
3. Test with different browsers

---

## 📞 Need Help?

### Check Documentation
- See `tasks/completed/ROOMS_TRANSFORMATION_COMPLETE_2026-02-17.md`
- See `tasks/pending/ROOMS_TESTING_GUIDE.md`

### Common Commands
```bash
# Backend
node index.js

# Frontend dev
cd client && npm run dev

# Frontend build
cd client && npm run build

# Check for errors
cd client && npm run build 2>&1 | grep -i error
```

---

## ✅ Checklist

Before using in production:

- [ ] Backend starts without errors
- [ ] Frontend builds without errors
- [ ] Single user test passed
- [ ] Multi-user test passed
- [ ] Mobile responsive verified
- [ ] Cross-browser tested
- [ ] Documentation reviewed
- [ ] Rollback plan ready

---

**Status:** ✅ Ready for Testing  
**Build:** ✅ Successful  
**Compatibility:** ✅ 100% Backward Compatible

**Quick Links:**
- Browse Rooms: `/rooms`
- Join Room: `/rooms/:id`
- API Docs: `tasks/completed/ROOMS_TRANSFORMATION_COMPLETE_2026-02-17.md`
