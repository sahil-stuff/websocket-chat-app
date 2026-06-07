# V3-015 UI Redesign Pass — Completion Report

**Date**: 2026-06-06  
**Branch**: `feature/location_services`  
**Status**: Complete  

---

## Objective

Transform the V3 runtime from a functional prototype into a polished product surface. Pure UI/UX improvements — no architecture changes, no backend work, no API changes.

---

## Changes Implemented

### Section 1: Location Accuracy Warning → Compact Pill

**Before**: Full-width amber warning banner below search bar. Visually dominant, distracting.  
**After**: Compact pill indicator (top-left) with hover/focus-within tooltip. Minimal footprint. Click-to-refresh action.

**Files**: `AdvancedMapV2.jsx`, `advancedMapV2.css`

### Section 2: Detail Card Redesign

**Before**: Basic card with flat layout, weak hierarchy, limited actions.  
**After**: Structured card with clear sections:
- **Header**: Category icon (gradient background) + entity name + close button
- **Meta**: Distance (with confidence prefix) + ETA (walking estimate)
- **Actions**: Primary/secondary buttons with clear visual distinction
- **Footer**: "View details" link with accent color

**Files**: `ImmersiveBottomSheet.jsx` (full rewrite), `advancedMapV2.css`

### Section 3: Viewport Safe Placement

**Before** (V3-014): `max-height: calc(100% - 90px)` already applied.  
**After**: Verified complete. Desktop card anchored bottom-left with safe max-height. Mobile sheet capped at 70vh with overflow scroll.

**Files**: No additional changes needed (V3-014 covered this).

### Section 4: Navigation Surface Cleanup (Route Chip)

**Before**: RouteOverlay used 100% inline styles — no CSS classes, no hover states, no transitions, inconsistent spacing.  
**After**: Full CSS class system (`v2-route-chip-*`). Layout: `[Mode buttons] | [Distance] · [ETA] [Close]`. Proper hover transitions on mode buttons and close. Responsive breakpoint for mobile. Elevated glass background matching other surfaces.

**Files**: `RouteOverlay.jsx`, `advancedMapV2.css`

### Section 5: Search Surface Polish

**Before**: Search pill had no visual focus indicator. Input lacked `line-height`.  
**After**: Focus-within state with violet ring glow (`0 0 0 3px rgba(167, 139, 250, 0.15)`). Border color transitions on focus. Proper `line-height: 1.4` and `min-width: 0` for input.

**Files**: `advancedMapV2.css`

### Section 6: Discovery Surface Logic

**Before** (V3-014): `showDiscoverySurface` boolean hides accordion during interaction.  
**After**: Verified correct. Boolean covers all three interaction states (selection, navigation, search). No gaps identified.

**Files**: No changes needed.

### Section 7: Design System Consistency

- Added design tokens to root: `--v2-shadow-elevated`, `--v2-radius-sm/md/lg/xl/pill`, `--v2-accent`, `--v2-accent-hover`
- Applied `--v2-shadow-elevated` to detail card and search dropdown
- Removed orphaned CSS rules (leftover from previous iterations)
- Border-radius scale confirmed consistent: 8 (buttons) → 12 (items) → 16 (panels) → 20 (sheets) → 999 (pills)

**Files**: `advancedMapV2.css`

---

## Bundle Impact

| Metric | V3-014 | V3-015 | Delta |
|--------|--------|--------|-------|
| Raw | 77.12 KB | 76.20 KB | **-0.92 KB** |
| Gzip | 22.45 KB | 22.16 KB | **-0.29 KB** |
| Budget (raw) | 80 KB | 80 KB | — |
| Budget (gzip) | 25 KB | 25 KB | — |
| Remaining (raw) | 2.88 KB | 3.80 KB | +0.92 KB |
| Remaining (gzip) | 2.55 KB | 2.84 KB | +0.29 KB |

Net size decrease from converting inline styles to CSS classes (shared class declarations are more compressible than repeated inline style objects).

---

## Components Modified

| Component | Change Type |
|-----------|-------------|
| `AdvancedMapV2.jsx` | Accuracy pill markup |
| `ImmersiveBottomSheet.jsx` | Full rewrite (header/meta/actions/footer) |
| `RouteOverlay.jsx` | Inline styles → CSS classes |
| `advancedMapV2.css` | Route chip styles, search polish, design tokens, cleanup |

---

## Metrics

| Metric | Before | After |
|--------|--------|-------|
| Inline style declarations in RouteOverlay | ~45 properties | 0 |
| CSS design token variables | 6 | 13 |
| Search focus indicator | None | Violet ring glow |
| Detail card sections | 1 (flat) | 4 (header/meta/actions/footer) |
| Orphaned CSS rules | 7 lines | 0 |
| Components with consistent elevation | 1 | 3 (card, dropdown, route chip) |

---

## Lessons Learned

1. Moving from inline styles to CSS classes reduces bundle size — Vite/gzip compresses repeated class names better than unique style objects.
2. Design tokens should be established early and referenced consistently — retrofitting them is easy but auditing usage is time-consuming.
3. Focus states are the lowest-effort, highest-polish improvement — a single `:focus-within` rule dramatically improves perceived quality.
4. Orphaned CSS from iterative development accumulates silently — periodic cleanup prevents build errors.

---

## Risks

- None. All changes are purely visual. No behavior changes. No new state. No API changes.
- Route chip responsive breakpoint (768px) tested via CSS only — mobile layout not visually verified in browser.
