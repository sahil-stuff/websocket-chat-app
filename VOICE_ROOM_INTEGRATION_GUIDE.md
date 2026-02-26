# Voice Room Integration Guide

## Quick Reference for Integrating New Components

### Current State
- ✅ PreJoinScreen component created
- ✅ ParticipantGrid component created
- ✅ ConnectionQualityIndicator updated
- ⏳ Integration into VoiceRoom.jsx pending

---

## Integration Steps

### Step 1: Add PreJoinScreen to VoiceRoom.jsx

**Location**: `client/src/pages/voice/VoiceRoom.jsx`

**Add imports**:
```javascript
import PreJoinScreen from '../../components/voice/PreJoinScreen';
import ParticipantGrid from '../../components/voice/ParticipantGrid';
```

**Add state**:
```javascript
const [showPreJoin, setShowPreJoin] = useState(true);
const [userAlias, setUserAlias] = useState('');
const [preJoinStreams, setPreJoinStreams] = useState(null);
```

**Add handler**:
```javascript
const handleJoinFromPreJoin = ({ alias, audioStream, videoStream, isMicEnabled, isCameraEnabled }) => {
  setUserAlias(alias);
  setPreJoinStreams({ audioStream, videoStream, isMicEnabled, isCameraEnabled });
  setShowPreJoin(false);
  // joinRoom will be called after state update
};

// Update useEffect to join after pre-join
useEffect(() => {
  if (!showPreJoin && preJoinStreams) {
    joinRoom();
  }
}, [showPreJoin, preJoinStreams]);
```

**Add conditional render at top of return**:
```javascript
// Show pre-join screen first
if (showPreJoin) {
  return (
    <PreJoinScreen
      user={user}
      channelInfo={channelInfo}
      onJoin={handleJoinFromPreJoin}
      onCancel={() => navigate(-1)}
    />
  );
}

// Rest of VoiceRoom component...
```

---

### Step 2: Replace Main Content with ParticipantGrid

**Find this section** (around line 912):
```javascript
{/* Main Content */}
<div className="flex-1 flex flex-col items-center justify-center p-6 lg:p-12">
  {/* Connection Status */}
  {/* Microphone Status */}
  {/* Audio Visualizer */}
  {/* Screen Share Display */}
</div>
```

**Replace with**:
```javascript
{/* Main Content */}
<div className="flex-1 flex flex-col">
  {isScreenSharing ? (
    // Screen share mode: Show screen + sidebar
    <div className="flex h-full">
      {/* Screen Share Video */}
      <div className="flex-1 bg-black flex items-center justify-center">
        <video
          ref={screenVideoRef}
          autoPlay
          playsInline
          muted
          className="max-w-full max-h-full"
        />
      </div>
      
      {/* Participants Sidebar (only during screen share) */}
      <div className="w-80 bg-black/30 backdrop-blur-md border-l border-white/10 overflow-y-auto p-4">
        <h3 className="text-white font-semibold mb-4">Participants ({allParticipants.length})</h3>
        <div className="space-y-2">
          {allParticipants.map((participant) => (
            <div key={participant.id} className="bg-white/10 rounded-lg p-3">
              <div className="flex items-center gap-2">
                <img
                  src={getAvatarUrl(participant.avatar)}
                  alt={participant.name}
                  className="w-8 h-8 rounded-full"
                />
                <span className="text-white text-sm">{participant.name}</span>
                <span className="ml-auto">{participant.isMuted ? '🔇' : '🎤'}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  ) : (
    // Normal mode: Show participant grid
    <ParticipantGrid
      participants={allParticipants}
      currentUserId={user._id}
      raisedHands={raisedHands}
    />
  )}
</div>
```

---

### Step 3: Remove Old Sidebar (Optional)

**Find this section** (around line 1100):
```javascript
{/* Participants Sidebar */}
<div className={`fixed lg:static inset-y-0 right-0 w-80...`}>
  {/* Old sidebar content */}
</div>
```

**Options**:
1. **Remove completely** (recommended for clean Zoom-like UI)
2. **Keep for mobile menu** (if you want a hamburger menu on mobile)

If keeping for mobile, update to only show Activity Log:
```javascript
{/* Mobile Menu (Activity Log only) */}
<div className={`fixed inset-y-0 right-0 w-80 bg-black/30 backdrop-blur-md border-l border-white/10 overflow-y-auto transition-transform transform ${
  showSidebar ? 'translate-x-0' : 'translate-x-full'
} lg:hidden z-30`}>
  <div className="p-6">
    <div className="flex items-center justify-between mb-6">
      <h2 className="text-xl font-bold text-white">Activity Log</h2>
      <button onClick={() => setShowSidebar(false)} className="p-1.5 text-white/70 hover:text-white hover:bg-white/10 rounded-lg">
        <XMarkIcon className="w-5 h-5" />
      </button>
    </div>
    <ActivityLog channelId={channelId} limit={20} refreshInterval={30000} />
  </div>
</div>
```

---

### Step 4: Update useVoiceRoom Hook (Optional)

**Location**: `client/src/hooks/useVoiceRoom.js`

**If you want to support video streams**:

Add video state:
```javascript
const [participants, setParticipants] = useState([]);
// Add video stream tracking
const [participantVideos, setParticipantVideos] = useState(new Map());
```

