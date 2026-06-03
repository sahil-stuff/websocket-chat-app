# LS2-201: Eager Loading of Unrelated Route Chunks — Root Cause Analysis

**Date:** 2026-06-03  
**Analyst:** Bundle Analysis Agent / Performance Engineer  
**Branch:** `feature/location_services`  
**Status:** ROOT CAUSE IDENTIFIED — fix not implemented  
**Severity:** High (blocks Lighthouse ≥76 target; accounts for 278KB gzip on every page)  
**Depends on:** LS2-200 (completed)

---

## Executive Summary

When Lighthouse (or any unauthenticated user) visits `/location` or `/map`, React Router's `ProtectedRoute` redirects to `/` which renders `<Home />`. Home statically imports `EnhancedStoryCreator`, which statically imports `CameraCapture`, which statically imports `useARFilters`, which statically imports `ARFilterEngine` + 20 AR filter classes — all of which import `* as THREE from 'three'`.

This is NOT a Vite preload heuristic issue. It is a **React Router auth redirect** combined with a **static import chain** through 35 files that each import Three.js.

---

## Root Cause #1: Auth Redirect to Home (Route-Level)

### The Mechanism

```
User visits: /location
  → ProtectedRoute evaluates: isAuthenticated? NO (no token in Redux)
  → Returns: <Navigate to="/" replace />
  → React Router renders: <Route path="/" element={<Home />} />
  → Vite preloads Home's dependency tree via __vite__mapDeps
  → Home chunk + EnhancedStoryCreator + BackgroundBlur + three-vendor ALL download
```

### Evidence

**App.jsx routing (lines 185-187, 303-308):**
```jsx
// Home — NO auth required (public route)
<Route path="/" element={<Home />} />

// Location — auth required (redirects to / if not authenticated)
<Route path="/location" element={
  <ProtectedRoute>
    <MainLayout><Location /></MainLayout>
  </ProtectedRoute>
} />
```

**ProtectedRoute (App.jsx lines 78-86):**
```jsx
function ProtectedRoute({ children }) {
  const { isAuthenticated } = useSelector((state) => state.auth)
  if (!isAuthenticated) {
    return <Navigate to="/" replace />  // ← REDIRECTS TO HOME
  }
  return children
}
```

**Lighthouse network log on /location (from LS2-200 verification):**
```
Loaded: Home-DEh6PCIN.js (9KB)
Loaded: EnhancedStoryCreator-D86z5VwT.js (75KB)
Loaded: BackgroundBlur-_UFkSOsJ.js (18KB)
Loaded: three-vendor-BtSQy6Qj.js (176KB)
NOT loaded: Location-_fgL2FsD.js  ← the page we actually wanted!
```

### Why This Matters for Lighthouse

Lighthouse runs without authentication. It measures the UNAUTHENTICATED experience, which is the redirect-to-Home flow. Even for authenticated users, the first render on `/location` will briefly trigger ProtectedRoute evaluation — but since Redux persists tokens, authenticated users won't redirect (only Lighthouse does).

**However:** The Lighthouse measurement IS measuring the real-world first-visit experience. A new user hitting `/location` from a link WILL see the Home page (with all its Three.js weight) before logging in.

---

## Root Cause #2: Static Import Chain (Component-Level)

### The Chain

