# Event Detail Loading Fix - Bugfix Design

## Overview

This bugfix addresses a critical issue where event detail pages fail to load after event creation. The bug occurs because the backend `getEvent` service method does not include the user's RSVP status (`userRSVP`) in the API response, despite the frontend EventDetail component expecting this field. Since organizers are automatically RSVP'd as "attending" during event creation, this field should be included in the response to properly display the organizer's RSVP status and prevent page load failures.

The fix is minimal and targeted: modify the `getEvent` method in `eventService.js` to query the user's RSVP status and include it in the response when a userId is provided. This ensures the frontend receives the expected data structure without breaking existing functionality for unauthenticated requests.

## Glossary

- **Bug_Condition (C)**: The condition that triggers the bug - when `getEvent` is called with a valid eventId and userId, but the response does not include the `userRSVP` field
- **Property (P)**: The desired behavior - `getEvent` should return the user's RSVP status in the `userRSVP` field when userId is provided
- **Preservation**: Existing behavior that must remain unchanged - unauthenticated requests should continue to work without `userRSVP`, and all other event data should be returned correctly
- **getEvent**: The service method in `src/services/eventService.js` that retrieves event details by ID
- **EventRSVP**: The Mongoose model in `src/models/EventRSVP.js` that stores user RSVP records for events
- **userRSVP**: The field in the API response containing the user's RSVP status ('attending', 'interested', 'not_going', or null)
- **EventDetail**: The React component in `client/src/pages/events/EventDetail.jsx` that displays event details

## Bug Details

### Bug Condition

The bug manifests when a user (typically the organizer) navigates to an event detail page after creating an event. The `getEvent` service method is called with both eventId and userId, but it does not query or include the user's RSVP status in the response. This causes the frontend to receive incomplete data, leading to the "Failed to load event details" error.

**Formal Specification:**
```
FUNCTION isBugCondition(input)
  INPUT: input of type { eventId: ObjectId, userId: ObjectId }
  OUTPUT: boolean
  
  RETURN input.userId IS NOT NULL
         AND Event.findById(input.eventId) EXISTS
         AND EventRSVP.findOne({ event: input.eventId, user: input.userId }) EXISTS
         AND response.data.userRSVP IS NULL OR UNDEFINED
END FUNCTION
```

### Examples

- **Organizer views own event after creation**: User creates event, is auto-RSVP'd as "attending", navigates to `/events/${eventId}`, page shows "Failed to load event details" because `userRSVP` is missing from response
- **User views event they RSVP'd to**: User RSVPs to an event as "interested", navigates to event detail page, page fails to load because `userRSVP` is not included in response
- **User views event without RSVP**: User navigates to event they haven't RSVP'd to, page should load with `userRSVP` as null (expected behavior - should work after fix)
- **Unauthenticated user views event**: Anonymous user views event detail page, page should load without `userRSVP` field (expected behavior - must preserve)

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- Unauthenticated requests (userId is null/undefined) must continue to return event data without the `userRSVP` field
- All existing event data fields (title, description, organizer, location, dates, attendeeCount, etc.) must continue to be returned correctly
- Event creation process must continue to auto-RSVP the organizer as "attending"
- EventDetail component must continue to display all event information correctly
- RSVP update functionality must continue to work as before

**Scope:**
All inputs that do NOT involve authenticated event detail requests should be completely unaffected by this fix. This includes:
- Unauthenticated event viewing (public access)
- Event creation and auto-RSVP logic
- RSVP update operations
- Event list/browse functionality
- All other event-related endpoints

## Hypothesized Root Cause

Based on the bug description and code analysis, the root cause is clear:

1. **Missing RSVP Query**: The `getEvent` method in `src/services/eventService.js` does not query the EventRSVP collection to retrieve the user's RSVP status
   - The method receives userId as a parameter
   - It uses userId for analytics tracking
   - But it never queries `EventRSVP.findOne({ event: eventId, user: userId })`

2. **Incomplete Response Data**: The method returns the event object directly from the database without augmenting it with the user's RSVP status
   - Frontend expects `response.data.userRSVP` to exist
   - Backend never adds this field to the response

3. **Frontend Dependency**: The EventDetail component expects `userRSVP` in the response and sets `rsvpStatus` based on it
   - Line: `setRsvpStatus(response.data.userRSVP || null);`
   - When field is missing, component may fail to render properly

## Correctness Properties

Property 1: Bug Condition - Include User RSVP Status

_For any_ authenticated request to `getEvent` where a userId is provided and an RSVP record exists for that user and event, the fixed function SHALL include the user's RSVP status in the `userRSVP` field of the response, containing the status value ('attending', 'interested', or 'not_going').

**Validates: Requirements 2.1, 2.2, 2.3, 2.4**

Property 2: Preservation - Unauthenticated Access

_For any_ request to `getEvent` where userId is NOT provided (null or undefined), the fixed function SHALL produce exactly the same response as the original function, returning event data without the `userRSVP` field and preserving public access functionality.

**Validates: Requirements 3.1, 3.2, 3.4, 3.5**

## Fix Implementation

### Changes Required

Assuming our root cause analysis is correct (which it is based on code review):

**File**: `src/services/eventService.js`

**Function**: `getEvent`

**Specific Changes**:
1. **Add RSVP Query**: After retrieving the event, query the EventRSVP collection if userId is provided
   - Use `EventRSVP.findOne({ event: eventId, user: userId })`
   - Only execute this query when userId is not null/undefined

2. **Augment Response Data**: Add the `userRSVP` field to the event object before returning
   - If RSVP record exists, set `userRSVP` to the status value
   - If no RSVP record exists, set `userRSVP` to null
   - Only add this field when userId was provided

