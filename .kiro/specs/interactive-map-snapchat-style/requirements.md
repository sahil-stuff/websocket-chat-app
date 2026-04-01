# Interactive 2D Map System - Requirements

**Spec ID**: interactive-map-snapchat-style  
**Created**: 2026-03-11  
**Status**: Draft  
**Priority**: High

## Overview

Create a Snapchat-style interactive 2D map that displays all location-based services on a flat, pannable, zoomable map interface. The map shows dating profiles with profile pictures, stories, events, businesses, and distance information - all integrated into a single unified map experience.

## Reference Design

The map should follow Snapchat's Snap Map design pattern:
- Flat 2D map with real geography (OpenStreetMap)
- Profile pictures displayed as circular markers on the map
- Stories shown as rings around profile pictures
- Events and businesses as distinct markers
- Smooth pan and zoom interactions
- Layer toggles for different content types
- Distance information on hover/click

## User Stories

### Core Map Functionality

**US-1: View Interactive Map**
- As a user
- I want to see a flat 2D map of my area
- So that I can visualize nearby people, places, and events

**Acceptance Criteria:**
- Map displays real geography using OpenStreetMap tiles
- Map is pannable (drag to move)
- Map is zoomable (pinch/scroll to zoom)
- Map shows my current location with a distinct marker
- Map loads quickly and smoothly

**US-2: See Dating Profiles on Map**
- As a user
- I want to see dating profiles displayed on the map with their profile pictures
- So that I can discover people nearby visually

**Acceptance Criteria:**
- Dating profiles appear as circular markers with profile pictures
- Markers show at the user's approximate location (respecting privacy)
- Distance from my location is displayed
- Compatibility score is shown (if applicable)
- Clicking a marker opens profile preview
- Markers cluster when zoomed out

**US-3: View Stories on Map**
- As a user
- I want to see which users have active stories
- So that I can view location-based content

**Acceptance Criteria:**
- Users with stories have a colored ring around their profile picture
- Story ring color indicates story type (personal, business, event)
- Clicking story marker opens story viewer
- Story markers show story count if multiple
- Stories expire after 24 hours

**US-4: Discover Events on Map**
- As a user
- I want to see events happening nearby
- So that I can find activities to attend

**Acceptance Criteria:**
- Events appear as distinct markers (different from profiles)
- Event markers show event icon/category
- Event date and time visible on hover
- Attendee count displayed
- Clicking event marker opens event details
- Past events are not shown

**US-5: Find Businesses on Map**
- As a user
- I want to see local businesses and services
- So that I can discover places nearby

**Acceptance Criteria:**
- Businesses appear as markers with business icons
- Business category is visually distinct
- Rating and review count shown
- Operating hours indicated
- Clicking business marker opens business profile
- Businesses can be filtered by category

### Map Interactions

**US-6: Filter Map Layers**
- As a user
- I want to toggle different types of content on/off
- So that I can focus on what interests me

**Acceptance Criteria:**
- Layer controls accessible from map UI
- Available layers: Dating, Stories, Events, Businesses, Friends
- Layers can be toggled independently
- Map updates immediately when layers change
- Layer preferences are saved

**US-7: Search on Map**
- As a user
- I want to search for specific locations, people, or places
- So that I can quickly find what I'm looking for

**Acceptance Criteria:**
- Search bar accessible from map
- Can search by: location name, username, business name, event name
- Search results appear as markers on map
- Map centers on search result when selected
- Recent searches are saved

**US-8: View Distance Information**
- As a user
- I want to see how far away things are from me
- So that I can make informed decisions

**Acceptance Criteria:**
- Distance shown on marker hover
- Distance updates as I move
- Distance displayed in appropriate units (m/km or ft/mi)
- Distance respects privacy settings (approximate if enabled)

**US-9: Navigate to Location**
- As a user
- I want to get directions to a location
- So that I can physically go there

**Acceptance Criteria:**
- "Get Directions" button on marker details
- Opens native maps app with destination
- Shows estimated travel time
- Supports multiple transport modes (walking, driving, transit)

