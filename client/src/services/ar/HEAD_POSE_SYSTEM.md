# Head Pose Estimation System

## Overview

The Head Pose Estimation system provides accurate 3D transformation data (position, rotation, scale) for AR filters, replacing the naive single-point attachment method.

## Architecture

### HeadPoseEstimator

**Location:** `client/src/services/ar/HeadPoseEstimator.js`

Computes full 3D head pose from MediaPipe face landmarks (478-point model).

#### Key Features:
- **Position**: Calculated from nose tip (landmark 1), converted to Three.js coordinates
- **Rotation**: Euler angles (pitch, yaw, roll) from facial geometry
- **Scale**: Based on inter-pupillary distance (IPD)
- **Smoothing**: Temporal smoothing for stable tracking
- **Transformation Matrix**: Optional 4x4 matrix for advanced use

#### Key Landmarks Used:
- Nose Tip (1): Origin point
- Nose Bridge (6): Pitch calculation
- Left Eye (33): Scale and roll
- Right Eye (263): Scale and roll
- Forehead (10): Pitch reference
- Chin (152): Pitch reference

### Integration Flow

```
Video Frame
    ↓
FaceTracker (MediaPipe)
    ↓
Landmarks (478 points)
    ↓
HeadPoseEstimator
    ↓
Head Pose { position, rotation, scale, matrix }
    ↓
ARSceneManager
    ↓
Filters (update method)
```

## Usage

### For Filter Developers

#### New Method (Recommended)

```javascript
class MyFilter {
  update(landmarks, camera, headPose = null) {
    if (!headPose) {
      // Fallback to legacy method
      return this.updateLegacy(landmarks);
    }

    // Use head pose for accurate positioning
    this.group.position.copy(headPose.position);
    this.group.rotation.copy(headPose.rotation);
    this.group.scale.setScalar(headPose.scale);

    // Apply custom offset if needed
    this.group.position.z += 0.05; // Move forward
  }
}
```

#### Using BaseFilter Helper

```javascript
import BaseFilter from './base/BaseFilter';

class MyFilter extends BaseFilter {
  update(landmarks, camera, headPose = null) {
    if (!headPose) return;

    // Apply head pose with optional offset
    this.applyHeadPose(this.group, headPose, {
      position: new THREE.Vector3(0, 0.1, 0.05), // Offset up and forward
      rotation: { x: 0, y: 0, z: 0 },
      scale: 1.2 // Scale multiplier
    });
  }
}
```

#### Legacy Method (Backward Compatible)

```javascript
class MyFilter {
  update(landmarks, camera, headPose = null) {
    // Old filters without headPose parameter still work
    const noseTip = landmarks[1];
    this.group.position.set(
      (noseTip.x - 0.5) * 2,
      -(noseTip.y - 0.5) * 2,
      -noseTip.z * 2
    );
  }
}
```

### Head Pose Data Structure

```javascript
{
  position: THREE.Vector3,  // World position
  rotation: THREE.Euler,    // Euler angles (pitch, yaw, roll)
  scale: number,            // Uniform scale factor
  matrix: THREE.Matrix4     // 4x4 transformation matrix (optional)
}
```

### Rotation Angles

- **Pitch** (rotation.x): Up/down tilt
  - Positive: Head tilted up
  - Negative: Head tilted down
  - Range: -π/3 to π/3 (-60° to 60°)

- **Yaw** (rotation.y): Left/right turn
  - Positive: Head turned right
  - Negative: Head turned left
  - Range: -π/2 to π/2 (-90° to 90°)

- **Roll** (rotation.z): Side tilt
  - Positive: Head tilted right
  - Negative: Head tilted left
  - Range: -π to π (-180° to 180°)

## Configuration

### Smoothing

Adjust smoothing factor for different tracking behaviors:

```javascript
// In HeadPoseEstimator
headPoseEstimator.setSmoothing(0.3); // Default: 0.3

// 0.0 = No smoothing (instant, jittery)
// 0.5 = Medium smoothing (balanced)
// 0.9 = High smoothing (smooth, laggy)
```

### Reset Smoothing

Clear previous pose data (useful when switching filters):

```javascript
headPoseEstimator.reset();
```

## Coordinate Systems

### MediaPipe Coordinates
- Origin: Top-left corner
- X: 0 (left) to 1 (right)
- Y: 0 (top) to 1 (bottom)
- Z: Depth (negative = closer to camera)

### Three.js Coordinates
- Origin: Center of screen
- X: -1 (left) to 1 (right)
- Y: -1 (bottom) to 1 (top)
- Z: Depth (negative = away from camera)

### Conversion

```javascript
// MediaPipe → Three.js
const x = (mediapipe.x - 0.5) * 2;
const y = -(mediapipe.y - 0.5) * 2; // Flip Y axis
const z = -mediapipe.z * 2;
```

## Performance

- **Computation**: ~0.5ms per frame (negligible)
- **Smoothing**: Temporal smoothing adds no overhead
- **Memory**: Minimal (reuses Three.js objects)

## Backward Compatibility

All existing filters continue to work without modification:

1. `headPose` parameter is optional (default: `null`)
2. Filters can check `if (headPose)` to use new system
3. Legacy filters ignore the parameter and work as before

## Example: GlassesFilter

```javascript
update(landmarks, camera, headPose = null) {
  if (!this.group || !landmarks) return;

  // Use new head pose system if available
  if (headPose) {
    this.updateWithHeadPose(headPose);
  } else {
    // Fallback to old method
    this.updateLegacy(landmarks);
  }
}

updateWithHeadPose(headPose) {
  // Apply head pose directly
  this.targetPosition.copy(headPose.position);
  this.targetPosition.z += 0.05; // Move slightly forward
  
  this.targetRotation.copy(headPose.rotation);
  this.targetScale = headPose.scale;

  // Smooth interpolation
  this.group.position.lerp(this.targetPosition, 0.3);
  this.group.rotation.x += (this.targetRotation.x - this.group.rotation.x) * 0.3;
  this.group.rotation.y += (this.targetRotation.y - this.group.rotation.y) * 0.3;
  this.group.rotation.z += (this.targetRotation.z - this.group.rotation.z) * 0.3;
  this.group.scale.setScalar(
    this.group.scale.x + (this.targetScale - this.group.scale.x) * 0.3
  );
}
```

## Debugging

### Get Landmark Indices

```javascript
const indices = headPoseEstimator.getLandmarkIndices();
console.log(indices);
// {
//   NOSE_TIP: 1,
//   NOSE_BRIDGE: 6,
//   LEFT_EYE: 33,
//   RIGHT_EYE: 263,
//   FOREHEAD: 10,
//   CHIN: 152
// }
```

### Log Head Pose

```javascript
const headPose = headPoseEstimator.computePose(landmarks);
console.log('Position:', headPose.position);
console.log('Rotation:', headPose.rotation);
console.log('Scale:', headPose.scale);
```

## Future Enhancements

Potential improvements for future iterations:

1. **Depth Estimation**: More accurate Z-depth from facial geometry
2. **Kalman Filtering**: Advanced smoothing for better stability
3. **Multi-Face Support**: Track multiple faces simultaneously
4. **Expression Blending**: Combine pose with facial expressions
5. **Occlusion Handling**: Detect and handle partial face occlusion

## References

- MediaPipe Face Landmarker: https://developers.google.com/mediapipe/solutions/vision/face_landmarker
- Three.js Transformations: https://threejs.org/docs/#manual/en/introduction/Matrix-transformations
- Euler Angles: https://en.wikipedia.org/wiki/Euler_angles
