# AR Face Filters - Design Specification
**Snapchat-Style Face Filters for Web Camera**

**Date**: March 9, 2026
**Technology**: Three.js + MediaPipe FaceMesh
**Target**: Social media-ready face filters

---

## Overview

10 creative face filters designed to attach directly to facial features using MediaPipe FaceMesh landmarks. Each filter behaves like a face mask or accessory, tracking facial movements in real-time.

---

## MediaPipe FaceMesh Landmark Reference

Key landmarks used across filters:
- **Forehead**: 10, 151, 9, 8
- **Eyes**: Left (33, 133, 159, 145), Right (362, 263, 386, 374)
- **Nose**: Tip (1), Bridge (6), Base (2)
- **Mouth**: Upper (13, 14), Lower (17), Corners (61, 291)
- **Cheeks**: Left (234), Right (454)
- **Chin**: 152
- **Jaw**: Left (172), Right (397)
- **Ears**: Left (234), Right (454) - approximate

---

## Filter 1: Cyberpunk Neon Face Mask

### Visual Description
Futuristic half-face mask with glowing neon cyan/magenta lines, digital circuit patterns, and animated scanning effects. Covers lower face from nose to chin with transparent holographic material.

### Face Landmarks Used
- **Nose bridge** (6) - Top anchor point
- **Nose base** (2) - Center anchor
- **Cheeks** (234, 454) - Side anchor points
- **Chin** (152) - Bottom anchor
- **Mouth corners** (61, 291) - Width reference

### Three.js Implementation
```javascript
{
  type: 'Mesh',
  geometry: 'Custom BufferGeometry (face mask shape)',
  material: 'ShaderMaterial with HolographicShader',
  features: [
    'Neon glow effect (cyan/magenta)',
    'Animated circuit patterns',
    'Scanning line animation',
    'Semi-transparent holographic surface'
  ]
}
```

### Facial Movement Reactions
- **Smile**: Mask stretches horizontally, glow intensifies
- **Mouth Open**: Mask expands vertically at bottom
- **Head Turn**: Mask rotates with face, maintains 3D perspective
- **Jaw Movement**: Bottom edge follows chin movement

