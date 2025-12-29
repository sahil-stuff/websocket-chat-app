# Quick Test Checklist ✅

## How to Test the Fixes

### Setup (5 minutes)

1. **Open two browser windows/devices:**
   - Window 1: Desktop (Chrome recommended)
   - Window 2: Mobile OR another desktop browser

2. **Login to both:**
   - Use different accounts (e.g., "user1" and "user2")
   - Go to: http://localhost:3000 (or your deployed URL)

3. **Start a video call:**
   - From Window 1: Click on user2 → "Video Call" button
   - From Window 2: Accept the incoming call

---

## ✅ Test #1: Black Screen Fix (CRITICAL)

**Expected Before Fix:**
- ❌ Desktop shows black screen instead of remote video
- ❌ Mobile might show black screen
- ❌ Camera switch causes black screen

**Expected After Fix:**
- ✅ Both users see each other's video within 2-3 seconds
- ✅ Local video is mirrored (selfie mode)
- ✅ Remote video is normal
- ✅ Both feeds are clear and visible

**How to Test:**
1. Start call from laptop to mobile
2. Accept on mobile
3. **CHECK:** Do you see BOTH video feeds clearly?
4. Switch camera on mobile (front/back button)
5. **CHECK:** Video stays visible (no black screen)?

**Result:** ☐ PASS / ☐ FAIL

**Console Check:**
Open browser console (F12), look for:
```
✅ Added video track to peer...
✅ RECEIVED TRACK from...
✅ Video playing for...
```

---

## ✅ Test #2: Video Quality (CRITICAL)

**Expected Before Fix:**
- ❌ Pixelated or blurry video
- ❌ Choppy/laggy video
- ❌ High delay (>1 second)

**Expected After Fix:**
- ✅ Clear, smooth video
- ✅ Minimal delay (<500ms)
- ✅ Good quality even on medium WiFi

**How to Test:**
1. Start a call
2. Wave your hand in front of camera
3. **CHECK:** Does the other person see it smoothly?
4. Speak and watch the video
5. **CHECK:** Is audio in sync with video?
6. Move to slower WiFi or use mobile data
7. **CHECK:** Quality adapts but stays connected?

**Result:** ☐ PASS / ☐ FAIL

**Console Check:**
Look for:
```
✅ Set video bandwidth constraints
✅ Set codec preferences (H.264 preferred)
📊 Quality metrics for...
```

---

## ✅ Test #3: Connection Reliability

**Expected:**
- ✅ Call connects even on restrictive networks
- ✅ Auto-reconnects if connection drops briefly
- ✅ Shows "reconnecting..." message
- ✅ Doesn't crash on poor network

**How to Test:**
1. Start a call
2. Disable WiFi for 3 seconds, then re-enable
3. **CHECK:** Does call reconnect automatically?
4. Go to poor network area (or throttle in DevTools)
5. **CHECK:** Does quality degrade gracefully?
6. **CHECK:** See notification: "⚠️ Poor connection - reducing quality"?

**Result:** ☐ PASS / ☐ FAIL

---

## ✅ Test #4: Camera Switch (Mobile)

**Expected Before Fix:**
- ❌ Black screen after switch
- ❌ Crashes or freezes

**Expected After Fix:**
- ✅ Smooth switch front ↔ back
- ✅ Video stays visible
- ✅ Remote user sees the switch instantly

**How to Test:**
1. Join call on mobile
2. Click camera switch button (front/back icon)
3. **CHECK:** Video stays visible (no black screen)?
4. Switch again
5. **CHECK:** Still working smoothly?

**Result:** ☐ PASS / ☐ FAIL

---

## ✅ Test #5: Microphone & Camera Toggle

**Expected:**
- ✅ Mute mic → remote user hears silence
- ✅ Unmute → remote user hears you
- ✅ Disable video → remote user sees blank/avatar
- ✅ Enable video → remote user sees you again

**How to Test:**
1. Start call
2. Click microphone icon (mute)
3. **CHECK:** Icon changes, remote user can't hear you?
4. Click again (unmute)
5. **CHECK:** Remote user hears you now?
6. Click camera icon (disable)
7. **CHECK:** Your video freezes/hides for remote user?
8. Click again (enable)
9. **CHECK:** Video resumes?

**Result:** ☐ PASS / ☐ FAIL

---

## ✅ Test #6: End Call & Cleanup

