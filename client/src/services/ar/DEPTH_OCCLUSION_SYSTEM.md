# Depth Occlusion System

## Overview

The Depth Occlusion System enables realistic 3D filter rendering by allowing filter objects to hide behind parts of the face. This is achieved using a depth-only mesh generated from MediaPipe's 478 face landmarks.

## How It Works

### 1. Face Occluder Mesh

The `FaceOccluder` class creates an invisible mesh that:
- Uses all 478 MediaPipe face landmarks as vertices
- Connects vertices using MediaPipe's face mesh triangulation
- Writes to the depth buffer but not the color buffer (invisible)
- Updates every frame with new landmark positions

### 2. Depth Buffer Testing

When rendering:
1. **Occluder renders first** (renderOrder = -1)
   - Writes depth values to depth buffer
   - Doesn't draw any visible pixels (colorWrite = false)

2. **Filters render second** (default renderOrder = 0)
   - Test against depth buffer (depthTest = true)
   - Pixels behind the occluder are discarded
   - Only visible pixels are drawn

### 3. Result

3D objects (like glasses temples) correctly hide behind the face when the head turns, creating realistic occlusion.

## Architecture

```
FaceTracker (478 landmarks)
    ↓
FaceOccluder.update(landmarks)
    ↓
Depth Buffer (invisible face mesh)
    ↓
Filters render with depth testing
    ↓
Realistic occlusion
```

## Implementation Details

### FaceOccluder Class

**File:** `client/src/services/ar/FaceOccluder.js`

**Key Features:**
- 478 vertices (one per MediaPipe landmark)
- ~150 triangles (MediaPipe face mesh topology)
- Depth-only material (colorWrite: false, depthWrite: true)
- Updates every frame with new landmarks
- Automatic coordinate conversion (MediaPipe → Three.js)

**Material Configuration:**
```javascript
new THREE.MeshBasicMaterial({
  colorWrite: false,  // Don't draw color (invisible)
  depthWrite: true,   // Write to depth buffer
  depthTest: true,    // Test against depth buffer
  side: THREE.DoubleSide
});
```

### Integration with ARSceneManager

**File:** `client/src/services/ar/ARSceneManager.js`

**Initialization:**
```javascript
// In initialize()
this.faceOccluder = new FaceOccluder();
this.faceOccluder.initialize(this.scene);
```

**Update Loop:**
```javascript
// In updateFilters()
if (this.faceOccluder && landmarks) {
  this.faceOccluder.update(landmarks);
}
```

**Cleanup:**
```javascript
// In destroy()
if (this.faceOccluder) {
  this.faceOccluder.dispose(this.scene);
  this.faceOccluder = null;
}
```

## Coordinate System Conversion

MediaPipe landmarks use normalized coordinates:
- **x, y:** [0, 1] range (0 = left/top, 1 = right/bottom)
- **z:** Depth in arbitrary units (negative = closer to camera)

Three.js uses world coordinates:
- **x, y:** [-1, 1] range (0 = center)
- **z:** Depth in world units (negative = away from camera)

**Conversion:**
```javascript
const x = (landmark.x - 0.5) * 2;      // [0,1] → [-1,1]
const y = -(landmark.y - 0.5) * 2;     // [0,1] → [-1,1], flip Y
const z = -landmark.z * 2;              // Scale and flip Z
```

## Face Mesh Topology

The face mesh uses MediaPipe's standard triangulation:
- **Vertices:** 478 face landmarks
- **Triangles:** ~150 triangles connecting key facial regions
- **Regions covered:**
  - Face oval/contour
  - Eyes and eye regions
  - Nose
  - Mouth and lips
  - Forehead
  - Cheeks

**Triangle Format:**
```javascript
[vertexIndex1, vertexIndex2, vertexIndex3]
```

Example:
```javascript
[127, 34, 139]  // Triangle connecting landmarks 127, 34, and 139
```

## Performance Considerations

### Optimizations
- Single geometry with 478 vertices (efficient)
- Reuses same geometry, only updates positions
- No texture or complex material (fast rendering)
- Automatic frustum culling via bounding sphere

### Performance Impact
- **Minimal:** ~0.1-0.2ms per frame
- **Vertices:** 478 (low count)
- **Triangles:** ~150 (low count)
- **Material:** Simple depth-only (fast)

## Usage Example

The system works automatically once integrated. No manual intervention needed.

```javascript
// ARFilterEngine automatically handles everything
const engine = new ARFilterEngine();
await engine.initialize(videoElement, canvasElement);

// Occluder updates automatically with face tracking
// Filters automatically respect depth occlusion
```

## Testing

### Visual Test
1. Enable glasses filter
2. Turn head left/right slowly
3. **Expected:** Glasses temples disappear behind head
4. Turn head back
5. **Expected:** Temples reappear smoothly

### Debug Mode
To visualize the occluder mesh (for debugging):

```javascript
// In FaceOccluder.js, change material to:
this.material = new THREE.MeshBasicMaterial({
  color: 0xff0000,      // Red color
  colorWrite: true,     // Enable color
  depthWrite: true,
  depthTest: true,
  wireframe: true,      // Show wireframe
  side: THREE.DoubleSide
});
```

This will show the face mesh as a red wireframe.

## Troubleshooting

### Objects still appear in front of face
**Cause:** Render order incorrect
**Solution:** Ensure occluder has renderOrder = -1

### Occluder visible as black mesh
**Cause:** colorWrite is true
**Solution:** Set colorWrite: false in material

### Jittery occlusion
**Cause:** Landmark tracking unstable
**Solution:** Increase minTrackingConfidence in FaceTracker

### Objects disappear completely
**Cause:** Occluder mesh too large or Z-fighting
**Solution:** Adjust Z-offset in coordinate conversion

## Future Enhancements

Possible improvements:
- [ ] Adaptive mesh density (more triangles for better accuracy)
- [ ] Smooth interpolation between frames (reduce jitter)
- [ ] Per-filter occlusion control (enable/disable per filter)
- [ ] Occlusion visualization mode (debug overlay)
- [ ] Performance profiling and optimization

## References

- [MediaPipe Face Mesh](https://google.github.io/mediapipe/solutions/face_mesh.html)
- [Three.js Depth Buffer](https://threejs.org/docs/#api/en/materials/Material.depthWrite)
- [WebGL Depth Testing](https://developer.mozilla.org/en-US/docs/Web/API/WebGLRenderingContext/depthFunc)

## Related Files

- `client/src/services/ar/FaceOccluder.js` - Occluder implementation
- `client/src/services/ar/ARSceneManager.js` - Scene integration
- `client/src/services/ar/FaceTracker.js` - Landmark tracking
- `client/src/services/ar/filters/GlassesFilter.js` - Example filter using occlusion
