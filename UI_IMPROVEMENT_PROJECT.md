# UI Improvement & Feature Restoration Project

**Project Start Date**: January 12, 2026  
**Objective**: Restore and improve UI/UX to match the quality of the original design while maintaining new functionality

---

## 📋 Master TODO List

### **Phase 1: Critical UI/UX Fixes** (Priority: HIGH)

#### 1. Profile Posts UI Redesign ⏳
**Current Issue**: Posts display is too basic, lacks the polished look of old design  
**Target**: Instagram/Facebook-like post cards with better media handling

**Sub-tasks**:
- [ ] 1.1 - Design new post card component with image/video/text support
- [ ] 1.2 - Add post creation modal with media upload (photo capture/upload)
- [ ] 1.3 - Implement video upload and playback in posts
- [ ] 1.4 - Add post actions (like, comment, share) with animations
- [ ] 1.5 - Create post options menu (edit, delete, report)
- [ ] 1.6 - Add image carousel for multiple photos
- [ ] 1.7 - Implement lazy loading for post media
- [ ] 1.8 - Add post timestamps with "time ago" format

**Agent Assignment**: Subagent 1 - Profile Posts UI Team  
**Estimated Time**: 4-6 hours  
**Dependencies**: None

---

#### 2. Stories Feature Realignment ⏳
**Current Issue**: Stories implementation differs from Instagram/Snapchat model  
**Old Behavior**: Stories appear at top, circular avatars, tap to view, auto-progress  
**Current Behavior**: Different UI pattern

**Sub-tasks**:
- [ ] 2.1 - Redesign Stories page with circular avatar rings
- [ ] 2.2 - Implement Story Viewer with tap-to-advance navigation
- [ ] 2.3 - Add progress bars at top of story viewer
- [ ] 2.4 - Implement swipe left/right to change users
- [ ] 2.5 - Add story creation with filters and text overlay
- [ ] 2.6 - Implement story camera with photo/video capture
- [ ] 2.7 - Add story privacy settings (public/friends/custom)
- [ ] 2.8 - Create story highlights for profile
- [ ] 2.9 - Add story reactions and replies
- [ ] 2.10 - Implement 24-hour auto-deletion

**Agent Assignment**: Subagent 2 - Stories Redesign Team  
**Estimated Time**: 6-8 hours  
**Dependencies**: None

---

#### 3. Light Mode Visibility Issues ⏳
**Current Issue**: Text/elements not visible in light mode  
**Affected Areas**: Settings, Lists, Navigation, Forms

**Sub-tasks**:
- [ ] 3.1 - Audit all components for light mode contrast
- [ ] 3.2 - Fix Settings page text visibility
- [ ] 3.3 - Fix navigation menu items in light mode
- [ ] 3.4 - Fix form inputs and labels contrast
- [ ] 3.5 - Fix button text visibility
- [ ] 3.6 - Fix list items (Friends, Communities, Chats)
- [ ] 3.7 - Update color palette with accessible colors
- [ ] 3.8 - Test WCAG AA compliance for all text

**Agent Assignment**: Subagent 3 - Theme Accessibility Team  
**Estimated Time**: 2-3 hours  
**Dependencies**: None

---

#### 4. Vlogging Page Restoration ⏳
**Current Issue**: Vlogging page replaced with Stories feature  
**Required**: Separate Vlogging section for video content

**Sub-tasks**:
- [ ] 4.1 - Create dedicated Vlogging page route (/vlogging)
- [ ] 4.2 - Design vlog card component with video thumbnail
- [ ] 4.3 - Implement vlog creation modal with video upload
- [ ] 4.4 - Add vlog player with controls
- [ ] 4.5 - Create "My Vlogs" and "Discover Vlogs" tabs
- [ ] 4.6 - Add vlog categories and tags
- [ ] 4.7 - Implement vlog search and filters
- [ ] 4.8 - Add vlog comments and likes
- [ ] 4.9 - Create trending vlogs section
- [ ] 4.10 - Add vlog analytics (views, watch time)

**Agent Assignment**: Subagent 4 - Vlogging Feature Team  
**Estimated Time**: 5-7 hours  
**Dependencies**: Backend vlog endpoints

---

#### 5. Location Features Implementation ⏳
**Current Issue**: Location features incomplete  
**Required Features**:
- User location tracking
- Nearby users/places map
- Snap Map-style user visibility
- Location-based stories
- Community locations
- Location privacy settings

