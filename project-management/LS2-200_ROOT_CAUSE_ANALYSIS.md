# LS2-200: Three.js Vendor Chunk Eager Loading — Root Cause Analysis

**Date:** 2026-06-03  
**Analyst:** Performance Engineer / Bundle Analysis Agent / Master Agent  
**Branch:** `feature/location_services`  
**Status:** ROOT CAUSE IDENTIFIED — fix not implemented  
**Severity:** Critical (accounts for 47% of JS transferred on every page)

---

## Executive Summary

The `three-vendor` chunk (814KB / 217KB gzip) loads on **every page** because it contains `react/jsx-runtime` — the function every JSX component needs to render. This is caused by Vite's array-style `manualChunks` configuration misassigning `react/jsx-runtime` into the `three-vendor` chunk instead of `react-vendor`.

---

## Root Cause

### The Problem

```
vite.config.js:80-84

manualChunks: {
  'react-vendor': ['react', 'react-dom', 'react-router-dom'],
  'three-vendor': ['three', '@react-three/fiber', '@react-three/drei'],  ← PROBLEM
  'map-vendor': ['leaflet', 'react-leaflet']
}
```

### The Mechanism

1. `@react-three/fiber` (in `three-vendor` list) **depends on** `react/jsx-runtime` and `react-dom/client`
2. Vite/Rollup's array-style `manualChunks` matches packages by **top-level name in node_modules**
3. `react-vendor` claims `'react'` — but this matches `node_modules/react/index.js`, NOT `node_modules/react/jsx-runtime.js`
4. When Rollup resolves `@react-three/fiber`'s dependency on `react/jsx-runtime`, it cannot place it in `react-vendor` (name mismatch on subpath exports)
5. Rollup places `jsx-runtime` in the same chunk as its first consumer: **`three-vendor`**
6. Result: `three-vendor` contains:
   - Three.js core (correct)
   - @react-three/fiber (correct)
   - @react-three/drei (correct)
   - **react/jsx-runtime** (INCORRECT — should be in react-vendor)
   - **react-dom/client** (INCORRECT — should be in react-vendor)
   - **Vite's modulepreload polyfill** (INCORRECT — follows jsx-runtime)

### The Consequence

Since EVERY React component calls `jsx()` or `jsxs()` to render, and those functions live in `three-vendor`:
- Every lazy-loaded route chunk has a **static import** from `three-vendor`
- Vite's HTML plugin generates `<link rel="modulepreload" href="three-vendor-*.js">` in `index.html`
- The browser downloads and parses 217KB of Three.js on **every page load** before rendering can begin

---

## Evidence

### 1. HTML modulepreload (forces browser download)

```html
<!-- dist/index.html, line 14 -->
<link rel="modulepreload" crossorigin href="/assets/three-vendor-Dl7tSWo_.js">
```

### 2. Static import in every chunk (Login.jsx — has zero Three.js code)

```js
// dist/assets/Login-BmMKsvWh.js (first bytes)
import{j as e}from"./three-vendor-Dl7tSWo_.js";
//      ^ jsx function — needed to render ANY component
```

### 3. JSX runtime lives inside three-vendor

```js
// dist/assets/three-vendor-Dl7tSWo_.js (contains jsx-runtime implementation)
var rg;function qx(){if(rg)return Yo;rg=1;
  var r=nu(),e=Symbol.for("react.element"),t=Symbol.for("react.fragment")...
  function l(c,u,h){...}
  return Yo.Fragment=t,Yo.jsx=l,Yo.jsxs=l,Yo
}
```

### 4. react-vendor does NOT contain jsx-runtime

```
$ grep -c "jsx\|jsxs" dist/assets/react-vendor-DbNoJ6IZ.js
0
```

### 5. Every lazy route depends on three-vendor (index 1 in mapDeps)

```js
// ALL 50+ lazy routes include index 1 (three-vendor) in their deps:
__vite__mapDeps([0,1,2])   // Login: deps = [Login, three-vendor, react-vendor]
__vite__mapDeps([3,1,2])   // Register
__vite__mapDeps([5,1,2,6,7,8,9,10,11,12])  // Home
__vite__mapDeps([35,1,2,36,37,38,39,40,8]) // Location
// ... every single route includes "1" (three-vendor)
```

---

## Dependency Tree

```
index.html
├── <link rel="modulepreload" href="three-vendor-*.js">  ← EAGERLY DOWNLOADED
├── <link rel="modulepreload" href="react-vendor-*.js">
├── <script type="module" src="index-*.js">
│   └── import { jsx } from "./three-vendor-*.js"  ← static dep (jsx-runtime)
│   └── import { ... } from "./react-vendor-*.js"
│   └── React.lazy(() => import("./Location-*.js"))
│       └── import { jsx } from "./three-vendor-*.js"  ← EVERY chunk needs this
│       └── import { ... } from "./react-vendor-*.js"
│       └── import { ... } from "./AdvancedMapV2-*.js"
│           └── import { jsx } from "./three-vendor-*.js"
│           └── ...

three-vendor-*.js CONTAINS:
├── react/jsx-runtime  (jsx, jsxs, Fragment)     ← WRONG CHUNK
├── react-dom/client   (createRoot, hydrateRoot) ← WRONG CHUNK
├── Vite modulepreload polyfill                  ← WRONG CHUNK
├── three (core)       ← correct
├── @react-three/fiber ← correct
└── @react-three/drei  ← correct

react-vendor-*.js CONTAINS:
├── react (useState, useEffect, etc.)
├── react-dom (render internals)
└── react-router-dom
```