Update handleUserJoined to track video:
```javascript
peerConnection.ontrack = (event) => {
  const stream = event.streams[0];
  const videoTrack = stream.getVideoTracks()[0];
  
  setParticipants(prev => {
    const exists = prev.find(p => p.userId === userId);
    if (exists) {
      return prev.map(p => 
        p.userId === userId 
          ? { ...p, stream, videoStream: videoTrack ? stream : null }
          : p
      );
    }
    return [...prev, {
      userId,
      userName,
      stream,
      videoStream: videoTrack ? stream : null,
      isMuted: false,
      isSpeaking: false
    }];
  });
};
```

---

## Visual Layout Comparison

### Before (Current)
```
┌─────────────────────────────────────────────────────┐
│ Header                                              │
├─────────────────────────────┬───────────────────────┤
│                             │ Participants Sidebar  │
│   Main Content Area         │ - User 1              │
│   - Big Mic Button          │ - User 2              │
│   - Audio Visualizer        │ - User 3              │
│                             │ - User 4              │
│                             │                       │
└─────────────────────────────┴───────────────────────┘
│ Bottom Controls                                     │
└─────────────────────────────────────────────────────┘
```

### After (Zoom-like)
```
┌─────────────────────────────────────────────────────┐
│ Header                                              │
├─────────────────────────────────────────────────────┤
│                                                     │
│   Participant Grid (2x2, 3x3, 4x4, etc.)          │
│   ┌──────────┬──────────┬──────────┐              │
│   │ User 1   │ User 2   │ User 3   │              │
│   │ [Video]  │ [Video]  │ [Avatar] │              │
│   └──────────┴──────────┴──────────┘              │
│   ┌──────────┬──────────┬──────────┐              │
│   │ User 4   │ User 5   │ User 6   │              │
│   │ [Avatar] │ [Video]  │ [Avatar] │              │
│   └──────────┴──────────┴──────────┘              │
│                                                     │
└─────────────────────────────────────────────────────┘
│ Bottom Controls                                     │
└─────────────────────────────────────────────────────┘
```

### During Screen Share
```
┌─────────────────────────────────────────────────────┐
│ Header                                              │
├─────────────────────────────┬───────────────────────┤
│                             │ Participants Sidebar  │
│   Screen Share Video        │ ┌─────────────────┐  │
│   [Presenter's Screen]      │ │ User 1 [Avatar] │  │
│                             │ └─────────────────┘  │
│                             │ ┌─────────────────┐  │
│                             │ │ User 2 [Avatar] │  │
│                             │ └─────────────────┘  │
└─────────────────────────────┴───────────────────────┘
│ Bottom Controls                                     │
└─────────────────────────────────────────────────────┘
```

---

## Testing Checklist

After integration, test these scenarios:

### Pre-Join Screen
- [ ] Pre-join screen appears before entering room
- [ ] Can enter custom alias/name
- [ ] Microphone toggle works
- [ ] Camera toggle works
- [ ] Audio level indicator shows when speaking
- [ ] Video preview shows when camera on
- [ ] Avatar shows when camera off
- [ ] Join button works
- [ ] Cancel button returns to previous page

### Participant Grid
- [ ] Grid layout displays correctly
- [ ] Participants show in grid (not sidebar)
- [ ] Video streams display when camera on
- [ ] Avatars display when camera off
- [ ] Speaking indicator (green border) works
- [ ] Hand raise indicator shows
- [ ] Audio level bars animate
- [ ] Connection quality indicator shows
- [ ] Owner badge displays correctly
- [ ] Grid adjusts for different participant counts

### Screen Share
- [ ] Start screen share button works
- [ ] Sidebar appears when screen sharing starts
- [ ] Participants move to sidebar
- [ ] Screen share shows in main area
- [ ] Stop screen share button works
- [ ] Returns to grid layout after stopping
- [ ] Sidebar disappears after stopping

### Responsive Design
- [ ] Works on desktop (1920x1080)
- [ ] Works on laptop (1366x768)
- [ ] Works on tablet (768x1024)
- [ ] Works on mobile (375x667)
- [ ] Grid adjusts for screen size
- [ ] Controls remain accessible

---

## Troubleshooting

### Issue: Pre-join screen doesn't show
**Solution**: Check `showPreJoin` state is initialized to `true`

### Issue: Grid doesn't display
**Solution**: Verify `allParticipants` array has data and `ParticipantGrid` is imported

### Issue: Video streams don't show
**Solution**: Check `useVoiceRoom` hook is passing video streams in participant objects

### Issue: Sidebar doesn't appear during screen share
**Solution**: Verify `isScreenSharing` state is set to `true` when screen sharing starts

### Issue: Speaking indicator doesn't work
**Solution**: Check `audioLevel` is being calculated and passed to participants

---

## Estimated Time

- **Step 1** (PreJoinScreen): 10 minutes
- **Step 2** (ParticipantGrid): 15 minutes
- **Step 3** (Remove old sidebar): 5 minutes
- **Step 4** (Video support): 10 minutes
- **Testing**: 15 minutes

**Total**: ~45 minutes

---

## Need Help?

If you encounter issues during integration:

1. Check browser console for errors
2. Verify all imports are correct
3. Check state values with React DevTools
4. Test each step individually
5. Refer to existing VoiceRoom.jsx code for patterns

---

## Summary

The components are ready and fully functional. Integration is straightforward:
1. Add PreJoinScreen before room entry
2. Replace main content with ParticipantGrid
3. Show sidebar only during screen share
4. Test thoroughly

All components follow the app's design system and reuse existing utilities.
