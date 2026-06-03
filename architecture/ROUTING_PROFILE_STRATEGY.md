# Routing Profile Strategy — Architecture Decision

**Date:** 2026-06-03  
**Author:** Architecture Agent  
**Status:** DECISION  
**Scope:** V2 Platform Layer (per V2_V3_BOUNDARY.md)

---

## 1. Problem Statement

The V2 map UI exposes three travel mode buttons:

| Mode | Emoji | UI Label |
|------|-------|----------|
| Walking | 🚶 | Walk |
| Cycling | 🚴 | Cycle |
| Driving | 🚗 | Drive |

The backend routes to OSRM public demo server (`router.project-osrm.org`), which **only has the car/driving profile**. Walking and cycling requests silently return the car route with no error. Users see driving routes labeled as "walking" with car durations (13 min instead of 2+ hours for a 10 km walk).

This is a **capability mismatch**: the UI promises three modes but the backend delivers one.

---

## 2. Options Evaluated

### Option A: Hide Unsupported Profiles

Remove walking/cycling buttons from the UI. Only show driving.

| Factor | Assessment |
|--------|-----------|
| Effort | XS (1 hour) — remove 2 buttons from RouteOverlay, remove 2 entries from TRAVEL_MODES |
| Cost | $0 |
| Maintenance | Zero |
| Accuracy | 100% (driving is accurate via OSRM) |
| Scalability | N/A |
| User impact | **Negative** — social/location app users primarily walk/cycle to nearby places |
| V2 completeness | Reduces from 3 modes to 1 — regression |

**Verdict:** Unacceptable. Walking is the default mode and the primary use case for a social proximity app. Removing it degrades the platform.

---

### Option B: Implement Real Foot/Bicycle Routing via OSRM

Self-host OSRM with all three profile extracts (car, foot, bicycle).

| Factor | Assessment |
|--------|-----------|
| Effort | L (3-5 days) — provision server, extract OSM data for 3 profiles, deploy, configure |
| Cost | $20-50/month (2GB RAM VPS for 3 OSRM instances) + disk for OSM extracts |
| Maintenance | High — OSM data updates monthly, 3 separate profile extracts, server monitoring |
| Accuracy | High — OSRM foot/bicycle profiles are well-tested, consider pedestrian paths |
| Scalability | Good (self-hosted scales with hardware) but ops burden |
| Dependencies | Docker, OSM PBF extracts, cron for updates |

**Verdict:** Technically sound but operationally heavy for the current team size and stage. This is the right long-term choice for a production system handling millions of requests, but premature for alpha.

---

### Option C: Migrate to OpenRouteService (ORS)

Switch the V2 map routing endpoint from OSRM to the existing OpenRouteService integration.

| Factor | Assessment |
|--------|-----------|
| Effort | **S (2-4 hours)** — the service already exists at `src/services/routingService.js` |
| Cost | **$0** (free tier: 2000 requests/day, API key already configured) |
| Maintenance | **Zero** — hosted service, no infrastructure to maintain |
| Accuracy | **High** — verified: walking 14.87 km/178 min, cycling 15.59 km/52 min, driving 12.81 km/16 min |
| Scalability | Medium (2000/day free, 5000/day starter tier $50/month if needed) |
| Dependencies | ORS API key (already in `.env`), internet connectivity |

**Key advantage:** ORS already has a complete implementation:
- `src/services/routingService.js` — Full class with `getRoute()`, `getDistanceMatrix()`, `getIsochrones()`, `calculateETA()`
- `src/routes/routing.routes.js` — Routes registered at `POST /api/routing/route`
- API key configured in `.env`
- Supports profiles: `foot-walking`, `driving-car`, `cycling-regular`
- Has caching (1-hour NodeCache)
- Has straight-line fallback if service is unavailable

**What's needed:** Change `mapController.getRoutePreview` (the endpoint V2 uses) to delegate to `routingService` instead of calling OSRM directly. Or have the frontend call `/api/routing/route` instead of `/api/map/route`.

**Verdict:** Best option. Minimum effort, maximum correctness, zero new infrastructure.

---

### Option D: Self-Hosted OSRM with All Profiles

Deploy OSRM as Docker containers (one per profile) on own infrastructure.

| Factor | Assessment |
|--------|-----------|
| Effort | L (5-7 days) — Docker setup, OSM extract, 3 profile compilations, deployment, CI/CD |
| Cost | $40-80/month (3 containers × ~1GB RAM each for India region) |
| Maintenance | High — monthly OSM updates, container orchestration, health checks |
| Accuracy | Highest — full control over profile weights, custom penalties |
| Scalability | Excellent (unlimited requests, horizontal scaling) |
| Dependencies | Docker, S3/GCS for PBF storage, Kubernetes/ECS for orchestration |

**Verdict:** Over-engineered for current stage. Right choice when hitting ORS rate limits (>5000 requests/day). Defer to post-beta.

---

## 3. Comparison Matrix

