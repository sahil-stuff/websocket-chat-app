# Implementation Plan

- [x] 1. Write bug condition exploration test
  - **Property 1: Bug Condition** - Missing userRSVP Field in getEvent Response
  - **CRITICAL**: This test MUST FAIL on unfixed code - failure confirms the bug exists
  - **DO NOT attempt to fix the test or the code when it fails**
  - **NOTE**: This test encodes the expected behavior - it will validate the fix when it passes after implementation
  - **GOAL**: Surface counterexamples that demonstrate the bug exists
  - **Scoped PBT Approach**: Test authenticated requests where userId is provided and RSVP exists
  - Test that `getEvent(eventId, userId)` returns response with `userRSVP` field containing the user's RSVP status
  - Generate test cases: organizer viewing own event, user viewing RSVP'd event, user viewing non-RSVP'd event
  - Run test on UNFIXED code
  - **EXPECTED OUTCOME**: Test FAILS (this is correct - it proves the bug exists)
  - Document counterexamples found: response missing `userRSVP` field despite RSVP record existing in database
  - Mark task complete when test is written, run, and failure is documented
  - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [x] 2. Write preservation property tests (BEFORE implementing fix)
  - **Property 2: Preservation** - Unauthenticated Access and Existing Event Data
  - **IMPORTANT**: Follow observation-first methodology
  - Observe behavior on UNFIXED code for unauthenticated requests (userId = null)
  - Observe that all event fields (title, description, organizer, dates, location, attendeeCount) are returned correctly
  - Write property-based tests capturing observed behavior patterns:
    - For all unauthenticated requests, response should NOT include `userRSVP` field
    - For all requests, response should include all standard event fields
    - Analytics tracking should work for authenticated requests
    - NotFoundError should be thrown for invalid eventIds
  - Property-based testing generates many test cases for stronger guarantees
  - Run tests on UNFIXED code
  - **EXPECTED OUTCOME**: Tests PASS (this confirms baseline behavior to preserve)
  - Mark task complete when tests are written, run, and passing on unfixed code
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [x] 3. Fix for missing userRSVP field in getEvent response

  - [x] 3.1 Implement the fix in eventService.js
    - Add RSVP query after retrieving event: `EventRSVP.findOne({ event: eventId, user: userId })`
    - Only execute RSVP query when userId is provided (not null/undefined)
    - Augment event object with `userRSVP` field: `event.userRSVP = rsvp ? rsvp.status : null`
    - Maintain lean object structure (event is already retrieved with `.lean()`)
    - Preserve existing analytics tracking logic
    - Preserve existing error handling and organizer population
    - _Bug_Condition: isBugCondition(input) where input.userId IS NOT NULL AND Event.findById(input.eventId) EXISTS AND EventRSVP.findOne({ event: input.eventId, user: input.userId }) EXISTS AND response.data.userRSVP IS NULL OR UNDEFINED_
    - _Expected_Behavior: For authenticated requests, response SHALL include userRSVP field with user's RSVP status ('attending', 'interested', 'not_going', or null)_
    - _Preservation: Unauthenticated requests must continue to work without userRSVP field; all existing event data fields must be returned correctly_
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 3.4, 3.5_

  - [x] 3.2 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - userRSVP Field Included in Response
    - **IMPORTANT**: Re-run the SAME test from task 1 - do NOT write a new test
    - The test from task 1 encodes the expected behavior
    - When this test passes, it confirms the expected behavior is satisfied
    - Run bug condition exploration test from step 1
    - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed)
    - Verify response includes `userRSVP` field for authenticated requests
    - Verify `userRSVP` contains correct status value from database
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [x] 3.3 Verify preservation tests still pass
    - **Property 2: Preservation** - Unauthenticated Access and Existing Event Data
    - **IMPORTANT**: Re-run the SAME tests from task 2 - do NOT write new tests
    - Run preservation property tests from step 2
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions)
    - Confirm unauthenticated requests still work without `userRSVP` field
    - Confirm all existing event data fields are still returned correctly
    - Confirm analytics tracking still works
    - Confirm error handling still works

- [x] 4. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.
