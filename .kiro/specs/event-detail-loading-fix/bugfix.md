# Bugfix Requirements Document

## Introduction

When a user creates an event, they are automatically navigated to the event detail page at `/events/${eventId}`. However, the page fails to load and displays "Failed to load event details" error. This occurs because the backend `getEvent` service method does not include the user's RSVP status (`userRSVP`) in the API response, but the frontend EventDetail component expects this field to be present. Since the organizer is automatically RSVP'd as "attending" during event creation, this field should be included in the response to properly display the organizer's RSVP status.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN a user creates an event and is navigated to `/events/${eventId}` THEN the event detail page shows "Failed to load event details" error

1.2 WHEN the backend `getEvent` method is called with a valid eventId and userId THEN the response does not include the `userRSVP` field

1.3 WHEN the frontend EventDetail component receives event data without `userRSVP` THEN it sets `rsvpStatus` to `null` even though the organizer has an RSVP record in the database

1.4 WHEN an organizer views their own event immediately after creation THEN their RSVP status is not displayed despite being auto-RSVP'd as "attending"

### Expected Behavior (Correct)

2.1 WHEN a user creates an event and is navigated to `/events/${eventId}` THEN the event detail page SHALL load successfully showing event details and the organizer's RSVP status as "attending"

2.2 WHEN the backend `getEvent` method is called with a valid eventId and userId THEN the response SHALL include the `userRSVP` field containing the user's RSVP status (if one exists)

2.3 WHEN the frontend EventDetail component receives event data with `userRSVP` THEN it SHALL correctly set and display the user's RSVP status

2.4 WHEN an organizer views their own event immediately after creation THEN their RSVP status SHALL be displayed as "attending"

### Unchanged Behavior (Regression Prevention)

3.1 WHEN the `getEvent` method is called without a userId (unauthenticated request) THEN the system SHALL CONTINUE TO return event data without the `userRSVP` field

3.2 WHEN a user views an event they have not RSVP'd to THEN the system SHALL CONTINUE TO return `userRSVP` as `null` or omit it from the response

3.3 WHEN the event creation process auto-RSVPs the organizer as "attending" THEN the system SHALL CONTINUE TO create the RSVP record in the database

3.4 WHEN the EventDetail component receives event data THEN it SHALL CONTINUE TO display all other event information (title, description, date, location, attendee count) correctly

3.5 WHEN a user updates their RSVP status on the event detail page THEN the system SHALL CONTINUE TO update the RSVP and reload event details
