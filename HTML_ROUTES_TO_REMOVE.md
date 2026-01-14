# HTML Serving Routes to Remove

**File Analyzed:** `index.js` (5023 lines)  
**Date:** January 14, 2026  
**Purpose:** Identify all HTML serving routes for API-only backend refactoring

---

## Summary

- **Total HTML Routes:** 17
- **Legacy HTML Pages:** 16
- **React SPA Route:** 1
- **All routes to be removed:** 16 (keep React SPA route)

---

## HTML Routes Inventory

### 1. Authentication Pages

| Route | Line | HTML File | React Equivalent | Status |
|-------|------|-----------|------------------|--------|
| `/login` | 4100 | `public/login.html` | ✅ `client/src/pages/auth/Login.jsx` | 🗑️ REMOVE |
| `/register` | 4103 | `public/register.html` | ✅ `client/src/pages/auth/Register.jsx` | 🗑️ REMOVE |
| `/reset-password` | 4143 | `public/reset-password.html` | ⚠️ Not yet implemented in React | 🗑️ REMOVE |
| `/security-questions` | 4146 | `public/security-questions.html` | ⚠️ Not yet implemented in React | 🗑️ REMOVE |

**Code to Remove:**
```javascript
// Lines 4100-4147
app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});
app.get('/register', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'register.html'));
});
app.get('/reset-password', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'reset-password.html'));
});
app.get('/security-questions', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'security-questions.html'));
});
```

---

### 2. Main Application Pages

| Route | Line | HTML File | React Equivalent | Status |
|-------|------|-----------|------------------|--------|
| `/` (root) | 4110 | `public/home.html` | ✅ `client/src/pages/Home.jsx` | 🗑️ REMOVE |
| `/home` | 4106 | `public/home.html` | ✅ `client/src/pages/Home.jsx` | 🗑️ REMOVE |

**Code to Remove:**
```javascript
// Lines 4106-4111
app.get('/home', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'home.html'));
});
// Make home page the root URL
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'home.html'));
});
```

---

### 3. Profile Pages

| Route | Line | HTML File | React Equivalent | Status |
|-------|------|-----------|------------------|--------|
| `/profile` | 4113 | `public/profile.html` | ✅ `client/src/pages/Profile.jsx` | 🗑️ REMOVE |
| `/profile-social` | 4116 | `public/profile-social.html` | ✅ `client/src/pages/SocialProfile.jsx` | 🗑️ REMOVE |
| `/profile-social.html` | 4119 | `public/profile-social.html` | ✅ `client/src/pages/SocialProfile.jsx` | 🗑️ REMOVE |
| `/profile-test` | 4122 | `public/profile-test.html` | ❌ Test page (not needed) | 🗑️ REMOVE |
| `/profile-test.html` | 4125 | `public/profile-test.html` | ❌ Test page (not needed) | 🗑️ REMOVE |
| `/profile-debug` | 4128 | `public/profile-debug.html` | ❌ Debug page (not needed) | 🗑️ REMOVE |
| `/profile-debug.html` | 4131 | `public/profile-debug.html` | ❌ Debug page (not needed) | 🗑️ REMOVE |

**Code to Remove:**
```javascript
// Lines 4113-4132
app.get('/profile', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'profile.html'));
});
app.get('/profile-social', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'profile-social.html'));
});
app.get('/profile-social.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'profile-social.html'));
});
app.get('/profile-test', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'profile-test.html'));
});
app.get('/profile-test.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'profile-test.html'));
});
app.get('/profile-debug', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'profile-debug.html'));
});
app.get('/profile-debug.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'profile-debug.html'));
});
```

---

### 4. Social Features Pages

| Route | Line | HTML File | React Equivalent | Status |
|-------|------|-----------|------------------|--------|
| `/friends` | 4134 | `public/friends.html` | ✅ `client/src/pages/Friends.jsx` | 🗑️ REMOVE |
| `/groups` | 4137 | `public/groups.html` | ✅ `client/src/pages/Communities.jsx` | 🗑️ REMOVE |
| `/group-chat` | 4140 | `public/group-chat.html` | ✅ `client/src/pages/Chat.jsx` | 🗑️ REMOVE |

**Code to Remove:**
```javascript
// Lines 4134-4141
app.get('/friends', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'friends.html'));
});
app.get('/groups', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'groups.html'));
});
app.get('/group-chat', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'group-chat.html'));
});
```

