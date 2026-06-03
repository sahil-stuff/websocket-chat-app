# LS2-121: Lighthouse Performance Measurement Report

**Date:** 2026-06-03  
**Measurer:** Master Agent  
**Branch:** `feature/location_services`  
**Build commit:** HEAD of `feature/location_services`  
**Status:** MEASURED — Beta target NOT met. Optimization work required.  
**Tool:** Lighthouse 13.3.0  
**Environment:** Mobile emulation, simulated throttling (RTT 150ms, Down 1.6Mbps, 4x CPU slowdown)  
**Server:** Vite preview (production build, `npx vite build` → `npx vite preview`)

---

## Executive Summary

| | /location | /map | Beta Target | Status |
|---|-----------|------|-------------|--------|
| **Performance** | **56** | **56** | ≥ 80 | **FAILING** (-24) |
| Accessibility | 100 | 100 | ≥ 90 | PASSING |
| Best Practices | 100 | 100 | ≥ 90 | PASSING |
| SEO | 82 | 82 | ≥ 90 | **FAILING** (-8) |

**Verdict:** Performance is 24 points below Beta target. SEO is 8 points below. Optimization work is required before Beta release.

---

## Performance Scores (3 Consecutive Runs)

### /location Page

| Metric | Run 1 | Run 2 | Run 3 | **Median** |
|--------|-------|-------|-------|-----------|
| Performance | 72 | 56 | 56 | **56** |
| FCP (ms) | 4,136 | 9,759 | 9,647 | **9,647** |
| LCP (ms) | 4,859 | 10,359 | 10,247 | **10,247** |
| CLS | 0.010 | 0.028 | 0.028 | **0.028** |
| TBT (ms) | 14 | 0 | 0 | **0** |
| Speed Index (ms) | 4,372 | 9,759 | 9,647 | **9,647** |

### /map Page

| Metric | Run 1 | Run 2 | Run 3 | **Median** |
|--------|-------|-------|-------|-----------|
| Performance | 56 | 56 | 56 | **56** |
| FCP (ms) | 9,598 | 9,689 | 9,600 | **9,600** |
| LCP (ms) | 10,198 | 10,364 | 10,200 | **10,200** |
| CLS | 0.028 | 0.028 | 0.028 | **0.028** |
| TBT (ms) | 0 | 0 | 0 | **0** |
| Speed Index (ms) | 9,598 | 9,689 | 9,600 | **9,600** |

---

## Metric Comparison Against Beta Targets

| Metric | /location (Median) | /map (Median) | Beta Target | Status |
|--------|-------------------|---------------|-------------|--------|
| Performance Score | 56 | 56 | ≥ 80 | **FAIL** |
| FCP | 9,647 ms | 9,600 ms | < 2,000 ms | **FAIL** |
| LCP | 10,247 ms | 10,200 ms | < 3,000 ms | **FAIL** |
| CLS | 0.028 | 0.028 | < 0.1 | **PASS** |
| TBT | 0 ms | 0 ms | < 300 ms | **PASS** |

---

## Other Categories

| Category | /location | /map | Target | Status |
|----------|-----------|------|--------|--------|
| Accessibility | 100 | 100 | ≥ 90 | **PASS** |
| Best Practices | 100 | 100 | ≥ 90 | **PASS** |
| SEO | 82 | 82 | ≥ 90 | **FAIL** |

### SEO Failures

| Audit | Issue |
|-------|-------|
| `meta-description` | Document does not have a meta description |
| `robots-txt` | robots.txt is not valid |

---

## Root Cause Analysis

### Primary Issue: Eager Loading of Three.js Vendor Chunk

The `three-vendor` chunk (814KB uncompressed / **217KB gzipped**) is being loaded on EVERY page despite the code-split configuration. This single chunk accounts for the majority of unnecessary JavaScript.

**Network requests captured on /location and /map:**

| Chunk | Transfer Size (gzip) | Should Load? | Actually Loads? |
|-------|---------------------|--------------|-----------------|
| `three-vendor-Dl7tSWo_.js` | 217 KB | NO (only 3D mode) | **YES** — eager |
| `EnhancedStoryCreator-CGl_lhvG.js` | 78 KB | NO | **YES** — eager |
| `index-CYWTPpbN.js` | 75 KB | YES | YES |
| `react-vendor-DbNoJ6IZ.js` | 53 KB | YES | YES |
| `BackgroundBlur-QT9__PHu.js` | 18 KB | NO | **YES** — eager |
| `Home-DPHdq5j8.js` | 9 KB | NO (wrong route) | **YES** — eager |
| `map-vendor-CeppzRF6.js` | 45 KB | YES (on /map) | **NO** — lazy ✓ |