3. **Maintain Lean Object**: Since event is retrieved with `.lean()`, we can safely add properties to it
   - `event.userRSVP = rsvp ? rsvp.status : null;`

4. **Preserve Existing Logic**: Keep all existing functionality intact
   - Analytics tracking should remain unchanged
   - Error handling should remain unchanged
   - Population of organizer should remain unchanged

**Implementation Pseudocode**:
```javascript
async getEvent(eventId, userId = null) {
  try {
    const event = await Event.findById(eventId)
      .populate('organizer', 'name handle avatar')
      .lean();

    if (!event) {
      throw new NotFoundError('Event not found');
    }

    // NEW: Query user's RSVP status if authenticated
    if (userId) {
      const rsvp = await EventRSVP.findOne({ 
        event: eventId, 
        user: userId 
      }).lean();
      
      event.userRSVP = rsvp ? rsvp.status : null;
      
      // Track analytics
      await LocationAnalytics.incrementMetric(userId, 'eventsViewed');
    }

    return event;
  } catch (error) {
    logger.error('Error getting event', { error: error.message, eventId });
    throw error;
  }
}
```

## Testing Strategy

### Validation Approach

The testing strategy follows a two-phase approach: first, surface counterexamples that demonstrate the bug on unfixed code, then verify the fix works correctly and preserves existing behavior.

### Exploratory Bug Condition Checking

**Goal**: Surface counterexamples that demonstrate the bug BEFORE implementing the fix. Confirm the root cause analysis by observing the missing `userRSVP` field in API responses.

**Test Plan**: Make API requests to `/events/:eventId` with authentication and observe the response structure. Run these tests on the UNFIXED code to confirm `userRSVP` is missing.

**Test Cases**:
1. **Organizer Views Own Event**: Create event as User A, immediately request `/events/${eventId}` with User A's auth token (will fail - no userRSVP in response)
2. **User Views RSVP'd Event**: User B RSVPs to an event, request `/events/${eventId}` with User B's auth token (will fail - no userRSVP in response)
3. **User Views Non-RSVP'd Event**: User C requests `/events/${eventId}` without having RSVP'd (will fail - no userRSVP field at all, should be null)
4. **Unauthenticated Request**: Request `/events/${eventId}` without auth token (should work - this is the preservation case)

**Expected Counterexamples**:
- Response object does not contain `userRSVP` field when userId is provided
- Frontend EventDetail component fails to render or shows error
- Console logs show "Failed to load event details" error

### Fix Checking

**Goal**: Verify that for all inputs where the bug condition holds (authenticated requests), the fixed function includes the `userRSVP` field with the correct status.

**Pseudocode:**
```
FOR ALL input WHERE isBugCondition(input) DO
  result := getEvent_fixed(input.eventId, input.userId)
  ASSERT result.userRSVP IS NOT UNDEFINED
  ASSERT result.userRSVP IN ['attending', 'interested', 'not_going', null]
  IF EventRSVP.exists({ event: input.eventId, user: input.userId }) THEN
    ASSERT result.userRSVP = EventRSVP.findOne({ event: input.eventId, user: input.userId }).status
  ELSE
    ASSERT result.userRSVP = null
  END IF
END FOR
```

### Preservation Checking

**Goal**: Verify that for all inputs where the bug condition does NOT hold (unauthenticated requests), the fixed function produces the same result as the original function.

**Pseudocode:**
```
FOR ALL input WHERE NOT isBugCondition(input) DO
  ASSERT getEvent_original(input.eventId, null) = getEvent_fixed(input.eventId, null)
END FOR
```

**Testing Approach**: Property-based testing is recommended for preservation checking because:
- It generates many test cases automatically across the input domain
- It catches edge cases that manual unit tests might miss
- It provides strong guarantees that behavior is unchanged for all non-buggy inputs

**Test Plan**: Observe behavior on UNFIXED code first for unauthenticated requests, then write property-based tests capturing that behavior.

**Test Cases**:
1. **Unauthenticated Access Preservation**: Observe that unauthenticated requests work correctly on unfixed code, then verify they continue to work identically after fix (no `userRSVP` field added)
2. **Event Data Completeness**: Verify all existing event fields (title, description, organizer, dates, location, attendeeCount) are returned correctly before and after fix
3. **Analytics Tracking**: Verify analytics tracking continues to work for authenticated requests
4. **Error Handling**: Verify NotFoundError is still thrown for invalid eventIds

### Unit Tests

- Test `getEvent` with authenticated user who has RSVP'd as "attending" - should return `userRSVP: 'attending'`
- Test `getEvent` with authenticated user who has RSVP'd as "interested" - should return `userRSVP: 'interested'`
- Test `getEvent` with authenticated user who has NOT RSVP'd - should return `userRSVP: null`
- Test `getEvent` with unauthenticated request (userId = null) - should NOT include `userRSVP` field
- Test `getEvent` with invalid eventId - should throw NotFoundError
- Test that all existing event fields are still returned correctly

### Property-Based Tests

- Generate random event and user combinations, verify `userRSVP` matches database state when userId provided
- Generate random unauthenticated requests, verify response structure matches original implementation
- Test that RSVP status changes are reflected correctly in subsequent `getEvent` calls
- Verify no performance degradation with additional RSVP query

### Integration Tests

- Test full event creation flow: create event, verify organizer is auto-RSVP'd, call `getEvent`, verify `userRSVP: 'attending'` in response
- Test event detail page load: create event, navigate to `/events/${eventId}`, verify page loads successfully and displays RSVP status
- Test RSVP update flow: RSVP to event, call `getEvent`, verify updated status, change RSVP, call `getEvent` again, verify new status
- Test multi-user scenario: User A creates event, User B views event (no RSVP), User B RSVPs, User B views event again (should show RSVP)