---

### 5. Video Call Page

| Route | Line | HTML File | React Equivalent | Status |
|-------|------|-----------|------------------|--------|
| `/video-call` | 4149 | `public/video-call.html` | ✅ `client/src/pages/VideoCall.jsx` | 🗑️ REMOVE |

**Code to Remove:**
```javascript
// Lines 4149-4150
app.get('/video-call', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'video-call.html'));
});
```

---

### 6. React SPA Catch-All Route

| Route | Line | HTML File | React Equivalent | Status |
|-------|------|-----------|------------------|--------|
| `*` (catch-all) | 5007 | `client/dist/index.html` | ✅ React App | ✅ **KEEP THIS** |

**Code to Keep (Production Only):**
```javascript
// Lines 5006-5010
// Serve React app for all other routes (must be LAST)
if (process.env.NODE_ENV === 'production') {
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'client/dist/index.html'));
  });
}
```

**Note:** This route MUST remain and should be the ONLY HTML-serving route in production.

---

### 7. 404 Custom Error Page

| Route | Line | HTML File | React Equivalent | Status |
|-------|------|-----------|------------------|--------|
| Custom 404 handler | 4234 | `public/404.html` | ✅ React Router handles 404s | 🗑️ REMOVE |

**Code to Remove:**
```javascript
// Lines 4234-4236
// Custom 404 handler - must be after all other routes
app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
});
```

---

## React App Coverage Analysis

### ✅ React Pages Exist (14 pages)

Located in `client/src/pages/`:

1. **Authentication** (in `auth/` subfolder)
   - `Login.jsx` ← replaces `/login`
   - `Register.jsx` ← replaces `/register`

2. **Main Pages**
   - `Home.jsx` ← replaces `/home` and `/`
   - `Chat.jsx` ← replaces chat/group-chat functionality
   - `Stories.jsx` ← stories functionality
   - `Vlogging.jsx` ← vlog functionality
   - `Profile.jsx` ← replaces `/profile`
   - `SocialProfile.jsx` ← replaces `/profile-social`
   - `Settings.jsx` ← settings page
   - `Communities.jsx` ← replaces `/groups`
   - `CommunityDetail.jsx` ← community details
   - `CommunityChannel.jsx` ← community channels
   - `VideoCall.jsx` ← replaces `/video-call`
   - `Friends.jsx` ← replaces `/friends`
   - `Location.jsx` ← location features
   - `NotFound.jsx` ← 404 page

### ⚠️ Missing React Pages (2 pages)

1. **Password Reset Flow**
   - Old: `public/reset-password.html` (line 4143)
   - React: Not yet implemented
   - Action: Create `client/src/pages/auth/ResetPassword.jsx`

2. **Security Questions Page**
   - Old: `public/security-questions.html` (line 4146)
   - React: Not yet implemented
   - Action: Create `client/src/pages/auth/SecurityQuestions.jsx` or integrate into Settings

---

## Static File Serving

### Current Static Middleware (Line ~120)
```javascript
app.use(express.static('public'));
```

### What This Serves
- Legacy HTML files in `public/*.html`
- Avatars in `public/avatars/`
- Uploads in `public/uploads/`
- CSS/JS files for old HTML pages

### Action Required
After removing HTML routes, UPDATE the static middleware to ONLY serve necessary folders:

```javascript
// Serve only uploads and avatars (not full public folder)
app.use('/avatars', express.static(path.join(__dirname, 'public/avatars')));
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));
```

This prevents serving old HTML files while keeping uploaded media accessible.

---

## Removal Strategy

### Phase 1: Backup & Preparation
1. ✅ Create this inventory document
2. ✅ Identify all HTML routes
3. ✅ Verify React equivalents exist
4. Create missing React pages (reset password, security questions)
5. Git commit current state

### Phase 2: Remove HTML Routes (Lines 4100-4150)
1. Delete all 16 HTML serving routes
2. Keep only the React catch-all route (`*`)
3. Test React app routing

### Phase 3: Update Static Middleware
1. Replace `app.use(express.static('public'))` with targeted static folders
2. Serve only uploads and avatars
3. Test file uploads still work

### Phase 4: Remove Custom 404 Handler (Line 4234)
1. Delete custom 404 handler
2. Let React Router handle all 404s
3. React's `NotFound.jsx` will handle 404s