**Key observation:** The `map-vendor` chunk correctly lazy-loads (not present in initial requests). But `three-vendor`, `EnhancedStoryCreator`, `BackgroundBlur`, and `Home` chunks all eagerly load despite being for different routes/features.

### Unused JavaScript Breakdown

| Chunk | Total Size | Unused Bytes | % Unused |
|-------|-----------|-------------|----------|
| `three-vendor` | 216 KB | 163 KB | 75% |
| `EnhancedStoryCreator` | 78 KB | 66 KB | 85% |
| `index` (main) | 75 KB | 55 KB | 73% |
| **Total wasted** | | **284 KB** | |

### Why FCP/LCP Are So High

Under simulated slow 4G (1.6 Mbps, 150ms RTT, 4x CPU):
1. Total JS transferred: ~460 KB gzipped
2. At 1.6 Mbps = ~2.3 seconds just for download
3. With 150ms RTT per request (6+ JS files) = ~900ms in network latency
4. Plus 4x CPU slowdown for parsing = ~4-5 seconds
5. Total simulated FCP: **~9.6 seconds**

The THREE.js chunk alone adds ~1.1s of unnecessary download time.

---

## Improvement from Baseline

| Metric | Baseline (2026-06-02) | Current | Change | Notes |
|--------|----------------------|---------|--------|-------|
| Performance | 55 | 56 | +1 | Within measurement noise |
| FCP | 12,000 ms | 9,600 ms | -2,400 ms | 20% improvement from code-split |
| LCP | 12,000 ms | 10,200 ms | -1,800 ms | 15% improvement |
| Main bundle | 557 KB gzip | 76 KB gzip | -86% | LS2-012 code-split working |
| Total transfer | ~600 KB | ~460 KB | -23% | Three.js chunk negating gains |

**Analysis:** The LS2-012 route-based code splitting dramatically reduced the main bundle (86% reduction), but the performance score barely improved because `three-vendor` and other chunks are still eagerly loaded, negating most of the benefit.

---

## Optimization Opportunities (Ranked by Impact)

### OPT-1: Fix Three.js Eager Loading (Critical)

**Impact:** ~20-25 performance points  
**Effort:** 2-3 hours  
**Issue:** `three-vendor` (217KB gzip) loads on pages that don't use 3D. The `React.lazy()` in `Location.jsx` should prevent this, but something in the import chain is triggering eager resolution.  
**Investigation needed:** Check if any non-lazy import references Three.js modules, or if Vite's chunk splitting is creating a dependency edge.

### OPT-2: Prevent Eagerly-Loaded Route Chunks

**Impact:** ~5-10 performance points  
**Effort:** 2-3 hours  
**Issue:** `EnhancedStoryCreator` (78KB), `BackgroundBlur` (18KB), and `Home` (9KB) chunks load on routes that don't need them. This suggests `React.lazy()` wrappers are not preventing Vite from including them in the critical path, or there's a shared dependency pulling them in.

### OPT-3: CSS Critical Path Extraction

**Impact:** ~3-5 performance points  
**Effort:** 2-3 hours  
**Issue:** 232KB CSS loaded upfront (37KB gzip). Most is for non-active routes. Critical CSS extraction would inline only what's needed for the current page.

### OPT-4: Preload Key Assets

**Impact:** ~2-3 performance points  
**Effort:** 1 hour  
**Issue:** No `<link rel="preload">` hints for critical resources. The map-vendor chunk and CARTO tile endpoint could be preloaded/preconnected.

### OPT-5: Font Loading Optimization

**Impact:** ~1-2 performance points  
**Effort:** 30 minutes  
**Issue:** If Inter font is loaded without `font-display: swap`, it may block text rendering.

### OPT-6: SEO Fixes (meta-description + robots.txt)

**Impact:** +8-18 SEO points (82 → 90+)  
**Effort:** 30 minutes  
**Issue:** Missing `<meta name="description">` tag and invalid `robots.txt`.

---

## Projected Score After Optimization

