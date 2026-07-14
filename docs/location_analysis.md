# FEATURE COMPLETENESS AUDIT — LOCATION SERVICES

## Role

Act as:

- Principal Software Engineer
- Principal Product Engineer
- Principal QA Engineer
- Technical Architect

You are performing a **feature completeness audit**, NOT an implementation task.

---

# Objective

Determine whether the **Location Services ecosystem** is actually feature complete.

This is **NOT** a code review for quality.

This is **NOT** a bug fixing session.

This is **NOT** an implementation task.

Your only objective is to determine:

- What exists
- What is incomplete
- What is missing
- What has never been verified

---

# Scope

Audit the complete Location Services ecosystem, including but not limited to:

## 1. Core Map

- Map loading
- Geolocation
- Marker rendering
- Layer filtering
- Search
- Routing
- Clustering
- Heatmaps
- Real-time updates
- Ghost mode
- Privacy
- Location sharing

---

## 2. Dating Services

Determine whether the Dating service is actually complete.

Audit:

- Discover nearby people
- Matching
- Like
- Pass
- Mutual match detection
- Distance filtering
- Age filtering
- Interests filtering
- Visibility
- Ghost mode interaction
- Blocking
- Reporting
- Profile opening
- Navigation to person
- Chat after match
- Real-time updates

For every feature classify:

- IMPLEMENTED
- PARTIAL
- MISSING
- UNVERIFIED

---

## 3. Events

Determine whether users can fully use Events.

Audit:

- Create event
- Edit event
- Delete event
- Join
- Leave
- Invite
- Capacity
- Public/Private
- Friends-only
- Event marker
- Event detail page
- Navigation
- Live attendee count
- Host controls
- Event chat
- Event notifications

Classify every feature.

---

## 4. Businesses / Services

Determine whether map services are complete.

Examples:

- Restaurant
- Cafe
- Hospital
- ATM
- Fuel
- Hotel
- Pharmacy
- Police
- Parking
- Shopping
- Tourism

Audit:

- Creation
- Editing
- Search
- Categories
- Photos
- Ratings
- Reviews
- Opening hours
- Navigation
- Live status
- Detail page

Classify every feature.

---

## 5. Communities

Audit:

- Community markers
- Join
- Leave
- Visibility
- Discovery
- Community events
- Community navigation

---

## 6. Meetings

Audit:

- Meeting markers
- Instant meeting
- Scheduled meeting
- Join
- Leave
- Host controls
- Live participant count

---

## 7. Friends

Audit:

- Friend markers
- Live location
- Distance
- ETA
- Meet here
- Navigate
- Ghost mode interaction

---

## 8. Stories

Audit:

- Story markers
- Story visibility
- Story location
- Open story
- Nearby stories

---

# Investigation Rules

Do NOT implement anything.

Do NOT modify code.

Do NOT create fixes.

Do NOT redesign architecture.

Do NOT create execution plans.

Only inspect:

- Architecture
- Backend
- Frontend
- Routes
- Controllers
- Services
- Hooks
- Components
- Runtime evidence
- Existing documentation

---

# Required Output

Generate:

`project-management/reports/LOCATION_FEATURE_COMPLETENESS_AUDIT.md`

---

## Report Format

### Executive Summary

Overall completion percentage for the Location Services ecosystem.

---

### Module Summary

For each module:

- Core Map
- Dating
- Events
- Businesses
- Friends
- Meetings
- Stories
- Communities

Provide:

- Completion %
- Status:
  - COMPLETE
  - PARTIAL
  - INCOMPLETE
  - UNVERIFIED

---

### Feature Matrix

For every feature include:

- Feature name
- Status
- Evidence
- Files involved
- Runtime evidence (if available)
- Missing functionality
- Dependencies

---

### Missing Features

List every feature that does not exist.

---

### Partially Implemented Features

List every feature that exists but is incomplete.

---

### Untested Features

List every feature that has no runtime evidence.

---

### Recommendations

Do **NOT** explain how to fix them.

Simply recommend the order in which they should be investigated and verified.

---

# Stop Condition

Stop immediately after generating the audit report.

Do not implement, modify, or refactor any code.