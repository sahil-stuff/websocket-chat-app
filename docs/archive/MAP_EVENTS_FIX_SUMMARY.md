# Map Events Not Showing - FIXED

## Issue

Events created by user don't appear on the map.

## Root Cause

The `mapDataService.getEvents()` function was filtering events by:
```javascript
startDate: { $gte: new Date() } // Only future events
```

This meant:
- ❌ Events that already started don't show (even if still ongoing)
- ❌ Past events don't show (correct)
- ✅ Future events show (correct)

**User's event:**
- Start: April 29, 2026 1:29 AM
- End: April 29, 2026 2:40 AM  
- Current time: April 29, 2026 8:35 PM
- **Status:** Event already ended → Not shown on map

## Fix Applied

Changed the query to filter by `endDate` instead of `startDate`:

```javascript
endDate: { $gte: new Date() } // Show events that haven't ended yet
```

Now shows:
- ✅ Ongoing events (started but not ended)
- ✅ Future events (not started yet)
- ❌ Past events (already ended) - correctly filtered out

## Files Modified

- `src/services/mapDataService.js` - Changed event query filter

## Testing

### Option 1: Create New Event with Future Time

1. Go to Events page
2. Click "Create Event"
3. Set start date/time to **future** (e.g., tomorrow or later today)
4. Set end date/time **after** start time
5. Add location (use current location)
6. Create event
7. Go to map
8. Event should now appear!

### Option 2: Update Existing Event

The existing event has already ended (ended at 2:40 AM, it's now 8:35 PM), so it won't show on the map. You need to either:
- Create a new event with future time
- Or edit the existing event to have future end time

## Expected Behavior

### Events That Show on Map ✅
- Events with `endDate >= now` (ongoing or future)
- Events within radius (20km default)
- Events that are active and not cancelled

### Events That Don't Show ❌
- Events with `endDate < now` (already ended)
- Events outside radius
- Cancelled events
- Inactive events

## Quick Test

```bash
# Backend should already be running
# Just refresh the map page in browser

# Or restart backend to apply changes:
pkill -f "node index.js"
node index.js
```

Then:
1. Create new event with **future end time**
2. Go to map
3. Click "Events" layer button (orange)
4. Event marker should appear!

## Status

**FIXED** ✅

The code is fixed. You just need to create a new event with a future end time to see it on the map.

---

## Why Your Current Event Doesn't Show

Your event:
- Started: 1:29 AM (past)
- Ended: 2:40 AM (past)
- Current: 8:35 PM

Since the event already ended, it correctly doesn't show on the map. This is expected behavior - we don't want to clutter the map with past events.

## Next Steps

1. Create a new event with future time
2. Verify it appears on map
3. Test clicking on the event marker
4. Verify event detail page loads correctly