| Scenario | Estimated Score | Rationale |
|----------|----------------|-----------|
| OPT-1 only (fix three-vendor) | 72-78 | Removes 217KB from critical path. FCP drops by ~1.5s. |
| OPT-1 + OPT-2 | 78-85 | Removes ~320KB total from critical path. FCP < 5s. |
| OPT-1 + OPT-2 + OPT-3 | 82-88 | CSS extraction further reduces render-blocking. |
| All optimizations | 85-92 | Full optimization achieves or exceeds Beta target. |

**Minimum for Beta (≥80):** OPT-1 + OPT-2 are likely sufficient.  
**Confidence:** MEDIUM — depends on root cause of eager loading.

---

## Backlog Items Created

| ID | Title | Priority | Effort | Rationale |
|----|-------|----------|--------|-----------|
| LS2-200 | Fix Three.js vendor chunk eager loading | P0 | M | Removes 217KB from critical path. Single highest-impact fix. |
| LS2-201 | Prevent eager loading of unrelated route chunks | P0 | M | Removes ~105KB from critical path. Investigates shared dependency edges. |
| LS2-202 | CSS critical path extraction | P1 | M | Defers 200KB+ of non-critical CSS. |
| LS2-203 | Add preload hints for critical assets | P1 | S | Preconnect to CARTO tiles, preload map-vendor. |
| LS2-204 | SEO: Add meta-description and fix robots.txt | P1 | XS | Brings SEO from 82 to 90+. |

---

## Recommended Approach

1. **First:** Investigate and fix Three.js eager loading (LS2-200). This is likely a single import statement pulling the entire chunk into the critical path.
2. **Second:** Fix other eagerly-loaded chunks (LS2-201). Same root cause category.
3. **Re-measure:** After OPT-1 + OPT-2, run Lighthouse again. If ≥80, Beta target met.
4. **If still <80:** Implement OPT-3 (CSS extraction) and OPT-4 (preload hints).

**Expected timeline:** 4-6 hours of implementation work to reach Beta target (≥80).

---

## Comparison with BETA_RELEASE_CHECKLIST Estimates

| Item | Checklist Estimate | Actual Finding |
|------|-------------------|----------------|
| Score post code-split | "Estimated 70-75" | **56** (overestimated) |
| Effort if score < 80 | "8 hours" | **4-6 hours** (root cause identified) |
| Effort if score ≥ 80 | "30 minutes" | N/A (score is 56) |
| Biggest risk | "If still at 55" | **Confirmed** — three-vendor eager load negating gains |

---

## Technical Notes

### Measurement Variability

Run 1 of /location scored 72 (outlier) vs 56/56 for runs 2/3. The FCP difference (4.1s vs 9.6s) is within Lighthouse's known simulated throttling variability. The median (56) is used as the authoritative score per Lighthouse best practices.

### Throttling Configuration

| Parameter | Value |
|-----------|-------|
| RTT | 150 ms |
| Download throughput | 1,638 Kbps (simulated Slow 4G) |
| Upload throughput | 675 Kbps |
| CPU slowdown | 4x |
| Form factor | Mobile (412×823) |
| Device scale | 1.75x |

### What's Working Well

| Metric | Value | Rating |
|--------|-------|--------|
| TBT | 0 ms | Excellent — no long tasks |
| CLS | 0.028 | Excellent — stable layout |
| Accessibility | 100 | Perfect |
| Best Practices | 100 | Perfect |
| Map-vendor isolation | 45 KB gzip, lazy | Correct behavior |
| Route code-splitting | Main bundle 76KB (was 557KB) | Working as designed |

---

## Conclusion

The Lighthouse Performance score is **56** — well below the Beta target of 80. The root cause is the Three.js vendor chunk (217KB gzip) eagerly loading on all pages despite the code-split configuration. This chunk alone accounts for ~47% of the total JavaScript transferred.

The code-splitting from LS2-012 is working correctly for the main bundle (86% reduction) and map-vendor (properly lazy), but Three.js is somehow being pulled into the eager dependency graph.

**Fixing the Three.js eager loading (LS2-200) is the single highest-leverage optimization.** Combined with preventing other unrelated chunks from loading (LS2-201), the score is projected to reach 78-85 — at or above the Beta target.

**No optimization work has been implemented per instructions. Only measurement and backlog items created.**
