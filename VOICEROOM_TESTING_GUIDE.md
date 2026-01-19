# VoiceRoom Testing Guide

## Quick Start Testing

### Prerequisites
- Modern browser (Chrome/Firefox/Safari)
- Microphone access
- Running backend server
- Socket.io server configured

### Test URLs
```
http://localhost:5173/voice/CHANNEL_ID
```

## Manual Testing Checklist

### 1. Initial Load ✓
- [ ] Page loads without errors
- [ ] Gradient background displays correctly
- [ ] Header shows channel name
- [ ] Microphone permission requested
- [ ] Permission modal appears

### 2. Microphone Permission ✓
**Test:** Grant permission
- [ ] Permission modal closes
- [ ] Audio stream acquired
- [ ] Visualizer starts animating
- [ ] "Microphone Active" status shows

**Test:** Deny permission
- [ ] Error message displays
- [ ] User can retry

### 3. Audio Visualizer ✓
- [ ] Canvas displays
- [ ] Bars animate in real-time
- [ ] Bars respond to audio input (speak/make noise)
- [ ] Gradient colors correct (purple/indigo)
- [ ] Smooth 60 FPS animation

### 4. Microphone Controls ✓
**Test:** Click microphone button
- [ ] Button changes from green to red
- [ ] Emoji changes from 🎤 to 🔇
- [ ] Status text changes to "Microphone Muted"
- [ ] Visualizer continues (still monitoring)

**Test:** Click again to unmute
- [ ] Button returns to green
- [ ] Emoji returns to 🎤
- [ ] Status shows "Microphone Active"

### 5. Speaker Controls ✓
**Test:** Click speaker button
- [ ] Icon changes to muted speaker
- [ ] Remote audio should stop (when others join)
- [ ] Button style changes

### 6. Session Timer ✓
- [ ] Timer starts at 0:00
- [ ] Increments every second
- [ ] Format: MM:SS or HH:MM:SS
- [ ] Visible in header

### 7. Participants List ✓
**Test:** Solo in room
- [ ] Shows "You" as only participant
- [ ] Count shows (1)
- [ ] Empty state message shows
- [ ] Your card has green border

**Test:** With multiple users
- [ ] All participants visible
- [ ] Count updates correctly
- [ ] Each participant has:
  - [ ] Avatar with initial
  - [ ] Name
  - [ ] Mute status
  - [ ] Audio level bar (when speaking)

### 8. Audio Levels ✓
**Test:** Speak while unmuted
- [ ] Your audio level bar fills
- [ ] Visualizer shows activity
- [ ] Audio level updates in real-time

**Test:** Remote participant speaks
- [ ] Their audio level bar updates
- [ ] Speaking indicator (green dot) appears
- [ ] Bar animates smoothly

### 9. Speaking Indicator ✓
- [ ] Green pulsing dot appears on avatar
- [ ] Only shows when audio level > 10%
- [ ] Disappears when silent
- [ ] Smooth pulse animation

### 10. Admin Controls ✓
**Test:** As channel creator
- [ ] "Invite Members" button visible
- [ ] "Channel Settings" button visible
- [ ] Admin badge (⭐) shows on your card

**Test:** As regular member
- [ ] Admin buttons hidden
- [ ] No admin badge

### 11. Leave Room ✓
**Test:** Click Leave Room (header)
- [ ] Disconnects from voice
- [ ] Navigates back to previous page
- [ ] Toast notification shows
- [ ] Audio streams stopped
- [ ] Peer connections closed

**Test:** Click Leave Room (control panel)
- [ ] Same behavior as above

### 12. Mobile Responsive ✓
**Test:** On mobile (< 1024px)
- [ ] Sidebar hidden by default
- [ ] Hamburger menu visible
- [ ] Overlay appears when sidebar open
- [ ] Touch controls work
- [ ] Visualizer adapts to width

**Test:** Toggle sidebar
- [ ] Sidebar slides in from right
- [ ] Overlay darkens background
- [ ] Click overlay closes sidebar
- [ ] Close button (X) works

### 13. Dark Mode ✓
- [ ] Gradient background adjusts
- [ ] Sidebar colors adapt
- [ ] Text remains readable
- [ ] Visualizer background changes

## WebRTC Testing

### Two-User Test
**Setup:** Open in two browser windows/tabs

**Window 1:**
1. Navigate to `/voice/test-channel`
2. Grant microphone permission
3. Wait for connection

**Window 2:**
1. Navigate to `/voice/test-channel`
2. Grant microphone permission
3. Should see Window 1 user in participants

**Verify:**
- [ ] Both users see each other
- [ ] Audio plays in both directions
- [ ] Audio levels update for remote user
- [ ] Speaking indicator works
- [ ] Mute/unmute syncs