### Profile Interactions

**US-10: View Profile from Map**
- As a user
- I want to click on a profile marker to see more details
- So that I can learn about the person

**Acceptance Criteria:**
- Clicking marker opens profile preview modal
- Preview shows: photo, name, age, bio, distance
- Compatibility score displayed (if dating context)
- Actions available: Like, Pass, Message (if matched), View Full Profile
- Modal can be closed to return to map

**US-11: Interact with Profiles**
- As a user
- I want to like/pass on profiles directly from the map
- So that I can quickly browse without leaving the map

**Acceptance Criteria:**
- Like button available in profile preview
- Pass button available in profile preview
- Super Like button available (premium feature)
- Actions update discovery feed
- Match notification appears if mutual like
- Marker disappears after pass

### Privacy & Settings

**US-12: Control Location Visibility**
- As a user
- I want to control who can see my location on the map
- So that I maintain my privacy

**Acceptance Criteria:**
- Privacy settings accessible from map
- Options: Everyone, Friends Only, Nobody
- Approximate location option (blur radius)
- Incognito mode (browse without appearing)
- Settings apply immediately

**US-13: Manage Map Appearance**
- As a user
- I want to customize how the map looks
- So that it matches my preferences

**Acceptance Criteria:**
- Map style options: Standard, Satellite, Dark Mode
- Marker size adjustable
- Animation speed adjustable
- Accessibility options (high contrast, larger text)

### Real-Time Updates

**US-14: See Live Updates**
- As a user
- I want to see new content appear on the map in real-time
- So that I have current information

**Acceptance Criteria:**
- New profiles appear automatically when they enter range
- Stories update when posted
- Events update when created/modified
- Markers animate when appearing/disappearing
- Updates don't disrupt current map view

**US-15: Track Friends' Locations**
- As a user
- I want to see where my friends are (if they share)
- So that I can meet up with them

**Acceptance Criteria:**
- Friends who share location appear on map
- Friend markers are visually distinct
- Last seen time displayed
- Can message friend directly from map
- Friends can be filtered to show only specific people

## Technical Requirements

### Map Technology

**TR-1: Map Rendering**
- Use Leaflet.js or Mapbox GL JS for 2D map rendering
- OpenStreetMap tiles for base map
- Support for custom tile layers
- Smooth animations and transitions
- Efficient rendering for 1000+ markers

**TR-2: Marker System**
- Custom marker components for each entity type
- Marker clustering for performance (when zoomed out)
- Marker animations (appear, disappear, pulse)
- Profile picture loading and caching
- Fallback images for missing photos

**TR-3: Geospatial Queries**
- MongoDB 2dsphere indexes for proximity queries
- Efficient bounding box queries for visible area
- Real-time location updates via WebSocket
- Caching of nearby results (60 second TTL)

**TR-4: Performance**
- Map loads in < 2 seconds
- Smooth 60fps pan and zoom
- Marker clustering activates at zoom level < 12
- Lazy loading of marker details
- Progressive loading of tiles

### Data Integration

**TR-5: Backend API**
- Single unified endpoint: `GET /api/map/data`
- Query parameters: lat, lng, radius, layers, filters
- Returns all requested layer data in one response
- Supports pagination for large result sets
- Rate limiting: 60 requests/minute

**TR-6: Real-Time Updates**
- WebSocket connection for live updates
- Events: `map:marker_added`, `map:marker_removed`, `map:marker_updated`
- Efficient broadcasting to users in same geographic area
- Automatic reconnection on disconnect

**TR-7: Data Models**
- Reuse existing backend models (DatingProfile, Event, Business, User)
- Extend Location model with map-specific fields
- No new database models required
- Transform data for map display in service layer

### Privacy & Security

**TR-8: Location Privacy**
- Approximate location calculation (configurable blur radius)
- Never expose exact coordinates without permission
- Respect user privacy settings
- Incognito mode support

**TR-9: Access Control**
- Authentication required for all map endpoints
- Users can only see profiles they're allowed to see
- Blocked users never appear on map
- Privacy settings enforced server-side

