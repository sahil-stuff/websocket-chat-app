# Location Service Migration Tasks

**Category:** Backend > Services > Location
**Total Tasks:** 80
**Priority:** MEDIUM
**Assigned Agent:** Agent Team 12
**Estimated Time:** 5 hours

---

## File Creation Tasks (10 tasks)

- [ ] Create `/src/services/locationService.js` file
- [ ] Set up required imports (Location, User models)
- [ ] Define service class or exported functions structure
- [ ] Add error handling utilities
- [ ] Add configuration imports (geocoding API keys)
- [ ] Add JSDoc documentation header
- [ ] Create service test setup file
- [ ] Set up logging utilities
- [ ] Add geocoding service integration (Google Maps/Mapbox)
- [ ] Add distance calculation utilities

## Location Update Services (20 tasks)

### Update User Location (10 tasks)
- [ ] Implement `updateUserLocation` service
- [ ] Validate coordinates (latitude, longitude)
- [ ] Validate accuracy radius
- [ ] Create or update location document
- [ ] Set timestamp
- [ ] Geocode coordinates to address (reverse geocoding)
- [ ] Save location data
- [ ] Notify users sharing location with this user
- [ ] Return updated location
- [ ] Handle update errors

### Start Live Location Sharing (10 tasks)
- [ ] Implement `startLiveLocationSharing` service
- [ ] Validate sharing duration
- [ ] Create live location session
- [ ] Set expiration time
- [ ] Update isLive flag
- [ ] Notify users being shared with
- [ ] Start location update loop
- [ ] Emit socket events for real-time updates
- [ ] Return session data
- [ ] Handle errors

## Location Retrieval Services (20 tasks)

### Get User Location (6 tasks)
- [ ] Implement `getUserLocation` service
- [ ] Fetch most recent location for user
- [ ] Check privacy permissions
- [ ] Verify not expired
- [ ] Return location data
- [ ] Handle not found

### Get Live Locations (8 tasks)
- [ ] Implement `getLiveLocations` service
- [ ] Fetch all users sharing location with requester
- [ ] Filter expired sessions
- [ ] Include user details
- [ ] Calculate distance from requester
- [ ] Sort by distance or update time
- [ ] Return live locations array
- [ ] Emit real-time updates via socket

### Find Nearby Users (6 tasks)
- [ ] Implement `findNearbyUsers` service
- [ ] Use geospatial query (2dsphere index)
- [ ] Set search radius (default 5km)
- [ ] Filter by privacy settings
- [ ] Exclude blocked users
- [ ] Return nearby users with distances

## Location Sharing Services (15 tasks)

### Share Location with User (6 tasks)
- [ ] Implement `shareLocationWithUser` service
- [ ] Validate target user
- [ ] Add to sharedWith array
- [ ] Set sharing options (duration, live/static)
- [ ] Notify target user
- [ ] Return success response

### Stop Sharing Location (4 tasks)
- [ ] Implement `stopSharingLocation` service
- [ ] Update isLive flag to false
- [ ] Clear sharedWith array
- [ ] Notify previously shared users

### Remove User from Sharing (5 tasks)
- [ ] Implement `removeUserFromSharing` service
- [ ] Remove specific user from sharedWith
- [ ] Notify removed user
- [ ] Return success response
- [ ] Handle errors

## Geocoding Services (10 tasks)

### Reverse Geocode (5 tasks)
- [ ] Implement `reverseGeocode` service
- [ ] Call geocoding API with coordinates
- [ ] Parse address components
- [ ] Format address string
- [ ] Return address object

### Forward Geocode (5 tasks)
- [ ] Implement `forwardGeocode` service
- [ ] Search for place by name/address
- [ ] Get coordinates from API
- [ ] Return coordinates and formatted address
- [ ] Handle API errors

## Distance & Calculation Services (10 tasks)

### Calculate Distance (5 tasks)
- [ ] Implement `calculateDistance` service
- [ ] Use Haversine formula or geospatial function
- [ ] Calculate distance between two coordinates
- [ ] Support different units (km, miles)
- [ ] Return distance

### Get Distance Matrix (5 tasks)
- [ ] Implement `getDistanceMatrix` service
- [ ] Calculate distances from one point to multiple points
- [ ] Return array of distances
- [ ] Optimize for performance
- [ ] Handle errors

## Background Jobs & Cleanup (5 tasks)

### Cleanup Expired Locations (5 tasks)
- [ ] Implement `cleanupExpiredLocations` cron job
- [ ] Find locations with expired sharing
- [ ] Update or delete expired records
- [ ] Stop live location sessions
- [ ] Log cleanup results

---

**Last Updated:** January 8, 2026
**Status:** Not Started
**Depends On:** Location Model, User Model, Geocoding API (Google Maps/Mapbox)