```
Home.jsx (line 10)
  └── import EnhancedStoryCreator from '../components/stories/EnhancedStoryCreator'

EnhancedStoryCreator.jsx (line 6)
  └── import CameraCapture from './CameraCapture'

CameraCapture.jsx (lines 4-5)
  ├── import arFilterManager from '../../utils/ARFilterManager'
  └── import useARFilters from '../../hooks/useARFilters'

useARFilters.js (lines 6-31) — THE FAN-OUT POINT
  ├── import ARFilterEngine from '../services/ar/ARFilterEngine'
  ├── import GlassesFilter from '../services/ar/filters/GlassesFilter'
  ├── import CyberpunkHUD from '../services/ar/filters/advanced/CyberpunkHUD'
  ├── import AnimeFace from '../services/ar/filters/advanced/AnimeFace'
  ├── import MagicAura from '../services/ar/filters/advanced/MagicAura'
  ├── import DevilHorns from '../services/ar/filters/snapchat/DevilHorns'
  ├── import Sunglasses from '../services/ar/filters/snapchat/Sunglasses'
  ├── import CatEars from '../services/ar/filters/snapchat/CatEars'
  ├── import GoldenCrown from '../services/ar/filters/snapchat/GoldenCrown'
  ├── import GlowingAura from '../services/ar/filters/snapchat/GlowingAura'
  ├── import HeartEyes from '../services/ar/filters/snapchat/HeartEyes'
  ├── import SmoothSkin from '../services/ar/filters/snapchat/SmoothSkin'
  ├── import PixelatedFace from '../services/ar/filters/snapchat/PixelatedFace'
  ├── import GemstoneFace from '../services/ar/filters/snapchat/GemstoneFace'
  ├── import NeonOutline from '../services/ar/filters/snapchat/NeonOutline'
  ├── import DogFace from '../services/ar/filters/snapchat/DogFace'
  ├── import ButterflyCrown from '../services/ar/filters/snapchat/ButterflyCrown'
  ├── import ColorSplash from '../services/ar/filters/snapchat/ColorSplash'
  ├── import SparkleEyes from '../services/ar/filters/snapchat/SparkleEyes'
  ├── import FaceZoom from '../services/ar/filters/snapchat/FaceZoom'
  ├── import SoftFocus from '../services/ar/filters/snapchat/SoftFocus'
  └── import BlendshapeDebugFilter from '../services/ar/filters/BlendshapeDebugFilter'

ARFilterEngine.js (lines 6-8)
  ├── import FaceTracker from './FaceTracker'
  ├── import ARSceneManager from './ARSceneManager'         ← THREE.JS
  └── import HeadPoseEstimator from './HeadPoseEstimator'   ← THREE.JS

ARSceneManager.js (lines 5-9) — PRIMARY THREE.JS ENTRY
  ├── import * as THREE from 'three'
  ├── import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
  ├── import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
  ├── import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
  └── import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js'
```

### Total Three.js Import Points (35 files)

Every filter class also imports Three.js directly:

| Location | Files | Import |
|----------|-------|--------|
| `services/ar/ARSceneManager.js` | 1 | `import * as THREE from 'three'` + postprocessing |
| `services/ar/HeadPoseEstimator.js` | 1 | `import * as THREE from 'three'` |
| `services/ar/FaceOccluder.js` | 1 | `import * as THREE from 'three'` |
| `services/ar/BlendshapeMapper.js` | 1 | `import * as THREE from 'three'` |
| `services/ar/filters/*.js` | 1 | GlassesFilter |
| `services/ar/filters/advanced/*.js` | 3 | CyberpunkHUD, AnimeFace, MagicAura |
| `services/ar/filters/snapchat/*.js` | 28 | All snapchat-style filters |
| **Total** | **35** | |

### Secondary Chain: BackgroundBlur (mediapipe)

```
CameraCapture.jsx (line 4)
  └── import arFilterManager from '../../utils/ARFilterManager'

ARFilterManager.js (lines 12-13)
  ├── import VideoProcessor from '../services/videoEffects/VideoProcessor'
  └── import BackgroundBlur from '../services/videoEffects/BackgroundBlur'

BackgroundBlur.js (line 9)
  └── import { SelfieSegmentation } from '@mediapipe/selfie_segmentation'  ← 18KB gzip
```

---

## Why Home's Dependency Tree Is So Large

| Chunk | Gzip Size | Root Dependency |
|-------|-----------|-----------------|
| `Home-DEh6PCIN.js` | 9 KB | Home page UI |
| `PostCard-Cg8pSL6M.js` | 4 KB | Social feed posts |
| `EnhancedStoryCreator-D86z5VwT.js` | 75 KB | Story creator + AR camera + all filters |
| `BackgroundBlur-_UFkSOsJ.js` | 18 KB | mediapipe selfie segmentation |
| `three-vendor-BtSQy6Qj.js` | 176 KB | Three.js core (for AR 3D rendering) |
| `GlassCard-BdETDLhg.js` | 1 KB | UI glass component |
| `GlassModal-DqFeCKBZ.js` | 2 KB | UI glass modal |
| `ConfirmModal-TcIBXLap.js` | 1 KB | Confirm dialog |
| `index-DVn0Cd0L.js` | 1 KB | prop-types |
| `useOnlineStatus-DW63wmnr.js` | 1 KB | Online status hook |
| **Total** | **288 KB** | |

---

## Vite's __vite__mapDeps Behavior

When React.lazy resolves a chunk, Vite's `N()` function (the preload helper) reads `__vite__mapDeps` for that chunk and **eagerly fetches ALL listed dependencies**. This is correct behavior — it preloads what the chunk will need.