---

## Impact Assessment

### Current Bundle Impact

| What loads on EVERY page | Size (gzip) | Should load? |
|--------------------------|-------------|--------------|
| three-vendor (814KB raw) | **217 KB** | NO |
| react-vendor | 54 KB | YES |
| index (main) | 76 KB | YES |
| CSS | 37 KB | YES |
| **Total unnecessary** | **217 KB** | |

### Network Impact (Simulated Slow 4G: 1.6 Mbps)

| Metric | With three-vendor | Without (projected) |
|--------|-------------------|---------------------|
| Download time for three-vendor | ~1,100 ms | 0 ms |
| Parse time (4x CPU) | ~500 ms | 0 ms |
| **Total wasted time** | **~1,600 ms** | **0 ms** |

### Lighthouse Score Impact

| Scenario | Current | Projected (fixed) | Delta |
|----------|---------|-------------------|-------|
| Performance score | 56 | 75-82 | +19 to +26 |
| FCP | 9,600 ms | ~5,500-6,500 ms | -3,100 to -4,100 ms |
| LCP | 10,200 ms | ~6,500-7,500 ms | -2,700 to -3,700 ms |

**Note:** Additional gains from LS2-201 (stopping other unnecessary chunks) would push score to 80-88.

---

## Why React.lazy() Is Working Correctly

React.lazy() IS correctly configured:
- `const Location = lazy(() => import('./pages/Location'))` — dynamic import ✓
- Location.jsx uses `load3DEngine()` with dynamic `Promise.all([import(...)])` for 3D modules ✓
- The Meeting → Whiteboard → GalacticCelebration chain is lazy-loaded ✓

The issue is NOT with React.lazy(). The issue is that `manualChunks` has placed a **universally-required module** (`jsx-runtime`) into a chunk named for an optional feature (`three-vendor`).

---

## Why Vite manualChunks Is Misconfigured

### How Array-Style manualChunks Works

When `manualChunks` is an object with arrays, Vite checks each module's resolved ID:
```
Module: /node_modules/react/index.js
  → matches 'react' in react-vendor? YES → placed in react-vendor ✓

Module: /node_modules/react/jsx-runtime.js  
  → matches 'react' in react-vendor? DEPENDS ON IMPLEMENTATION
  → If match is `id.includes('/node_modules/react/')` → YES
  → If match is `id === 'react'` (bare specifier only) → NO
```

In Vite's current implementation, the array match uses the **bare import specifier**, not the file path. The specifier `react/jsx-runtime` is imported by `@react-three/fiber` as:
```js
import { jsx } from 'react/jsx-runtime';
```

Vite resolves this to `node_modules/react/jsx-runtime.js` but the `manualChunks` array check matches against the bare specifier `react/jsx-runtime` — which does NOT exactly equal `'react'` in the array.

Since `@react-three/fiber` is in the `three-vendor` list, and it depends on `react/jsx-runtime`, Rollup places `jsx-runtime` into `three-vendor` as a transitive dependency.

---

## Recommended Fix (Not Implemented)

### Option A: Function-Style manualChunks (Recommended)

Replace the array-style config with a function that properly groups by package name prefix:

```js
manualChunks(id) {
  if (id.includes('node_modules')) {
    if (id.includes('node_modules/react/') || 
        id.includes('node_modules/react-dom/') || 
        id.includes('node_modules/react-router')) {
      return 'react-vendor';
    }
    if (id.includes('node_modules/three/') || 
        id.includes('node_modules/@react-three/')) {
      return 'three-vendor';
    }
    if (id.includes('node_modules/leaflet/') || 
        id.includes('node_modules/react-leaflet/')) {
      return 'map-vendor';
    }
  }
}
```

**Advantage:** Explicitly groups ALL React subpath imports (`react/jsx-runtime`, `react-dom/client`) into `react-vendor`. Three.js code stays in `three-vendor` but no longer pulls in jsx-runtime.

### Option B: Add jsx-runtime explicitly to react-vendor array

```js
'react-vendor': ['react', 'react-dom', 'react-router-dom', 'react/jsx-runtime', 'react-dom/client'],
```

**Disadvantage:** Fragile — any new React subpath import could slip through. Function-style is more robust.

### Expected Result After Fix