**Expected:**
- ✅ Call ends properly
- ✅ Camera/mic turn off
- ✅ No memory leaks
- ✅ Can start new call immediately

**How to Test:**
1. Start and end a call (red phone button)
2. **CHECK:** Camera light turns off?
3. **CHECK:** Returns to home screen?
4. Start another call immediately
5. **CHECK:** Works without refresh?
6. Refresh page during call
7. **CHECK:** Camera/mic stop properly?

**Result:** ☐ PASS / ☐ FAIL

---

## 🔍 Advanced Testing (Optional)

### Network Simulation (Chrome DevTools)

1. Open DevTools (F12) → Network tab
2. Set throttling to:
   - "Fast 3G" - Should work with quality reduction
   - "Slow 3G" - Should work (very low quality)
   - "Offline" → "Online" - Should reconnect

### Console Monitoring

**Good Logs (What you WANT to see):**
```
✅ Local stream obtained
✅ Added video track to peer Alice
✅ RECEIVED TRACK from Alice - Kind: video
✅ Video playing for Alice
✅ Connected to Alice
✅ Set codec preferences (H.264 preferred)
📊 Quality metrics for...
```

**Bad Logs (What indicates PROBLEMS):**
```
❌ Empty stream received
❌ Autoplay failed
❌ Connection failed
❌ ICE restart failed
Error: ...
```

### Performance Check

1. Open DevTools → Performance tab
2. Start recording
3. Join call
4. Let it run for 30 seconds
5. Stop recording
6. **CHECK:** CPU usage reasonable? (<50% spike)
7. **CHECK:** Memory stable? (no constant increase)

---

## 📊 Test Results Summary

| Test | Status | Notes |
|------|--------|-------|
| Black Screen Fix | ☐ PASS / ☐ FAIL | |
| Video Quality | ☐ PASS / ☐ FAIL | |
| Connection Reliability | ☐ PASS / ☐ FAIL | |
| Camera Switch | ☐ PASS / ☐ FAIL | |
| Toggle Controls | ☐ PASS / ☐ FAIL | |
| End Call | ☐ PASS / ☐ FAIL | |

---

## 🐛 If Tests Fail

### Black Screen Issue Still Present?

**Check:**
1. Browser console - look for errors
2. Do you see "✅ RECEIVED TRACK from..." log?
3. Is the video element created? (inspect HTML)
4. Try different browser (Chrome/Firefox/Safari)

**Quick Fix:**
- Hard refresh (Ctrl+Shift+R)
- Clear cache
- Try incognito mode

### Quality Still Poor?

**Check:**
1. Internet speed (run speedtest.net)
2. Look for "📊 Quality metrics" logs
3. Check if TURN server connected (look for "relay" in ICE candidates)

**Quick Fix:**
- Close other bandwidth-heavy apps
- Move closer to WiFi router
- Restart router

### Connection Drops?

**Check:**
1. Are you behind corporate firewall? (TURN might be blocked)
2. VPN enabled? (can cause issues)
3. Look for "ICE restart" logs

---

## ✅ Success Criteria

**Minimum for PASS:**
- ✅ Both users see each other (no black screen)
- ✅ Quality is acceptable (not pixelated)
- ✅ Delay is <1 second
- ✅ Camera switch works without breaking
- ✅ Call doesn't drop on medium WiFi

**Ideal for PRODUCTION:**
- ✅ All above +
- ✅ Works on 3G mobile network
- ✅ Auto-reconnects on brief disconnect
- ✅ Quality adapts to network
- ✅ Works on corporate networks (TURN)

---

## 📞 Quick Test Command

**Fastest way to test:**

1. Open two browsers:
   ```
   Chrome Window 1: http://localhost:3000
   Chrome Window 2: http://localhost:3000 (Incognito)
   ```

2. Login as different users

3. Start video call

4. **If you see both videos clearly within 3 seconds → SUCCESS! ✅**

---

## 📝 Report Issues

If tests fail, provide:

1. **Browser & OS:** (e.g., Chrome 120 on Windows 11)
2. **Which test failed:** (e.g., "Black Screen Fix")
3. **Console logs:** (copy last 20 lines)
4. **Network:** (WiFi/Mobile, speed)
5. **Screenshot:** (if visual issue)

Paste console logs here:
```
[Paste console output]
```

---

**Estimated Test Time:** 10-15 minutes for complete testing

**Start Testing Now! 🚀**