## UI/UX Requirements

### Map Interface

**UI-1: Map Container**
- Full-screen map view
- Header with search bar and filters
- Layer toggle controls (bottom-left)
- Zoom controls (bottom-right)
- Current location button (bottom-right)
- Glassmorphism design for overlays

**UI-2: Marker Design**
- **Dating Profiles**: Circular with profile picture, colored border for online status
- **Stories**: Ring around profile picture, color indicates story type
- **Events**: Icon marker with event category icon
- **Businesses**: Icon marker with business category icon
- **Friends**: Distinct color/border, always visible

**UI-3: Marker Clustering**
- Clusters show count of markers
- Cluster size indicates number of items
- Clicking cluster zooms to expand
- Smooth cluster animations

**UI-4: Info Windows**
- Appear on marker click
- Show key information
- Quick actions available
- Close button
- Swipe to next/previous marker

**UI-5: Layer Controls**
- Toggle buttons for each layer
- Active layers highlighted
- Layer icons for visual identification
- Smooth layer transitions

### Responsive Design

**UI-6: Mobile Optimization**
- Touch-friendly controls
- Pinch to zoom
- Swipe to pan
- Bottom sheet for marker details
- Optimized for small screens

**UI-7: Desktop Experience**
- Mouse wheel zoom
- Click and drag to pan
- Hover for quick info
- Sidebar for detailed information
- Keyboard shortcuts

## Integration Requirements

### Existing Features

**INT-1: Discovery Feed Integration**
- Map button in discovery feed header
- Profiles on map match discovery preferences
- Actions on map update discovery feed
- Matches trigger notifications

**INT-2: Chat Integration**
- Message button on matched profiles
- Opens chat with selected user
- Unread message indicator on markers

**INT-3: Stories Integration**
- Story ring around profile pictures
- Opens story viewer on click
- Story creation from map location

**INT-4: Events Integration**
- Event markers link to event details
- RSVP from map
- Event reminders

**INT-5: Business Integration**
- Business markers link to business profiles
- Reviews and ratings visible
- Promotions highlighted

## Success Metrics

### Performance Metrics
- Map load time < 2 seconds
- 60fps pan and zoom
- < 100ms marker click response
- < 500ms search results

### Engagement Metrics
- % of users who open map
- Average time spent on map
- Number of profiles viewed from map
- Number of matches from map interactions
- Number of events discovered from map

### Technical Metrics
- API response time < 200ms
- WebSocket message latency < 100ms
- Marker clustering efficiency
- Cache hit rate > 80%

## Out of Scope

The following are explicitly NOT included in this spec:

- 3D globe visualization
- Satellite imagery
- Street view
- Route planning (beyond "Get Directions")
- Offline map support
- Custom map drawing/annotations
- Heat maps (future enhancement)
- Historical location tracking
- AR map overlay

## Dependencies

- Existing backend API (`/api/map/data`)
- Existing models (DatingProfile, Event, Business, User, Location)
- Existing WebSocket infrastructure
- OpenStreetMap tile service
- Leaflet.js or Mapbox GL JS library

## Risks & Mitigations

**Risk 1: Performance with many markers**
- Mitigation: Implement marker clustering, limit visible markers to 500

**Risk 2: Map tile loading delays**
- Mitigation: Tile caching, progressive loading, loading indicators

**Risk 3: Privacy concerns**
- Mitigation: Clear privacy controls, approximate location, user education

**Risk 4: Real-time update overhead**
- Mitigation: Geographic WebSocket rooms, throttled updates, efficient broadcasting

## Next Steps

1. Review and approve requirements
2. Create technical design document
3. Break down into implementation tasks
4. Begin Phase 1: Core map rendering
5. Phase 2: Marker system
6. Phase 3: Interactions and filters
7. Phase 4: Real-time updates
8. Phase 5: Polish and optimization

---

**Document Status**: Draft - Awaiting Review  
**Last Updated**: 2026-03-11  
**Next Review**: After user approval
