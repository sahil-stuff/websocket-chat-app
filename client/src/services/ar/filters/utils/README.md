# One-Euro Filter Anti-Jitter Engine

## Overview

The One-Euro Filter is an adaptive low-pass filter that eliminates micro-jitter in face tracking while preserving responsiveness to fast head movements. It's the industry-standard solution for smoothing noisy tracking data.

## How It Works

The One-Euro Filter adapts its smoothing strength based on movement velocity:

- **When you're still**: Strong smoothing removes all jitter
- **When you move fast**: Weak smoothing preserves responsiveness
- **Automatic adaptation**: No manual switching needed

This is superior to simple lerp/exponential smoothing because it doesn't force you to choose between smoothness and responsiveness—you get both.

## Algorithm

The filter uses two key parameters:

1. **minCutoff**: Minimum cutoff frequency (controls smoothing when still)
   - Lower = more smoothing
   - Higher = less smoothing
   - Default: 1.0

2. **beta**: Speed coefficient (controls responsiveness to fast movement)
   - Lower = slower response
   - Higher = faster response
   - Default: 0.007

3. **dCutoff**: Cutoff frequency for derivative calculation
   - Usually doesn't need tuning
   - Default: 1.0

## Usage

### Basic Usage (HeadPoseEstimator)

The One-Euro Filter is enabled by default in HeadPoseEstimator:

```javascript
import HeadPoseEstimator from './HeadPoseEstimator.js';

// Default configuration (recommended for face tracking)
const estimator = new HeadPoseEstimator();

// Custom configuration
const estimator = new HeadPoseEstimator({
  useOneEuroFilter: true,
  minCutoff: 1.0,
  beta: 0.007,
  dCutoff: 1.0
});

// Disable One-Euro Filter (use simple lerp instead)
const estimator = new HeadPoseEstimator({
  useOneEuroFilter: false
});
```

### Runtime Configuration

```javascript
// Update filter parameters on the fly
estimator.updateFilterParams({
  minCutoff: 0.5,  // More smoothing
  beta: 0.01       // More responsive
});

// Toggle One-Euro Filter
estimator.setOneEuroFilterEnabled(true);
estimator.setOneEuroFilterEnabled(false);

// Reset filter state (e.g., when face is lost)
estimator.reset();
```

### Standalone Usage

```javascript
import OneEuroFilter from './OneEuroFilter.js';

// Create filter
const filter = new OneEuroFilter(1.0, 0.007, 1.0);

// Filter values
let timestamp = performance.now();
const smoothedValue = filter.filter(noisyValue, timestamp);

// Update parameters
filter.updateParams({ minCutoff: 0.5, beta: 0.01 });

// Reset state
filter.reset();
```

## Tuning Guide

### Default Settings (Face Tracking)
```javascript
minCutoff: 1.0
beta: 0.007
dCutoff: 1.0
```
Good balance between smoothness and responsiveness. Works well for most face tracking scenarios.

### Maximum Smoothness (Remove All Jitter)
```javascript
minCutoff: 0.5
beta: 0.001
dCutoff: 1.0
```
Use when jitter is very noticeable and user movements are slow.

### Maximum Responsiveness (Fast Movements)
```javascript
minCutoff: 2.0
beta: 0.02
dCutoff: 1.0
```
Use when user makes fast head movements and lag is noticeable.

### Hand Tracking
```javascript
minCutoff: 1.5
beta: 0.01
dCutoff: 1.0
```
Hands move faster than head, need more responsiveness.

### Body Tracking
```javascript
minCutoff: 0.8
beta: 0.005
dCutoff: 1.0
```
Body moves slower, can afford more smoothing.

## Parameter Effects

### minCutoff (Smoothing When Still)

| Value | Effect | Use Case |
|-------|--------|----------|
| 0.5 | Very smooth | Maximum jitter removal |
| 1.0 | Balanced | Default, works for most cases |
| 2.0 | Less smooth | When lag is noticeable |

### beta (Responsiveness to Movement)

| Value | Effect | Use Case |
|-------|--------|----------|
| 0.001 | Slow response | Slow, deliberate movements |
| 0.007 | Balanced | Default, works for most cases |
| 0.02 | Fast response | Fast, sudden movements |

## Comparison: One-Euro vs Simple Lerp

### Simple Lerp (Old Method)
```javascript
smoothed = previous + (current - previous) * (1 - smoothing);
```

**Problems**:
- Fixed smoothing factor
- Either smooth (laggy) OR responsive (jittery)
- Can't have both

### One-Euro Filter (New Method)
```javascript
// Adapts smoothing based on velocity
cutoff = minCutoff + beta * abs(velocity);
smoothed = exponentialSmoothing(current, previous, cutoff);
```

**Benefits**:
- Adaptive smoothing
- Smooth when still, responsive when moving
- Best of both worlds

## Performance

- **Overhead**: Negligible (~0.1ms per filter per frame)
- **Memory**: ~100 bytes per filter
- **Filters per frame**: 7 (x, y, z, pitch, yaw, roll, scale)
- **Total overhead**: ~0.7ms per frame (well within 16ms budget)

## Testing

See `OneEuroFilter.test.js` for examples and test cases.

```bash
# Run examples
node OneEuroFilter.test.js
```

## References

- **Paper**: "1€ Filter: A Simple Speed-based Low-pass Filter for Noisy Input in Interactive Systems"
- **Authors**: Géry Casiez, Nicolas Roussel, Daniel Vogel
- **Link**: https://cristal.univ-lille.fr/~casiez/1euro/
- **Year**: 2012

## Integration Status

- ✅ OneEuroFilter class implemented
- ✅ Integrated with HeadPoseEstimator
- ✅ Applied to position (x, y, z)
- ✅ Applied to rotation (pitch, yaw, roll)
- ✅ Applied to scale
- ✅ Configurable parameters
- ✅ Runtime enable/disable
- ✅ Documentation complete

## Future Enhancements

- [ ] Apply to FaceTracker raw landmarks (optional)
- [ ] Add presets for different scenarios (face, hand, body)
- [ ] Add UI controls for real-time tuning
- [ ] Add performance monitoring
- [ ] Add A/B comparison mode (One-Euro vs Lerp)

## Troubleshooting

### Filter is too smooth (laggy)
- Increase `minCutoff` (e.g., 1.5 or 2.0)
- Increase `beta` (e.g., 0.01 or 0.02)

### Filter is too jittery
- Decrease `minCutoff` (e.g., 0.5 or 0.8)
- Decrease `beta` (e.g., 0.005 or 0.001)

### Filter is not working
- Check that `useOneEuroFilter` is true
- Check that timestamps are increasing
- Check that values are not NaN or Infinity
- Call `reset()` if face was lost

### Filter causes weird behavior
- Reset filter state: `estimator.reset()`
- Check for timestamp issues (must be monotonically increasing)
- Verify input values are in reasonable range

## License

The One-Euro Filter algorithm is published in academic literature and is freely available for use.