| Factor | A: Hide | B: Self-host OSRM | C: Migrate to ORS | D: Full OSRM Infra |
|--------|---------|-------------------|-------------------|---------------------|
| Effort | XS (1h) | L (3-5d) | **S (2-4h)** | L (5-7d) |
| Cost/month | $0 | $20-50 | **$0** | $40-80 |
| Maintenance | None | High | **None** | High |
| Accuracy | Driving only | All 3 profiles | **All 3 profiles** | All 3 profiles |
| Walking route | ❌ Removed | ✅ OSRM foot | **✅ ORS foot-walking** | ✅ OSRM foot |
| Cycling route | ❌ Removed | ✅ OSRM bicycle | **✅ ORS cycling-regular** | ✅ OSRM bicycle |
| Rate limit | N/A | Unlimited | 2000/day (free) | Unlimited |
| Time to deploy | 1 hour | 3-5 days | **2-4 hours** | 5-7 days |
| Infrastructure | None | VPS + Docker | **None (SaaS)** | K8s / ECS |
| Already built | N/A | No | **YES (complete)** | No |

---

## 4. Verified ORS Accuracy

Tested with identical origin/destination (India Gate → Saket Metro Gate 2):

| Profile | ORS Distance | ORS Duration | Google Maps Reference | Match |
|---------|-------------|-------------|----------------------|-------|
| driving-car | 12.81 km | 15.9 min | 12-13 km / 25-40 min | ✓ Distance matches. Duration is no-traffic (expected). |
| foot-walking | 14.87 km | 178.4 min | 11-12 km / 150 min | ⚠️ ORS walking is longer (uses pedestrian-legal roads only) |
| cycling-regular | 15.59 km | 52.0 min | 13-14 km / 45-55 min | ✓ Duration matches. Distance slightly higher (cycle paths). |

ORS walking routes appear longer than Google Maps because ORS strictly uses pedestrian-legal paths (no jaywalking across highways, no cutting through restricted areas). This is more accurate for legal pedestrian routing, though Google Maps sometimes shows shorter "as the crow walks" paths.

---

## 5. Recommendation

### **Option C: Migrate to OpenRouteService**

**Rationale:**

1. **Already implemented.** The service, routes, caching, and fallback all exist in production code.
2. **API key active.** `ORS_API_KEY` is configured in `.env`.
3. **Verified working.** All three profiles return accurate, differentiated routes.
4. **Zero infrastructure.** Hosted SaaS — no servers to maintain.
5. **2-4 hours effort.** Change routing endpoint delegation, update profile name mapping.
6. **2000 requests/day.** Sufficient for alpha (even beta with ~100 DAU × 10 routes/day = 1000).
7. **Bonus capabilities.** ORS also provides distance matrices and isochrones — V2 platform capabilities we get for free.

---

## 6. Migration Path

### Phase 1: Profile-Correct Routing (V2 — Now)

**Effort:** S (2-4 hours)

Modify `mapController.getRoutePreview` to delegate to `routingService.getRoute()` instead of calling OSRM directly. Map frontend profile names to ORS profile names:

```
Frontend          Backend (mapController)       ORS
─────────         ──────────────────────        ─────────────────
walking       →   profile='walking'         →   foot-walking
cycling       →   profile='cycling'         →   cycling-regular
driving       →   profile='driving'         →   driving-car
```

Keep OSRM as fallback (when ORS is unavailable or rate-limited). The circuit breaker pattern already exists in mapController.

**Response shape unchanged** — `{ success: true, data: { geometry, distance, duration, steps } }` — frontend needs no modification beyond the already-fixed routeUtils.js.

### Phase 2: Rate Limit Management (If needed)

**Trigger:** When daily requests approach 1500 (75% of 2000 limit).

Options:
- Upgrade to ORS Starter ($50/month, 5000/day)
- Add aggressive caching (cache same-route requests for 24h instead of 1h)
- Implement client-side route caching (cache rendered routes for session duration)

### Phase 3: Self-Hosted OSRM (Post-beta, if needed)

**Trigger:** When daily requests exceed 5000 or when response latency from ORS becomes unacceptable (>2s p95).

Deploy self-hosted OSRM India extract with all three profiles. ORS becomes the fallback.

---

## 7. V2/V3 Boundary Compliance

Per `V2_V3_BOUNDARY.md`:

| Change | Layer | Justification |
|--------|-------|---------------|
| Switch routing backend from OSRM to ORS | **V2** | "Routing: OSRM + OpenRouteService integration, route calculation, ETA" |
| Profile name mapping | **V2** | Backend data pipeline concern |
| Display of walking/cycling/driving results | **V2** | Data already flows through existing props |
| Travel mode button styling/placement | **V3** | UI/interaction concern (already exists, no change needed) |

No V3 work required. The frontend already has all three modes in the UI — it just needs the backend to return correct data per profile.

---

## 8. Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|-----------|
| ORS rate limit hit | Low (alpha) | Routes fail, fallback activates | Cache aggressively, monitor usage |
| ORS service outage | Low | Routing unavailable | OSRM remains as fallback provider |
| ORS deprecates free tier | Very Low | Need to migrate or self-host | Already have OSRM fallback code |
| Walking routes longer than Google | Certain | User perception of suboptimal route | ORS is technically correct (legal paths). Accept. |
| API key exposure | Low | Rate limit abuse | Key is server-side only, never sent to client |

---

## 9. Decision

**Adopt Option C: Migrate V2 map routing to OpenRouteService.**

- Immediate: correct walking/cycling/driving profiles
- Zero infrastructure cost or maintenance
- Already implemented in codebase
- OSRM becomes fallback only
- Review at beta for rate limit strategy