**Sub-tasks**:
- [ ] 5.1 - Create Location page layout with map
- [ ] 5.2 - Integrate map library (Leaflet or Mapbox)
- [ ] 5.3 - Implement user location detection (Geolocation API)
- [ ] 5.4 - Create "Nearby Users & Places" section
- [ ] 5.5 - Build Snap Map feature with user markers
- [ ] 5.6 - Add location privacy controls (visible to: everyone/friends/nobody)
- [ ] 5.7 - Implement location sharing toggle
- [ ] 5.8 - Show stories with location tags on map
- [ ] 5.9 - Display nearby communities on map
- [ ] 5.10 - Add "Nearby Users" list with distance
- [ ] 5.11 - Create "Local Groups" discovery
- [ ] 5.12 - Implement "Local Events & Meetups" section
- [ ] 5.13 - Add location history tracking (with privacy)
- [ ] 5.14 - Create location-based search

**Agent Assignment**: Subagent 5 - Location Services Team  
**Estimated Time**: 8-10 hours  
**Dependencies**: Backend location endpoints, Map API integration

---

### **Phase 2: Enhanced Features** (Priority: MEDIUM)

#### 6. Social Profile Enhancements
**Sub-tasks**:
- [ ] 6.1 - Match Social Profile design from screenshots
- [ ] 6.2 - Add story highlights on profile
- [ ] 6.3 - Improve Connections/Mutual Friends tab
- [ ] 6.4 - Add Activity feed tab
- [ ] 6.5 - Implement profile customization options

**Agent Assignment**: Subagent 6 - Profile Enhancement Team  
**Estimated Time**: 3-4 hours

---

#### 7. Additional UI Polish
**Sub-tasks**:
- [ ] 7.1 - Add loading skeletons for all data fetching
- [ ] 7.2 - Implement smooth page transitions
- [ ] 7.3 - Add micro-interactions and animations
- [ ] 7.4 - Optimize image loading with blur-up
- [ ] 7.5 - Add empty states with illustrations
- [ ] 7.6 - Improve error messages and toasts
- [ ] 7.7 - Add keyboard shortcuts
- [ ] 7.8 - Implement infinite scroll where needed

**Agent Assignment**: Subagent 7 - UX Polish Team  
**Estimated Time**: 4-5 hours

---

## 🏗️ Architecture Overview

### Component Structure

```
client/src/
├── pages/
│   ├── Profile.jsx (REDESIGN)
│   ├── SocialProfile.jsx (NEW - match old design)
│   ├── Stories.jsx (REDESIGN - Instagram-style)
│   ├── Vlogging.jsx (NEW - restore vlog feature)
│   ├── Location.jsx (NEW - implement all location features)
│   └── Settings.jsx (FIX - light mode visibility)
├── components/
│   ├── posts/
│   │   ├── PostCard.jsx (NEW - Instagram-style card)
│   │   ├── PostCreator.jsx (ENHANCE - add video support)
│   │   ├── PostActions.jsx (NEW - like/comment/share)
│   │   └── MediaCarousel.jsx (NEW - multiple images)
│   ├── stories/
│   │   ├── StoryRing.jsx (NEW - circular avatar with ring)
│   │   ├── StoryViewer.jsx (REDESIGN - tap navigation)
│   │   ├── StoryCreator.jsx (ENHANCE - filters, text)
│   │   └── StoryHighlights.jsx (NEW - saved stories)
│   ├── vlogs/
│   │   ├── VlogCard.jsx (NEW)
│   │   ├── VlogPlayer.jsx (NEW)
│   │   ├── VlogCreator.jsx (NEW)
│   │   └── VlogGrid.jsx (NEW)
│   ├── location/
│   │   ├── MapView.jsx (NEW - interactive map)
│   │   ├── NearbyUsers.jsx (NEW)
│   │   ├── LocationPrivacy.jsx (NEW)
│   │   └── LocalEvents.jsx (NEW)
│   └── theme/
│       └── ThemeProvider.jsx (FIX - light mode colors)
```

---

## 📊 Agent Assignments

### **Master Agent** 🎯
**Role**: Project coordinator, code review, integration testing  
**Responsibilities**:
- Monitor all subagent progress
- Resolve cross-team dependencies
- Ensure code quality and consistency
- Conduct integration testing
- Manage git commits and merges
- Report overall progress

---

### **Subagent 1: Profile Posts UI Team** 👥
**Focus**: Redesign post display and creation  
**Tasks**: 1.1 - 1.8  
**Deliverables**:
- New PostCard component
- Enhanced PostCreator with video
- Post actions and animations
- Media carousel component

**Success Criteria**:
- Posts look similar to Instagram/Facebook
- Support photo, video, and text posts
- Smooth animations and interactions
- All post actions functional

---

### **Subagent 2: Stories Redesign Team** 📸
**Focus**: Align stories with Instagram/Snapchat model  
**Tasks**: 2.1 - 2.10  
**Deliverables**:
- Circular story rings on top
- Tap-to-advance viewer
- Story creation with camera
- Auto-deletion after 24h