### Technical Details
- **Shader**: Custom holographic with fresnel effect
- **Animation**: Scanning lines move vertically (0.5s cycle)
- **Colors**: Cyan (#00ffff) primary, Magenta (#ff00ff) accents
- **Opacity**: 0.7 base, 0.9 on glow areas

---

## Filter 2: Anime Eyes Filter

### Visual Description
Large, sparkling anime-style eyes with exaggerated highlights, colorful irises, and kawaii sparkle effects. Eyes are 1.5x larger than real eyes with gradient colors and star-shaped highlights.

### Face Landmarks Used
- **Left eye center** (33) - Left eye anchor
- **Right eye center** (263) - Right eye anchor
- **Left eye outer** (133) - Left eye width
- **Right eye outer** (362) - Right eye width
- **Eyebrows** (70, 300) - Top reference for positioning

### Three.js Implementation
```javascript
{
  type: 'Sprite',
  texture: 'Canvas-generated anime eye texture',
  features: [
    'Gradient iris (pink to purple)',
    'Large white highlight (star shape)',
    'Sparkle particles around eyes',
    'Animated shine effect'
  ]
}
```

### Facial Movement Reactions
- **Blink**: Eyes scale down vertically (squash effect)
- **Wink**: Individual eye scales independently
- **Look Around**: Eyes shift slightly in gaze direction
- **Smile**: Eyes squint slightly (vertical scale 0.9x)

### Technical Details
- **Size**: 1.5x real eye size
- **Colors**: Pink (#ff69b4) to Purple (#9370db) gradient
- **Sparkles**: 8 particles per eye, rotating slowly
- **Animation**: Shine moves across eye every 2 seconds

---

## Filter 3: Clown Nose

### Visual Description
Classic red clown nose - large, round, shiny sphere with specular highlights. Bright red color with cartoon-style shading and a white highlight spot.

### Face Landmarks Used
- **Nose tip** (1) - Primary anchor point
- **Nose bridge** (6) - Depth reference
- **Nose base** (2) - Size reference

### Three.js Implementation
```javascript
{
  type: 'Mesh',
  geometry: 'SphereGeometry (radius: 0.08)',
  material: 'MeshPhongMaterial',
  features: [
    'Bright red color (#ff0000)',
    'High shininess (0.9)',
    'Specular highlight',
    'Cartoon shading'
  ]
}
```

### Facial Movement Reactions
- **Smile**: Nose moves up slightly
- **Mouth Open**: Nose tilts down slightly
- **Head Turn**: Nose rotates with face, maintains 3D depth
- **Scrunch Nose**: Nose scales up 1.1x

### Technical Details
- **Size**: 0.08 units radius
- **Color**: Red (#ff0000)
- **Material**: Phong with high shininess
- **Shadow**: Soft shadow on face

---

## Filter 4: Devil Horns

### Visual Description
Curved red devil horns protruding from forehead, with glossy surface and dark red tips. Horns curve backward and upward with realistic 3D shading.

### Face Landmarks Used
- **Forehead left** (70) - Left horn base
- **Forehead right** (300) - Right horn base
- **Forehead center** (10) - Height reference
- **Head top** (151) - Positioning reference

### Three.js Implementation
```javascript
{
  type: 'Mesh',
  geometry: 'Custom CurveGeometry (horn shape)',
  material: 'MeshStandardMaterial with MetallicShader',
  features: [
    'Curved horn shape (bezier curve)',
    'Glossy red surface',
    'Dark red tips',
    'Realistic shading'
  ]
}
```

### Facial Movement Reactions
- **Head Tilt**: Horns tilt with head rotation
- **Head Turn**: Horns maintain 3D perspective
- **Eyebrow Raise**: Horns move up slightly
- **All Movements**: Horns stay anchored to forehead

### Technical Details
- **Size**: 0.15 units length, 0.03 units base width
- **Color**: Red (#c41e3a) base, Dark Red (#8b0000) tips
- **Curve**: Bezier curve (backward and upward)
- **Material**: Standard with metalness 0.3

---

## Filter 5: Futuristic Robot Face Plate

### Visual Description
Metallic silver face plate covering lower face with glowing blue circuit lines, hexagonal patterns, and animated LED strips. Sci-fi aesthetic with chrome finish.

### Face Landmarks Used
- **Nose bridge** (6) - Top anchor
- **Cheeks** (234, 454) - Side anchors
- **Chin** (152) - Bottom anchor
- **Jaw** (172, 397) - Side contours
- **Mouth** (13, 17) - Center cutout

### Three.js Implementation
```javascript
{
  type: 'Mesh',
  geometry: 'Custom BufferGeometry (face plate shape)',
  material: 'MeshStandardMaterial with MetallicShader',
  features: [
    'Chrome metallic surface',
    'Blue LED circuit lines',
    'Hexagonal pattern texture',
    'Animated light strips'
  ]
}
```

### Facial Movement Reactions
- **Smile**: Plate segments shift, LEDs pulse faster
- **Mouth Open**: Center section expands
- **Head Turn**: Plate rotates, maintains metallic reflections
- **Talk**: LED patterns animate with speech

### Technical Details
- **Material**: Metallic (0.9), Roughness (0.1)
- **Color**: Silver (#c0c0c0) base, Blue (#0080ff) LEDs
- **Animation**: LED pulse (1s cycle)
- **Texture**: Hexagonal normal map

---

## Filter 6: Glowing Cyber Visor

### Visual Description
Sleek horizontal visor covering eyes with neon blue glow, digital readouts, and scanning effects. Transparent tinted glass with holographic HUD elements.

### Face Landmarks Used
- **Left eye outer** (133) - Left edge
- **Right eye outer** (362) - Right edge
- **Nose bridge** (6) - Center anchor
- **Eyebrows** (70, 300) - Top edge
- **Cheeks** (234, 454) - Bottom edge

### Three.js Implementation
```javascript
{
  type: 'Mesh',
  geometry: 'BoxGeometry (thin, wide)',
  material: 'ShaderMaterial with GlowShader',
  features: [
    'Transparent blue tint',
    'Neon edge glow',
    'Animated scan lines',
    'Digital HUD elements'
  ]
}
```

### Facial Movement Reactions
- **Blink**: Visor flickers briefly
- **Look Around**: HUD elements shift with gaze
- **Smile**: Visor tilts up slightly
- **Head Turn**: Visor maintains perspective, glow adjusts

### Technical Details
- **Size**: 0.4 width, 0.08 height, 0.02 depth
- **Color**: Blue (#0080ff) glow, Cyan (#00ffff) accents
- **Opacity**: 0.3 glass, 0.9 glow edges
- **Animation**: Scan lines move horizontally

---

## Filter 7: Golden Crown

### Visual Description
Ornate golden crown with jewels, sitting on top of head. Detailed metallic texture with ruby/emerald gems, royal aesthetic with sparkle effects.

### Face Landmarks Used
- **Forehead center** (10) - Front anchor
- **Head top** (151) - Height reference
- **Forehead sides** (70, 300) - Width reference
- **Head back** (Calculated) - Rear positioning

### Three.js Implementation
```javascript
{
  type: 'Mesh',
  geometry: 'Custom BufferGeometry (crown shape)',
  material: 'MeshStandardMaterial with MetallicShader',
  features: [
    'Gold metallic surface',
    'Embedded gem meshes (spheres)',
    'Ornate pattern details',
    'Sparkle particle effects'
  ]
}
```

### Facial Movement Reactions
- **Head Tilt**: Crown tilts with head
- **Head Turn**: Crown rotates, maintains 3D perspective
- **All Movements**: Crown stays anchored to head top
- **Idle**: Subtle sparkle animations

### Technical Details
- **Material**: Metallic (1.0), Roughness (0.2)
- **Color**: Gold (#ffd700)
- **Gems**: Red (#ff0000), Green (#00ff00), Blue (#0000ff)
- **Sparkles**: 12 particles, rotating around crown

---

## Filter 8: Cat Ears and Whiskers

### Visual Description
Cute cat ears on top of head (pink inside, white/black outside) with animated whiskers on cheeks. Kawaii style with subtle fur texture.

### Face Landmarks Used
- **Head top sides** (70, 300) - Ear positions
- **Forehead** (10) - Ear base reference
- **Cheeks** (234, 454) - Whisker origins
- **Nose** (1) - Whisker direction reference

### Three.js Implementation
```javascript
{
  type: 'Mesh + Line',
  geometry: 'ConeGeometry (ears), Line (whiskers)',
  material: 'MeshStandardMaterial + LineBasicMaterial',
  features: [
    'Triangular cat ears',
    'Pink inner ear',
    'White/black outer fur',
    'Animated whiskers (lines)'
  ]
}
```

### Facial Movement Reactions
- **Head Tilt**: Ears tilt with head
- **Smile**: Whiskers spread outward
- **Head Turn**: Ears rotate, maintain 3D depth
- **Idle**: Ears twitch occasionally (subtle animation)

### Technical Details
- **Ear Size**: 0.12 height, 0.08 base
- **Colors**: Pink (#ffb6c1) inside, White (#ffffff) outside
- **Whiskers**: 3 per side, black (#000000), 0.15 length
- **Animation**: Ear twitch every 3-5 seconds

---

## Filter 9: Skeleton Face Paint

### Visual Description
Skull face paint overlay with black eye sockets, nose cavity, and teeth painted on mouth. High-contrast black and white with realistic shading.

### Face Landmarks Used
- **Eyes** (33, 263, 133, 362) - Eye socket painting
- **Nose** (1, 2, 6) - Nose cavity
- **Mouth** (13, 14, 17, 61, 291) - Teeth pattern
- **Cheeks** (234, 454) - Bone structure highlights
- **Forehead** (10) - Skull top

### Three.js Implementation
```javascript
{
  type: 'Texture Overlay',
  geometry: 'PlaneGeometry (face-shaped)',
  material: 'MeshBasicMaterial with alpha texture',
  features: [
    'Black eye sockets',
    'Triangular nose cavity',
    'White teeth pattern',
    'Bone structure highlights'
  ]
}
```

### Facial Movement Reactions
- **Smile**: Teeth pattern stretches, reveals more teeth
- **Mouth Open**: Jaw teeth separate from upper teeth
- **Blink**: Eye sockets darken
- **All Movements**: Paint follows face contours

### Technical Details
- **Type**: Texture overlay (alpha blending)
- **Colors**: Black (#000000) shadows, White (#ffffff) highlights
- **Opacity**: 0.8 overall, 1.0 on dark areas
- **Mapping**: UV-mapped to face mesh

---

## Filter 10: Sunglasses

### Visual Description
Classic aviator sunglasses with dark lenses, gold frame, and realistic reflections. Lenses show environment reflections with slight transparency.

### Face Landmarks Used
- **Left eye center** (33) - Left lens position
- **Right eye center** (263) - Right lens position
- **Nose bridge** (6) - Bridge anchor
- **Ears** (234, 454) - Temple arms (approximate)
- **Eye outer corners** (133, 362) - Lens width

### Three.js Implementation
```javascript
{
  type: 'Mesh',
  geometry: 'Custom BufferGeometry (glasses shape)',
  material: 'MeshStandardMaterial with reflections',
  features: [
    'Dark tinted lenses',
    'Gold metal frame',
    'Environment reflections',
    'Realistic shadows'
  ]
}
```

### Facial Movement Reactions
- **Head Turn**: Glasses rotate, reflections update
- **Head Tilt**: Glasses tilt with face
- **Smile**: Glasses lift slightly
- **All Movements**: Glasses stay anchored to nose bridge

### Technical Details
- **Lens Color**: Dark Gray (#333333), Opacity 0.7
- **Frame Color**: Gold (#ffd700)
- **Material**: Standard with metalness 0.8 (frame)
- **Reflections**: Environment map for lenses

---

## Implementation Summary

### Common Features Across All Filters

1. **Face Tracking**
   - Uses MediaPipe FaceMesh 468 landmarks
   - Smooth interpolation (lerp) for stability
   - Real-time position/rotation/scale updates

2. **Performance Optimization**
   - BufferGeometry for efficiency
   - Texture atlases where possible
   - LOD (Level of Detail) for complex meshes
   - Target: 60 FPS

3. **Visual Quality**
   - PBR materials (Physically Based Rendering)
   - Custom shaders for special effects
   - Proper lighting and shadows
   - Anti-aliasing

4. **Responsiveness**
   - Reacts to facial expressions
   - Smooth animations
   - Natural movement
   - No jittering

### Filter Categories

**Accessories** (attach to specific features):
- Clown Nose
- Devil Horns
- Golden Crown
- Cat Ears
- Sunglasses

**Face Masks** (cover face areas):
- Cyberpunk Neon Mask
- Robot Face Plate
- Cyber Visor

**Overlays** (texture-based):
- Anime Eyes
- Skeleton Face Paint

### Technical Requirements

**Three.js Objects**:
- Meshes: 7 filters
- Sprites: 1 filter (Anime Eyes)
- Texture Overlays: 2 filters (Skeleton, partial Anime)
- Particle Systems: 3 filters (Crown, Anime, Cyberpunk)

**Shaders Used**:
- HolographicShader: Cyberpunk Mask, Cyber Visor
- MetallicShader: Devil Horns, Robot Plate, Crown
- GlowShader: Cyber Visor, Anime Eyes
- Standard PBR: Sunglasses, Cat Ears, Clown Nose

**Performance Targets**:
- Polygon count: < 5,000 per filter
- Texture size: 512x512 max
- Draw calls: < 10 per filter
- Frame rate: 60 FPS

---

## Integration with Existing System

All filters extend the `BaseFilter` class and implement:

```javascript
class FilterName extends BaseFilter {
  constructor() {
    super('filter-id', 'Filter Name', '🎭', 'Description');
  }

  async init(scene, camera) {
    // Initialize Three.js objects
    // Attach to scene
  }

  update(landmarks, videoWidth, videoHeight) {
    // Update positions based on landmarks
    // Animate effects
    // Handle facial expressions
  }

  dispose() {
    // Clean up resources
    // Remove from scene
  }
}
```

### Landmark Mapping Helper

```javascript
// Common landmark groups
const LANDMARKS = {
  FOREHEAD: [10, 151, 9, 8],
  LEFT_EYE: [33, 133, 159, 145],
  RIGHT_EYE: [362, 263, 386, 374],
  NOSE_TIP: 1,
  NOSE_BRIDGE: 6,
  NOSE_BASE: 2,
  MOUTH_TOP: 13,
  MOUTH_BOTTOM: 17,
  MOUTH_LEFT: 61,
  MOUTH_RIGHT: 291,
  CHIN: 152,
  LEFT_CHEEK: 234,
  RIGHT_CHEEK: 454
};
```

---

## Next Steps

1. **Phase 1**: Implement 3 basic filters (Clown Nose, Sunglasses, Cat Ears)
2. **Phase 2**: Implement 4 advanced filters (Cyberpunk, Robot, Visor, Crown)
3. **Phase 3**: Implement 3 overlay filters (Anime Eyes, Skeleton, Devil Horns)
4. **Phase 4**: Polish and optimize all filters
5. **Phase 5**: User testing and refinement

**Estimated Time**: 2-3 days for all 10 filters

---

**All filters are designed to be social media-ready with professional visual quality matching Snapchat/Instagram standards!**
