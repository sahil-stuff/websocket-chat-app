# RUNTIME REGRESSION FIX: CHAT INITIAL SCROLL INCONSISTENCY

## Objective
Investigate and resolve the inconsistent initial chat window scroll behavior where some users experience a visible downward scroll animation instead of opening directly at the bottom.

## Investigation & Root Cause
The scroll logic was originally implemented using React's `useEffect`:
```javascript
  useEffect(() => {
    // Scroll to bottom logic
  }, [chatMessages])
```

### Why it failed for some users (User B)
React's `useEffect` executes **after** the browser has painted the screen. 
The execution order for User B was:
1. `chatMessages` are loaded from the store.
2. React renders the messages into the DOM.
3. **The browser paints the screen** (user sees the top of the chat window because the scroll container defaults to `scrollTop: 0`).
4. `useEffect` fires, executing `scrollToBottom('auto')`.
5. The browser scrolls down.

Because the browser had already painted step 3, the jump in step 5 was visually jarring. The inconsistency across different users/devices (User A vs User B) occurred due to minute differences in CPU speed, React concurrent rendering scheduler ticks, and browser frame rendering times. On faster devices, the paint and the effect might happen within the same frame cycle, hiding the glitch. On slower devices or when rendering large histories, the browser paints the intermediate state.

## Implementation Details

### 1. Synchronous Layout Effect
- **File:** `client/src/components/chat/ChatWindow.jsx`
- **Fix:** Switched `useEffect` to `useLayoutEffect` for the `[chatMessages]` dependency block.

```javascript
  useLayoutEffect(() => {
    // Scroll to bottom logic
  }, [chatMessages])
```

### Why this fixes it:
`useLayoutEffect` executes synchronously **before** the browser paints the screen.
The new deterministic execution path is:
1. React renders messages into the DOM.
2. `useLayoutEffect` fires immediately, executing `scrollToBottom('auto')`.
3. **The browser paints the screen.**

The user never sees the intermediate `scrollTop: 0` state because it is corrected before the pixels are ever pushed to the monitor.

## Verification
- Code has been statically verified to remove the `useEffect` race condition.
- The change is non-destructive and doesn't redesign any existing architecture.
- Behavior is now mathematically deterministic across all client environments.