```
three-vendor-*.js:
├── three (core)           ← correct, ~750KB raw
├── @react-three/fiber     ← correct
└── @react-three/drei      ← correct
→ Only loaded by Meeting/Whiteboard/3D mode (lazy routes)
→ NOT in index.html modulepreload
→ NOT imported by Login/Home/Map/Location chunks

react-vendor-*.js:
├── react (useState, useEffect, etc.)
├── react/jsx-runtime      ← FIXED: now here
├── react-dom              ← FIXED: now here
├── react-dom/client       ← FIXED: now here  
└── react-router-dom
→ Correctly modulepreloaded (needed by all pages)
→ Size increase: ~2-3KB (jsx-runtime is tiny)
```

---

## Secondary Issue: Home/EnhancedStoryCreator Loading (LS2-201)

### Observation

On `/location`, these unrelated chunks also load:
- `Home-DPHdq5j8.js` (9KB gzip)
- `EnhancedStoryCreator-CGl_lhvG.js` (78KB gzip)
- `BackgroundBlur-QT9__PHu.js` (18KB gzip)

### Root Cause (Separate from LS2-200)

This is likely caused by:
1. Vite's modulepreload polyfill (which lives inside three-vendor) resolving initial route deps eagerly
2. OR React Suspense boundary resolving nearby routes during concurrent rendering
3. OR the `<Route path="/" element={<Home />} />` route briefly matching during initial React Router setup

**Impact:** ~105KB gzip of unnecessary JS. Worth investigating separately after LS2-200 is fixed, as fixing LS2-200 changes the chunk graph significantly.

---

## Additional Three.js Import Locations (Not Contributing to Eager Loading)

These files import Three.js but are all behind lazy boundaries:

| File | Lazy Boundary | Status |
|------|--------------|--------|
| `services/location3d/*.js` (4 files) | `Location.jsx` → `load3DEngine()` | ✓ Correct |
| `components/location3d/*.jsx` (4 files) | Same boundary | ✓ Correct |
| `whiteboard/games/tictactoe/GalacticCelebration.jsx` | `Meeting.jsx` (lazy) → `WhiteboardCanvas` → `WinnerModal` | ⚠️ Static chain but behind lazy Meeting |
| `services/ar/*.js` (14 files) | Unknown — needs audit | ⚠️ Potential issue |
| `components/map/MapScene.jsx` | Dead code (no importer) | ✓ Safe |
| `components/map/markers/BaseMarker.jsx` | Only imported by MapScene (dead) | ✓ Safe |
| `components/map/markers/AvatarMarker.jsx` | Only imported by MapScene (dead) | ✓ Safe |
| `utils/mapUtils.js` | Imported by GeofenceEditor, RoutePlanner, MapScene | ⚠️ Potential issue for those routes |

### `utils/mapUtils.js` — Secondary Risk

```js
// utils/mapUtils.js line 6
import * as THREE from 'three';
```

This file is imported by:
- `components/map/v2/GeofenceEditor.jsx` (used by `/maps/geofences` route)
- `pages/maps/RoutePlanner.jsx` (used by `/maps/route-planner` route)
- `components/map/MapScene.jsx` (dead code)

After fixing LS2-200, `mapUtils.js` will cause `three-vendor` to load on the GeofenceManager and RoutePlanner routes. This is less critical (those are low-traffic routes) but should be addressed by splitting `mapUtils.js` into 2D-only utils (no Three.js) and 3D utils (with Three.js).

---

## Verification Commands

After implementing the fix, verify with:

```bash
# 1. Build
cd client && npx vite build

# 2. Check index.html — three-vendor should NOT appear in modulepreload
grep "three-vendor" dist/index.html
# Expected: no output

# 3. Check Login chunk — should NOT import from three-vendor
head -c 200 dist/assets/Login-*.js | grep "three-vendor"
# Expected: no output

# 4. Check react-vendor — should contain jsx
grep -c "jsx" dist/assets/react-vendor-*.js
# Expected: > 0

# 5. Run Lighthouse
npx vite preview --port 4173 &
npx lighthouse http://localhost:4173/location --preset=perf --chrome-flags="--headless --no-sandbox"
# Expected: Performance >= 75 (from this fix alone)
```

---

## Summary

| Item | Finding |
|------|---------|
| **Root cause** | `manualChunks` array-style config places `react/jsx-runtime` in `three-vendor` instead of `react-vendor` |
| **Mechanism** | `@react-three/fiber` depends on `react/jsx-runtime`; Rollup can't resolve the subpath to the `'react'` entry in `react-vendor` |
| **Effect** | Every component imports from `three-vendor` for JSX rendering; HTML modulepreloads 217KB Three.js on all pages |
| **Fix** | Switch to function-style `manualChunks` that matches on `node_modules/react/` path prefix |
| **Expected improvement** | Performance 56 → 75-82 (+19 to +26 points) |
| **Effort** | 1-2 hours (config change + verification) |
| **Risk** | Low — only changes chunk assignment, not code behavior |