The Home chunk's mapDeps entry:
```js
__vite__mapDeps([6, 1, 2, 3, 7, 8, 9, 10, 11, 12, 13, 14, 15])
// Translates to:
// [6]  Home-DEh6PCIN.js
// [1]  react-vendor-CCNMgk3U.js
// [2]  map-vendor-DGyKg7vv.js
// [3]  map-vendor-Dgihpmma.css
// [7]  PostCard-Cg8pSL6M.js
// [8]  GlassCard-BdETDLhg.js
// [9]  GlassModal-DqFeCKBZ.js
// [10] index-DVn0Cd0L.js (prop-types)
// [11] EnhancedStoryCreator-D86z5VwT.js
// [12] ConfirmModal-TcIBXLap.js
// [13] BackgroundBlur-_UFkSOsJ.js
// [14] three-vendor-BtSQy6Qj.js        ← THE PROBLEM
// [15] useOnlineStatus-DW63wmnr.js
```

**This is NOT a Vite heuristic bug.** Vite correctly identifies that Home needs three-vendor (because Home → EnhancedStoryCreator → CameraCapture → useARFilters → Three.js is a real static dependency). The fix must break this static chain.

---

## Impact Assessment

### Current Load on /location (unauthenticated Lighthouse run)

| Category | Size (gzip) | Should Load? |
|----------|-------------|--------------|
| index (app shell) | 75 KB | YES |
| react-vendor | 55 KB | YES |
| map-vendor | 43 KB | YES (Leaflet CSS imported at top level) |
| Home + deps | 9 + 4 + 1 + 2 + 1 + 1 + 1 = 19 KB | NO |
| EnhancedStoryCreator | 75 KB | NO |
| BackgroundBlur | 18 KB | NO |
| three-vendor | 176 KB | NO |
| **Total unnecessary** | **288 KB** | |
| **Total necessary** | **173 KB** | |
| **% waste** | **62%** | |

### Projected Improvement After Fix

Removing 288KB gzip from the critical path on /location:

| Metric | Current (LS2-200) | Projected (LS2-201) | Delta |
|--------|-------------------|---------------------|-------|
| JS transferred | 462 KB gzip | ~174 KB gzip | -288 KB (-62%) |
| FCP | 3,846 ms | ~2,000-2,500 ms | -1,300 to -1,800 ms |
| LCP | 4,668 ms | ~2,500-3,200 ms | -1,500 to -2,100 ms |
| Performance Score | 72-74 | **82-90** | +8 to +18 |

**Note:** Even if ProtectedRoute stops redirecting (e.g., Login page is served instead), the Location chunk itself only adds 13KB + its AdvancedMapV2 deps — far less than the Home chunk tree.

---

## Why React.lazy() Is NOT Violated

All pages ARE correctly behind `React.lazy()`:
```jsx
const Home = lazy(() => import('./pages/Home'))           // ✓
const Location = lazy(() => import('./pages/Location'))   // ✓
```

React.lazy() is working correctly — it only loads Home WHEN React renders the Home component. The issue is that React DOES render Home (because of the auth redirect), and when it does, Vite correctly preloads ALL of Home's static dependencies including Three.js.

---

## Recommended Fixes

### Fix A: Dynamic import for AR system in CameraCapture (PRIMARY — breaks the Three.js chain)

Convert the static import of `useARFilters` in CameraCapture to a dynamic import:

```jsx
// CameraCapture.jsx — BEFORE
import useARFilters from '../../hooks/useARFilters'

// CameraCapture.jsx — AFTER
// useARFilters loaded on-demand when user opens camera with AR mode
const loadARFilters = () => import('../../hooks/useARFilters');
```

**Impact:** Removes three-vendor (176KB) + AR filter code from CameraCapture's static dependency tree. AR filters only load when the user actually activates the camera.

**Risk:** Low. AR filters are only used when the camera is actively open with AR mode enabled. Lazy loading adds ~100ms delay on first AR activation (acceptable UX).

### Fix B: Dynamic import for EnhancedStoryCreator in Home (SECONDARY — breaks the Home→ESC chain)

```jsx
// Home.jsx — BEFORE
import EnhancedStoryCreator from '../components/stories/EnhancedStoryCreator'

// Home.jsx — AFTER
const EnhancedStoryCreator = lazy(() => import('../components/stories/EnhancedStoryCreator'))
```

**Impact:** Removes EnhancedStoryCreator (75KB) + BackgroundBlur (18KB) + three-vendor (176KB) from Home's mapDeps entirely. These load only when user clicks "Create Story".

**Risk:** Very low. Story creation is behind a button click — users won't notice the lazy load.

