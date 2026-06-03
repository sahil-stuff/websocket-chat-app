# Map Designs — Version Index

> **Map engine**: Leaflet.js + CartoDB dark tiles (unchanged across all versions)
> **Latest design**: `v4-premium/design-PREMIUM-V3.html` ← START HERE

---

## Version Overview

| Version | Folder | Count | Status | Purpose |
|---------|--------|-------|--------|---------|
| V1 | `v1-prototypes/` | 6 | ❌ Archived | First-ever drafts, agent-built proof-of-concept pieces |
| V2 | `v2-feature-demos/` | 14 | ❌ Archived | Feature-focused demos (routing, clustering, privacy, etc.) |
| V3a | `v3-style-variants/` | 12 | ⚠️ Reference | Visual style explorations (minimalist → 3D buildings) |
| V3b | `v3-category-screens/` | 7 | ⚠️ Reference | Per-category hub screens (social, events, business…) |
| V4 | `v4-premium/` | 1 | ✅ CURRENT | Premium design with all 8 visual effects |

---

## V1 — Prototypes (`v1-prototypes/`)
> **Status: Archived** — do not use as reference

| File | Description |
|------|-------------|
| `spatial-social-map.html` | Very first map prototype |
| `ULTIMATE_MAP_V1_START.html` | First attempt at "ultimate" layout |
| `SHARED_TEMPLATE.html` | Base template skeleton |
| `agent1-map-core.html` | Agent-built: core map setup |
| `agent2-marker-system.html` | Agent-built: marker rendering |
| `agent3-distance-navigation.html` | Agent-built: distance/nav |

---

## V2 — Feature Demos (`v2-feature-demos/`)
> **Status: Archived** — individual feature proofs, not full designs

| File | Feature Demonstrated |
|------|---------------------|
| `DEMO_02_ALL_16_SERVICES.html` | All 16 service types on map |
| `DEMO_03_ADVANCED_SEARCH_ROUTING.html` | Search + routing |
| `DEMO_05_REALTIME_UPDATES.html` | Real-time marker updates |
| `DEMO_06_PRIVACY_CONTROLS.html` | Privacy/ghost mode controls |
| `DEMO_07_CLUSTERING_HEATMAPS.html` | Marker clustering + heatmap |
| `DEMO_08_MULTI_STOP_ROUTING.html` | Multi-stop route planning |
| `DEMO_09_STANDARDIZED_LAYOUT.html` | Standardized layout attempt |
| `ANALYTICS_DASHBOARD.html` | Map analytics panel |
| `BUSINESS_DISCOVERY.html` | Business discovery flow |
| `EVENT_EXPLORER.html` | Event browsing flow |
| `PRIVACY_FOCUSED.html` | Privacy-first layout |
| `REALTIME_SOCIAL_MAP.html` | Social real-time map |
| `ROUTE_PLANNER.html` | Route planning UI |
| `INTEGRATED_MAP_DEMO.html` | Integrated full demo |

---

## V3a — Style Variants (`v3-style-variants/`)
> **Status: Reference only** — used to extract design patterns for V4

| File | Style |
|------|-------|
| `design-1-minimalist.html` | Minimalist clean |
| `design-2-dark-glass.html` | Dark glassmorphism ← best reference |
| `design-3-split-view.html` | Split map+panel |
| `design-4-fullscreen-immersive.html` | Fullscreen immersive ← best reference |
| `design-5-dashboard.html` | Dashboard layout |
| `design-6-heatmap-focused.html` | Heatmap-centric |
| `design-7-cluster-detailed.html` | Cluster-heavy |
| `design-8-timeline-story.html` | Timeline/story mode |
| `design-9-ar-overlay.html` | AR-style overlay |
| `design-10-3d-buildings.html` | 3D buildings |
| `MAGICAL_DESIGN_DEMO.html` | Design tokens reference |
| `ULTIMATE_ALL_FEATURES.html` | All features combined ← best reference |
| `map-home-hub.html` | Home hub layout |

---

## V3b — Category Screens (`v3-category-screens/`)
> **Status: Reference only** — per-category UX exploration

| File | Category Screen |
|------|----------------|
| `01-map-home-hub.html` | Main hub / all categories |
| `02-social-dating.html` | Social & Dating |
| `03-discovery-events.html` | Discovery & Events |
| `04-business-services.html` | Business & Services |
| `05-utilities-transport.html` | Utilities & Transport |
| `06-entertainment-culture.html` | Entertainment & Culture |
| `07-marketplace-shopping.html` | Marketplace & Shopping |

---

## V4 — Premium (`v4-premium/`) ✅ CURRENT LATEST

| File | Description |
|------|-------------|
| `design-PREMIUM-V3.html` | **Latest design** — all 8 visual effects implemented |

### V4 Features
- ✅ 3D Marker Models (CSS radial highlight + ground shadow + per-type gradients)
- ✅ Particle Halo Effects (orbiting particles + sonar rings for user location)
- ✅ Animated Category Transitions (dissolve + spring emerge)
- ✅ WebGL Heatmap (custom GLSL shaders, additive blending)
- ✅ Glassmorphic Depth Layers (4 levels + 8 glow shadow variants)
- ✅ Cluster Bubble Animations (pop explosion + sonar rings)
- ✅ Trail/Flow Effects (SVG bezier paths with dash animation)
- ✅ Dynamic Background Gradient (per-category color palette)

---

## Naming Convention (going forward)

All new designs must go in `v4-premium/` or a new versioned folder:

```
v4-premium/
  design-PREMIUM-V3.html       ← current
  design-PREMIUM-V4.html       ← next iteration (when created)

v5-next/                       ← when V5 work begins
  design-V5-[variant].html
```

**Never create design files in the root `/screens/maps/` or unversioned subdirectories.**
