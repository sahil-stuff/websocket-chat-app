# 3D Rendering Guide

## MapEngine Architecture

The `MapEngine` class is the core of the 3D visualization system. It manages:

- Three.js scene, camera, and renderer
- Marker lifecycle (add, update, remove)
- Tile loading and unloading
- Camera controls and animations
- Performance optimization

## Scene Structure

```
Scene
├── Lighting
│   ├── AmbientLight (0.4 intensity)
│   ├── DirectionalLight (sun, 0.8 intensity, shadows)
│   └── HemisphereLight (sky/ground, 0.3 intensity)
├── Ground Plane (1000x1000, receives shadows)
├── Tiles (dynamically loaded)
└── Markers (dynamic, cast shadows)
```

## Camera System

**Type:** PerspectiveCamera
- FOV: 60°
- Near: 0.1
- Far: 1000
- Initial position: (0, 50, 100)

**Controls:** OrbitControls
- Damping enabled (smooth movement)
- Min distance: 10
- Max distance: 500
- Max polar angle: ~85° (prevent going under ground)

## Marker System

### Adding Markers

```javascript
engine.addMarker('marker-1', { x: 10, y: 0, z: 20 }, {
  color: 0xff0000,
  size: 2,
  label: 'Restaurant'
});
```

### Marker Geometry

- Shape: Cone (pin-like)
- Segments: 8 (optimized)
- Casts shadows: Yes
- Material: MeshStandardMaterial with emissive glow

### Marker Clustering

For performance with 1000+ markers, implement clustering:

```javascript
// Pseudocode
const clusters = clusterMarkers(markers, viewport, zoomLevel);
clusters.forEach(cluster => {
  if (cluster.count > 1) {
    renderClusterMarker(cluster);
  } else {
    renderSingleMarker(cluster.markers[0]);
  }
});
```

## Tile System

### Tile Loading Strategy

1. Calculate visible tiles based on camera frustum
2. Load tiles within viewport + buffer zone
3. Unload tiles outside viewport + buffer
4. Cache loaded tiles for quick re-rendering

### Tile Structure

- Size: 10x10 units
- Position: Grid-based (x * 10, 0, z * 10)
- Material: MeshStandardMaterial
- Receives shadows: Yes

## Performance Optimizations

### 1. Frustum Culling

Three.js automatically culls objects outside camera view.

### 2. Instanced Rendering

For many similar markers:

```javascript
const geometry = new THREE.ConeGeometry(1, 2, 8);
const material = new THREE.MeshStandardMaterial({ color: 0xff0000 });
const instancedMesh = new THREE.InstancedMesh(geometry, material, 1000);

// Set positions for each instance
for (let i = 0; i < 1000; i++) {
  const matrix = new THREE.Matrix4();
  matrix.setPosition(x, y, z);
  instancedMesh.setMatrixAt(i, matrix);
}
```

### 3. Level of Detail (LOD)

```javascript
const lod = new THREE.LOD();
lod.addLevel(highDetailMesh, 0);
lod.addLevel(mediumDetailMesh, 50);
lod.addLevel(lowDetailMesh, 100);
scene.add(lod);
```

### 4. Texture Atlasing

Combine multiple textures into one to reduce draw calls.

### 5. Web Workers

Offload heavy computations:

```javascript
// worker.js
self.onmessage = (e) => {
  const clusters = computeClusters(e.data.markers);
  self.postMessage(clusters);
};

// main.js
const worker = new Worker('worker.js');
worker.postMessage({ markers });
worker.onmessage = (e) => {
  renderClusters(e.data);
};
```

## Animation System

### Camera Animations

```javascript
engine.setCameraPosition(x, y, z, true); // Animated
engine.setCameraPosition(x, y, z, false); // Instant
```

Uses easeInOutCubic for smooth transitions.

### Marker Animations

```javascript
// Bounce animation
marker.userData.bouncePhase = 0;

function animate() {
  marker.userData.bouncePhase += 0.1;
  marker.position.y = Math.sin(marker.userData.bouncePhase) * 2 + baseY;
}
```

## Interaction System

### Raycasting

Detect clicks on 3D objects:

```javascript
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

function onMouseClick(event) {
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);
  const intersects = raycaster.intersectObjects(scene.children, true);

  if (intersects.length > 0) {
    const object = intersects[0].object;
    if (object.userData.type === 'marker') {
      onMarkerClick(object.userData.id);
    }
  }
}
```

## Rendering Pipeline

1. **Update Phase**
   - Update controls
   - Update animations
   - Update marker positions

2. **Culling Phase**
   - Frustum culling (automatic)
   - Distance culling (manual)

3. **Render Phase**
   - Clear buffers
   - Render scene
   - Post-processing (optional)

4. **Stats Phase**
   - Track FPS
   - Count draw calls
   - Monitor memory

## Memory Management

### Disposal

Always dispose of geometries, materials, and textures:

```javascript
geometry.dispose();
material.dispose();
texture.dispose();
renderer.dispose();
```

### Object Pooling

Reuse objects instead of creating new ones:

```javascript
const markerPool = [];

function getMarker() {
  return markerPool.pop() || createNewMarker();
}

function releaseMarker(marker) {
  marker.visible = false;
  markerPool.push(marker);
}
```

## Debugging

### Stats Panel

```javascript
import Stats from 'three/examples/jsm/libs/stats.module';

const stats = new Stats();
document.body.appendChild(stats.dom);

function animate() {
  stats.begin();
  // rendering
  stats.end();
}
```

### Scene Inspector

```javascript
console.log('Scene children:', scene.children.length);
console.log('Renderer info:', renderer.info);
```

## Best Practices

1. **Minimize draw calls** - Use instanced rendering for similar objects
2. **Dispose properly** - Prevent memory leaks
3. **Use LOD** - Reduce detail for distant objects
4. **Optimize geometries** - Use fewer vertices when possible
5. **Texture compression** - Use compressed texture formats
6. **Batch updates** - Update multiple objects in one frame
7. **Profile regularly** - Use Chrome DevTools Performance tab