**Success Criteria**:
- Stories UI matches Instagram model
- Tap left/right navigation works
- Progress bars show correctly
- Camera integration functional

---

### **Subagent 3: Theme Accessibility Team** 🎨
**Focus**: Fix light mode visibility issues  
**Tasks**: 3.1 - 3.8  
**Deliverables**:
- Updated color palette
- Fixed all text contrast issues
- WCAG AA compliant colors
- Theme toggle working perfectly

**Success Criteria**:
- All text readable in light mode
- Proper contrast ratios
- No visibility issues anywhere
- Smooth theme transitions

---

### **Subagent 4: Vlogging Feature Team** 🎥
**Focus**: Restore vlogging as separate feature  
**Tasks**: 4.1 - 4.10  
**Deliverables**:
- Dedicated Vlogging page
- Video upload and playback
- Vlog discovery and search
- Vlog analytics

**Success Criteria**:
- Vlogs distinct from stories
- Video upload works smoothly
- Playback controls functional
- Trending and discovery work

---

### **Subagent 5: Location Services Team** 📍
**Focus**: Implement comprehensive location features  
**Tasks**: 5.1 - 5.14  
**Deliverables**:
- Interactive map with user markers
- Snap Map-style user visibility
- Location privacy controls
- Nearby users/places/communities

**Success Criteria**:
- Map displays user locations
- Privacy settings work correctly
- Nearby features accurate
- Location-based stories show on map

---

### **Subagent 6: Profile Enhancement Team** ✨
**Focus**: Enhance social profile features  
**Tasks**: 6.1 - 6.5  
**Deliverables**:
- Social Profile page matching old design
- Story highlights on profile
- Enhanced tabs (Connections, Activity)

**Success Criteria**:
- Profile matches old design quality
- All tabs functional
- Story highlights work

---

### **Subagent 7: UX Polish Team** 💫
**Focus**: Add polish and refinement  
**Tasks**: 7.1 - 7.8  
**Deliverables**:
- Loading skeletons
- Smooth animations
- Empty states
- Error handling

**Success Criteria**:
- App feels polished
- No jarring transitions
- Good loading states
- Helpful error messages

---

## 🔄 Workflow

### Phase 1: Planning (Day 1)
1. ✅ Create detailed TODO list
2. ✅ Define agent responsibilities
3. ⏳ Set up project structure
4. ⏳ Create component blueprints

### Phase 2: Development (Days 2-4)
1. ⏳ Subagents work in parallel on assigned tasks
2. ⏳ Master agent monitors progress
3. ⏳ Daily integration and testing
4. ⏳ Code reviews and fixes

### Phase 3: Integration (Day 5)
1. ⏳ Merge all subagent work
2. ⏳ Fix integration issues
3. ⏳ End-to-end testing
4. ⏳ Bug fixes and polish

### Phase 4: Deployment (Day 6)
1. ⏳ Final testing
2. ⏳ Documentation update
3. ⏳ Deployment to production
4. ⏳ User acceptance testing

---

## 📝 Progress Tracking

### Overall Progress: 0/50 Tasks Complete

**Phase 1 Progress**:
- Profile Posts UI: 0/8 ⏳
- Stories Redesign: 0/10 ⏳
- Light Mode Fixes: 0/8 ⏳
- Vlogging Feature: 0/10 ⏳
- Location Features: 0/14 ⏳

**Phase 2 Progress**:
- Profile Enhancements: 0/5 ⏳
- UX Polish: 0/8 ⏳

---

## 🎯 Success Metrics

1. **Visual Quality**: UI matches or exceeds old design quality
2. **Functionality**: All features from old app restored
3. **Accessibility**: WCAG AA compliance in all themes
4. **Performance**: Page load < 2s, smooth 60fps animations
5. **User Experience**: Intuitive navigation, clear feedback
6. **Code Quality**: Clean, maintainable, well-documented code

---

## 📚 Technical Stack

- **Frontend**: React 18.2, Vite 5.4, Tailwind CSS
- **State**: Redux Toolkit
- **Routing**: React Router 6
- **Maps**: Leaflet or Mapbox GL JS
- **Media**: MediaRecorder API for camera/video
- **Icons**: Material Symbols
- **Animations**: Framer Motion or CSS transitions

---

## 🚀 Next Steps

1. **Immediate**: Launch Subagent 3 (Light Mode Fixes) - quickest win
2. **Parallel**: Start Subagents 1, 2, 4 on major features
3. **Sequential**: Subagent 5 (Location) after backend endpoints ready
4. **Final**: Subagents 6, 7 for polish and enhancements

**Master Agent will coordinate all activities and ensure smooth integration.**