### Multi-User Test (3+ users)
**Setup:** Open 3+ windows

**Verify:**
- [ ] All users see all participants
- [ ] Audio mesh works (everyone hears everyone)
- [ ] Performance remains smooth
- [ ] CPU usage acceptable

### Connection Quality Test
**Test:** Join/Leave repeatedly
- [ ] Connections establish reliably
- [ ] No memory leaks
- [ ] Cleanup happens properly
- [ ] No orphaned connections

**Test:** Network interruption
- [ ] Handles disconnect gracefully
- [ ] Reconnects automatically (if implemented)
- [ ] Shows connection status

## Browser Compatibility

### Chrome/Edge
- [ ] Full functionality
- [ ] Audio visualizer works
- [ ] WebRTC stable
- [ ] No console errors

### Firefox
- [ ] Full functionality
- [ ] Audio visualizer works
- [ ] WebRTC stable
- [ ] No console errors

### Safari
- [ ] Microphone permission works
- [ ] Audio visualizer renders
- [ ] WebRTC connections work
- [ ] iOS Safari mobile works

## Performance Testing

### CPU Usage
- [ ] Solo: < 5%
- [ ] 2 users: < 10%
- [ ] 5 users: < 20%
- [ ] 10 users: < 40%

### Memory Usage
- [ ] No memory leaks over 10 minutes
- [ ] Cleanup releases memory
- [ ] Audio contexts close properly

### Audio Latency
- [ ] Echo test < 200ms
- [ ] Speech feels natural
- [ ] No audio cutting out

## Error Handling

### Test: No microphone
- [ ] Clear error message
- [ ] Graceful degradation
- [ ] User can navigate away

### Test: Socket disconnection
- [ ] Shows connection status
- [ ] Attempts reconnect
- [ ] Clear user feedback

### Test: WebRTC failure
- [ ] Error logged to console
- [ ] User notified
- [ ] Doesn't crash app

## Edge Cases

### Test: Rapid mute/unmute
- [ ] State updates correctly
- [ ] No race conditions
- [ ] UI stays in sync

### Test: Leave during connection setup
- [ ] Cleanup completes
- [ ] No errors in console
- [ ] State resets properly

### Test: Browser back button
- [ ] Triggers cleanup
- [ ] Leaves room properly
- [ ] No errors

### Test: Page refresh
- [ ] Rejoins room (if implemented)
- [ ] Or exits cleanly
- [ ] No zombie connections

## Console Checks

### Expected Logs
```
Received offer from: [userId]
Received remote stream from: [userId]
Connection state with [userId]: connected
User left: [userId]
```

### No Errors
- [ ] No WebRTC errors
- [ ] No socket.io errors
- [ ] No React warnings
- [ ] No memory warnings

## Network Tab Checks

### Socket.io Events
- [ ] `voice-room:join` sent
- [ ] `voice-room:user-joined` received
- [ ] `voice-room:offer` exchanged
- [ ] `voice-room:answer` exchanged
- [ ] `voice-room:ice-candidate` exchanged
- [ ] `voice-room:leave` on exit

### API Calls
- [ ] GET `/api/voice-channels/:id` succeeds
- [ ] Returns correct channel data
- [ ] Auth token included

## Accessibility Testing

### Keyboard Navigation
- [ ] Tab through controls
- [ ] Enter/Space activate buttons
- [ ] Focus visible
- [ ] Logical tab order

### Screen Reader
- [ ] Button labels clear
- [ ] Status updates announced
- [ ] Participant list readable
- [ ] ARIA labels present (if added)

## Production Readiness

- [ ] No console errors
- [ ] No console warnings
- [ ] Performance acceptable
- [ ] Mobile responsive
- [ ] Cross-browser compatible
- [ ] Error handling robust
- [ ] Memory leaks fixed
- [ ] Socket events correct
- [ ] WebRTC stable
- [ ] UI polished

---

## Test Results Template

```markdown
## Test Session: [Date]

**Tester:** [Name]
**Browser:** [Chrome 120 / Firefox 121 / Safari 17]
**Device:** [Desktop / Mobile / Tablet]

### Results
- [ ] All tests passed
- [ ] Issues found (see below)

### Issues
1. [Issue description]
   - Severity: [Critical / High / Medium / Low]
   - Steps to reproduce: [...]
   - Expected: [...]
   - Actual: [...]

### Performance
- CPU: [X%]
- Memory: [X MB]
- Audio latency: [X ms]

### Notes
[Additional observations]
```

---

**Testing Status:** Ready for QA ✅

**Automated Tests:** Not yet implemented (future work)
