# Out of Scope — Location Services V2

**Authority**: This document is binding on all AI agents operating in this repository. If a feature, pattern, or technology appears below, do not implement it, suggest it, or create stories for it. No exceptions without explicit human operator approval.

**Rationale**: Large AI-assisted projects suffer from scope creep. Agents invent features, suggest "improvements," and expand deliverables — each individually reasonable, collectively fatal to shipping. This file is the boundary.

---

## Out of Scope for V2

### Features

- Offline maps / tile caching / ServiceWorker map cache
- ML-based route prediction or ETA estimation
- Geofencing automation (auto-trigger actions on enter/exit)
- Fleet management or vehicle tracking
- Indoor mapping / floor plans
- Augmented reality navigation or AR overlays on map
- Social check-ins or location sharing stories
- Location-based advertising or sponsored pins
- Custom map style editor (user-created themes)
- Multi-language map labels / i18n for map tiles
- Satellite or terrain tile layers
- Street View integration
- Traffic layer or real-time congestion data
- Weather overlay on map
- Elevation profiles or topographic data
- Turn-by-turn navigation with voice prompts
- Map download for offline use
- Custom marker creation by end users
- Location-based notifications / push alerts
- Predictive location (where user might go next)
- Historical heatmaps of user movement over time
- Collaborative real-time map editing
- Map annotations or drawing tools (beyond geofencing)
- Integration with external ride-sharing APIs (Uber, Lyft)
- Public transit routing or schedules

### Architecture & Infrastructure

- Migration to Mapbox GL JS, Google Maps, or any non-Leaflet map library
- GraphQL API layer (REST is sufficient and stable)
- Microservices decomposition of the main backend
- Kubernetes / container orchestration
- Global CDN for tile serving (we use CartoDB's CDN)
- Custom tile server or map rendering pipeline
- Real-time database (Firebase, Supabase) — MongoDB + Socket.io is the stack
- Server-side rendering (SSR) for the map page
- Native mobile app (React Native, Flutter)
- WebAssembly for map rendering
- Custom clustering algorithm (leaflet.markercluster is sufficient)
- State management migration (Zustand, Redux, Jotai) — four canonical hooks are the architecture
- New npm dependencies without architect approval (ARCH-7)
- Backend rewrite or framework migration (Express.js is the stack)
- Database migration from MongoDB to PostgreSQL/PostGIS

### Process & Tooling

- Automated deployment pipelines beyond what CI/CD already does
- Feature flag service (LaunchDarkly, etc.) — VITE env vars are sufficient
- Error monitoring SaaS integration (Sentry, Datadog) — structured logging is the M5 approach
- A/B testing framework for map features
- Performance monitoring dashboard (beyond Lighthouse CI)
- Load testing infrastructure
- Canary deployments or blue-green for the frontend

### Deferred Items (Not V2, Revisit Post-GA)

These were explicitly deferred in `ARCHITECTURE_DECISIONS.md` with revisit gates:

| ID | Item | Revisit Gate |
|----|------|-------------|
| AR-02 | Zustand migration for map state | Post-GA if hooks become unmaintainable |
| PF-05 | Tile prefetch on pan direction | Post-GA if tile load is measurable bottleneck |
| SC-02 | Web Worker for clustering | Post-GA if clustering > 16ms at 500 markers |
| SC-04 | Server-side viewport filtering | Backend team capacity available |
| MF-01 | Unified /api/v2/map endpoint | Backend team capacity + versioning strategy |
| MF-02 | Service Worker for map assets | Post-GA if repeat-visit perf is poor |
| UX-01 | Map style themes (dark/satellite/terrain) | Post-GA, product decision |
| UX-02 | Marker animation library | Post-GA if static markers get negative feedback |
| UX-04 | Keyboard shortcut overlay panel | Post-GA accessibility enhancement |
| UX-06 | Onboarding tour for new users | Post-GA, product decision |
| AR-05 | TypeScript migration for hooks | When team has TS experience |
| PF-08 | Virtual marker list for >1000 | Post-GA if marker counts exceed 1000 |
| SC-05 | Connection quality adaptive updates | Post-GA if mobile users report issues |
| SC-06 | Background tab throttling | Post-GA optimisation |

---

## How to Use This Document

### For AI Agents

Before suggesting any feature, check this list. If it appears here:
- Do not implement it
- Do not create backlog stories for it
- Do not add it to architecture documents
- Do not mention it as a "future improvement" in code comments
- Do not refactor code to "prepare for" it

### For Human Operators

To move an item from out-of-scope to in-scope:
1. Remove it from this file
2. Add a decision log entry in MASTER_TRACKER.md
3. Create the corresponding backlog story
4. Assign it to a milestone

### The Test

If you're about to suggest something and think "this would be nice to have" — check this file first. V2 ships when the 20 requirements pass and the 5 goals are met. Nothing else matters until then.

---

*This file exists because shipping beats perfection. Every feature added is a feature that delays the 20 requirements from passing. The enemy is not missing features — it is incomplete features.*
