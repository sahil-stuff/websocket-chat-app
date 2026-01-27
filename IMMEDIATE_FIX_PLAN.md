# Immediate Fix for Incoming Calls

## Root Cause
The receiver's CallContext is not receiving the `call:incoming` event from the backend.

## Debugging Steps Completed
1. ✅ Fixed CallLog model enum (added 'ringing')
2. ✅ Removed socket disconnect on Chat unmount
3. ✅ Added global socket initialization in App
4. ✅ Made socketService available globally

## Remaining Issue
Backend is creating the call successfully, but the event isn't reaching the receiver's CallContext.

## Hypothesis
The CallContext useEffect might not be running, or the socket event listener isn't being registered properly.

## Solution
1. Add explicit logging to verify CallContext is mounting
2. Verify socket is connected when CallContext mounts
3. Test event emission directly from backend console
4. If still failing, simplify the event flow

## Test Plan
1. Receiver loads page → Check console for CallContext logs
2. Caller initiates call → Check backend logs for event emission
3. Check receiver console for event reception
4. If no event, test with socket.io admin UI or manual emit

## Next Action
Run the debugging commands in receiver's console to verify socket state.
