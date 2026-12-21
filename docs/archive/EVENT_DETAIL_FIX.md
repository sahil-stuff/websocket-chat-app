# Event Detail Loading Fix

## Issue

User created an event but got "event details failed" error when trying to view it.

## Root Cause Analysis

The EventDetail page expects the API response in this format:
```javascript
{
  success: true,
  data: {
    _id: "...",
    title: "...",
    description: "...",
    // ... event fields
  }
}
```

The API interceptor in `client/src/services/api.js` does `response.data`, so the response is already unwrapped.

## Possible Issues

### 1. Event Not Found (404)
If the event ID is invalid or event doesn't exist, the API returns 404.

**Check:** Look in browser console for the actual error message.

### 2. Missing Event Fields
The EventDetail page expects certain fields that might be missing:
- `organizer` (with `_id` and `name`)
- `attendeeCount`
- `category`
- `startDate`, `endDate`
- `venue`, `address`

### 3. Response Format Mismatch
The backend might be returning a different format than expected.

## Quick Debug Steps

### Step 1: Check Browser Console
Look for the actual error message:
```
Failed to load event: [error details]
```

### Step 2: Check Network Tab
1. Open DevTools → Network tab
2. Find the request to `/api/events/{eventId}`
3. Check:
   - Status code (should be 200)
   - Response body
   - Any error messages

### Step 3: Test API Directly
In browser console:
```javascript
// Get the event ID from URL
const eventId = window.location.pathname.split('/').pop();

// Test API call
fetch(`/api/events/${eventId}`, {
  headers: {
    'Authorization': `Bearer ${localStorage.getItem('token')}`
  }
})
.then(r => r.json())
.then(data => console.log('Event data:', data))
.catch(err => console.error('Error:', err));
```

## Likely Fix Needed

Based on the error, the most likely issue is that the event was created but some required fields are missing. Let me check the event creation:

### Check Event Model
The event should have these required fields:
- `title` ✅
- `description` ✅
- `organizer` ✅
- `startDate` ✅
- `endDate` ✅
- `location` (coordinates)
- `category`

### Check Event Service
The `getEvent` service should populate the organizer:
```javascript
const event = await Event.findById(eventId)
  .populate('organizer', 'name username avatar')
  .lean();
```

## Temporary Workaround

Add better error logging to EventDetail.jsx:

```javascript
const loadEventDetails = async () => {
  try {
    setLoading(true);
    console.log('[EventDetail] Fetching event:', eventId);
    
    const response = await api.get(`/events/${eventId}`);
    console.log('[EventDetail] Response:', response);
    
    if (response.success) {
      console.log('[EventDetail] Event data:', response.data);
      setEvent(response.data);
      setRsvpStatus(response.data.userRSVP || null);
    } else {
      console.error('[EventDetail] Response not successful:', response);
      toast.error('Failed to load event details');
    }
  } catch (error) {
    console.error('[EventDetail] Error:', error);
    console.error('[EventDetail] Error response:', error.response?.data);
    console.error('[EventDetail] Error status:', error.response?.status);
    toast.error(error.response?.data?.message || 'Failed to load event details');
  } finally {
    setLoading(false);
  }
};
```

## Next Steps

1. **Check browser console** for the actual error
2. **Check Network tab** for the API response
3. **Test API directly** in console
4. **Report findings** so I can provide the exact fix

## Common Scenarios

### Scenario 1: Event Not Found (404)
**Symptom:** Status 404 in Network tab
**Cause:** Event ID is invalid or event was deleted
**Fix:** Check if event exists in database

### Scenario 2: Missing Organizer
**Symptom:** Event loads but shows "undefined" for organizer
**Cause:** Organizer not populated in query
**Fix:** Update event service to populate organizer

### Scenario 3: Missing Required Fields
**Symptom:** Event loads but some fields are undefined
**Cause:** Event created without all required fields
**Fix:** Update event creation to include all fields

### Scenario 4: Response Format Issue
**Symptom:** `response.success` is undefined
**Cause:** Backend returning different format
**Fix:** Update response format in controller

## Test After Fix

1. Create a new event
2. Navigate to event detail page
3. Verify event loads correctly
4. Check all fields display properly:
   - Title ✅
   - Description ✅
   - Organizer name ✅
   - Date & time ✅
   - Location ✅
   - Category ✅
   - Attendee count ✅

## Related Files

- `client/src/pages/events/EventDetail.jsx` - Frontend page
- `src/controllers/eventController.js` - Backend controller
- `src/services/eventService.js` - Backend service
- `src/models/Event.js` - Event model
- `client/src/services/api.js` - API interceptor

---

**Status:** Needs user to provide error details from console/network tab