### Phase 5: Clean Up Public Folder
1. Move or delete old HTML files
2. Keep only:
   - `public/avatars/` (profile pictures)
   - `public/uploads/` (user uploads - files, audio, media)
   - `public/uploads/vlogs/` (vlog videos)
   - `public/uploads/thumbnails/` (vlog thumbnails)

---

## Expected Changes Summary

### Files to Modify
- `index.js` - Remove HTML routes (lines 4100-4150, 4234-4236)
- `index.js` - Update static middleware (around line 120)

### Lines to Delete
- **Lines 4100-4150**: All HTML page routes (16 routes)
- **Lines 4234-4236**: Custom 404 handler

### Total Lines Removed: ~53 lines

---

## Testing Checklist

After removing HTML routes:

### Development Testing
- [ ] `npm run dev` in client folder works
- [ ] React app serves on port 5173
- [ ] Backend APIs work on port 4000
- [ ] All React routes work (/, /login, /register, /home, /profile, etc.)
- [ ] 404 page shows for invalid routes
- [ ] File uploads still work
- [ ] Avatar images still load
- [ ] Uploaded media still accessible

### Production Testing
- [ ] Build React app (`npm run build` in client)
- [ ] Production server serves React app at root
- [ ] React Router handles all client routes
- [ ] API routes still work under `/api/*`
- [ ] Static files (avatars, uploads) still accessible
- [ ] No 404 errors for valid routes

---

## React Router Configuration

### Current Routes in React App
Located in `client/src/App.jsx`:

```javascript
<Routes>
  {/* Public Routes */}
  <Route element={<PublicRoute><AuthLayout /></PublicRoute>}>
    <Route path="/" element={<Login />} />
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
  </Route>

  {/* Protected Routes */}
  <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
    <Route path="/home" element={<Home />} />
    <Route path="/chat" element={<Chat />} />
    <Route path="/chat/:chatId" element={<Chat />} />
    <Route path="/stories" element={<Stories />} />
    <Route path="/vlogging" element={<Vlogging />} />
    <Route path="/profile" element={<Profile />} />
    <Route path="/profile/:userId" element={<SocialProfile />} />
    <Route path="/settings" element={<Settings />} />
    <Route path="/communities" element={<Communities />} />
    <Route path="/communities/:communityId" element={<CommunityDetail />} />
    <Route path="/communities/:communityId/channel/:channelId" element={<CommunityChannel />} />
    <Route path="/call/:roomId" element={<VideoCall />} />
    <Route path="/friends" element={<Friends />} />
    <Route path="/location" element={<Location />} />
  </Route>

  {/* 404 */}
  <Route path="*" element={<NotFound />} />
</Routes>
```

**All routes are covered!** ✅

---

## Migration Checklist for Missing Features

### 1. Password Reset Page
**File to Create:** `client/src/pages/auth/ResetPassword.jsx`

**Features to Implement:**
- Email input
- Security questions display
- Answer verification
- New password input
- API integration with `/api/get-security-questions` and `/api/reset-password-security`

### 2. Update Security Questions (In Settings)
**File to Update:** `client/src/pages/Settings.jsx`

**Features to Add:**
- Security questions tab
- View current questions (masked)
- Update questions form
- API integration with `/api/update-security-questions`

---

## Final Notes

### Routes That MUST Remain

1. **React SPA Catch-All** (Production only)
   ```javascript
   if (process.env.NODE_ENV === 'production') {
     app.get('*', (req, res) => {
       res.sendFile(path.join(__dirname, 'client/dist/index.html'));
     });
   }
   ```

2. **All `/api/*` Routes**
   - Keep all 114 API routes
   - These are the backend's core functionality

### Static Files That MUST Remain Accessible

- `/avatars/*` - User profile pictures
- `/uploads/*` - All user-uploaded content
  - Audio messages
  - File attachments
  - Post media
  - Story media
  - Vlog videos and thumbnails

---

## Summary

✅ **HTML Routes Identified:** 17 total  
🗑️ **Routes to Remove:** 16 legacy HTML routes  
✅ **Routes to Keep:** 1 React catch-all route  
✅ **React Coverage:** 14/16 pages implemented  
⚠️ **Missing Pages:** 2 (reset password, security questions in settings)  
📝 **Lines to Delete:** ~53 lines  
🎯 **Ready for Refactoring:** YES (after implementing 2 missing pages)

---

**Analysis Complete:** ✅  
**Next Step:** Implement missing React pages, then proceed with HTML route removal