### Fix C: Redirect unauthenticated to /login instead of / (TERTIARY — prevents Home loading entirely)

```jsx
function ProtectedRoute({ children }) {
  const { isAuthenticated } = useSelector((state) => state.auth)
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />  // ← Login is tiny, no Three.js
  }
  return children
}
```

**Impact:** When Lighthouse visits /location, it renders Login (2KB) instead of Home (288KB tree). Login has ZERO Three.js dependencies.

**Risk:** Low. Standard SPA pattern. May require updating the `/` route behavior.

---

## Recommended Implementation Order

| Priority | Fix | Impact | Effort | Risk |
|----------|-----|--------|--------|------|
| 1 | Fix B: Lazy EnhancedStoryCreator in Home | -269 KB gzip on Home | 5 min | Very low |
| 2 | Fix A: Dynamic import useARFilters | -176 KB on any AR consumer | 30 min | Low |
| 3 | Fix C: Redirect to /login | -288 KB on Lighthouse | 5 min | Low |

**Recommended strategy:** Apply Fix B + Fix C together (10 minutes of work). This gives maximum Lighthouse improvement with minimum risk. Fix A is a deeper refactor that can be done for GA.

### Expected Result After Fix B + C

```
Lighthouse visits: /location
  → ProtectedRoute: not authenticated → Navigate to /login
  → React renders Login page
  → Vite preloads: Login chunk (2KB) — no Three.js deps
  → Performance: FCP ~1.5-2.0s, Score: 85-95
```

Even without Fix C, Fix B alone removes three-vendor from Home's dependency tree:
```
Home renders (after redirect to /)
  → Vite preloads: Home (9KB) + PostCard (4KB) + shared UI (5KB)
  → NO EnhancedStoryCreator, NO three-vendor
  → Performance: FCP ~2.0-2.5s, Score: 80-88
```

---

## Other Pages Affected

| Page | Imports EnhancedStoryCreator? | Fix B Helps? |
|------|-------------------------------|-------------|
| Home (`/`) | YES (static, line 10) | YES |
| Stories (`/stories`) | YES (static, line 4) | YES (apply same pattern) |
| Profile (`/profile`) | YES (static, line 10) | YES (apply same pattern) |
| Location (`/location`) | NO | N/A (only affected via redirect) |
| Map (`/map`) | NO | N/A (only affected via redirect) |

---

## Verification Commands (Post-Fix)

```bash
# 1. Rebuild
cd client && npx vite build

# 2. Check Home's mapDeps — three-vendor should NOT be listed
node -e "
const fs = require('fs');
const c = fs.readFileSync('dist/assets/index-*.js', 'utf8');
const m = c.match(/Home[^,]+\",__vite__mapDeps\(\[([^\]]+)\]\)/);
console.log('Home deps:', m[1]);
// Should NOT include index for three-vendor
"

# 3. Run Lighthouse on /location
npx vite preview --port 4173 &
npx lighthouse http://localhost:4173/location --only-categories=performance \
  --chrome-flags="--headless=new --no-sandbox" --output=json | \
  node -e "process.stdin.on('data',d=>{const r=JSON.parse(d);console.log('Score:',Math.round(r.categories.performance.score*100))})"
# Expected: ≥76 (target), likely ≥82

# 4. Verify three-vendor NOT loaded
# Check Lighthouse network-requests audit for three-vendor absence
```

---

## Summary

| Item | Finding |
|------|---------|
| **Root cause** | Two-part: (1) ProtectedRoute redirects unauthenticated visits to `/` which renders Home; (2) Home statically imports EnhancedStoryCreator → CameraCapture → useARFilters → 35 AR files that import Three.js |
| **NOT a Vite bug** | Vite's `__vite__mapDeps` correctly lists three-vendor as a Home dependency because the static import chain is real |
| **NOT a React.lazy violation** | All pages use React.lazy(). The issue is WHAT renders after the auth redirect. |
| **NOT a barrel export issue** | No barrel/index file aggregates the AR imports — `useARFilters.js` imports them individually |
| **Primary fix** | Lazy-load EnhancedStoryCreator in Home/Stories/Profile (Fix B) |
| **Secondary fix** | Redirect to /login instead of / (Fix C) |
| **Deeper fix** | Dynamic import for useARFilters in CameraCapture (Fix A) |
| **Expected improvement** | 72-74 → 82-90 (+8 to +18 points) |
| **Effort** | 10-30 minutes (Fix B+C), 1 hour (Fix A) |
| **Risk** | Very low — all fixes defer optional features behind user actions |
