/**
 * Glowing Aura Filter
 * Soft colorful glow around face outline with pulsing animation
 * Inspired by Snapchat's popular glowing filters
 */

import * as THREE from 'three';
import BaseFilter from '../base/BaseFilter';

class GlowingAura extends BaseFilter {
  constructor() {
    super('glowing-aura', 'Glowing Aura', '✨', 'Soft colorful glow around face');
    
    this.group = null;
    this.glowMesh = null;
    this.time = 0;
  }

  async init(scene, camera) {
    this.scene = scene;
    this.camera = camera;

    // Create group for glow effect
    this.group = new THREE.Group();

    // Create glow outline using face contour
    this.createGlowOutline();

    // Start hidden
    this.group.visible = false;
    scene.add(this.group);

    this.initialized = true;
  }

  createGlowOutline() {
    // Create a larger face oval for the glow effect
    const glowGeometry = new THREE.CircleGeometry(0.25, 64);
    
    // Custom shader for animated glow
    const glowMaterial = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        color1: { value: new THREE.Color(0xff69b4) }, // Pink
        color2: { value: new THREE.Color(0x9370db) }, // Purple
        color3: { value: new THREE.Color(0x00bfff) }  // Blue
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float time;
        uniform vec3 color1;
        uniform vec3 color2;
        uniform vec3 color3;
        varying vec2 vUv;
        
        void main() {
          vec2 center = vec2(0.5, 0.5);
          float dist = distance(vUv, center);
          
          // Create pulsing effect
          float pulse = sin(time * 2.0) * 0.5 + 0.5;
          
          // Gradient from center to edge
          float gradient = smoothstep(0.3, 0.5, dist);
          
          // Color cycling
          float colorCycle = sin(time * 0.5) * 0.5 + 0.5;
          vec3 color = mix(color1, color2, colorCycle);
          color = mix(color, color3, sin(time * 0.3 + dist * 10.0) * 0.5 + 0.5);
          
          // Glow intensity
          float alpha = (1.0 - gradient) * 0.6 * (0.8 + pulse * 0.2);
          
          gl_FragColor = vec4(color, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    this.glowMesh = new THREE.Mesh(glowGeometry, glowMaterial);
    this.group.add(this.glowMesh);

    // Add outer glow ring
    const ringGeometry = new THREE.RingGeometry(0.24, 0.26, 64);
    const ringMaterial = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        color: { value: new THREE.Color(0xffffff) }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float time;
        uniform vec3 color;
        varying vec2 vUv;
        
        void main() {
          float pulse = sin(time * 3.0) * 0.5 + 0.5;
          float alpha = 0.4 * pulse;
          gl_FragColor = vec4(color, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    const ringMesh = new THREE.Mesh(ringGeometry, ringMaterial);
    this.group.add(ringMesh);
  }

  update(landmarks, camera, headPose = null) {
    if (!this.enabled || !this.initialized || !landmarks) return;

    this.time += 0.016; // ~60 FPS

    // Update shader time
    if (this.glowMesh && this.glowMesh.material.uniforms) {
      this.glowMesh.material.uniforms.time.value = this.time;
    }

    this.group.children.forEach(child => {
      if (child.material && child.material.uniforms && child.material.uniforms.time) {
        child.material.uniforms.time.value = this.time;
      }
    });

    // Use head pose if available
    if (headPose) {
      this.applyHeadPose(this.group, headPose, {
        scale: 1.2 // Slightly larger than face
      });
    } else {
      // Fallback to legacy positioning
      const facePos = this.getFacePosition(landmarks);
      const faceScale = this.getFaceScale(landmarks);
      
      this.group.position.set(facePos.x, facePos.y, facePos.z + 0.01);
      this.group.scale.setScalar(faceScale * 1.2);
    }
  }

  enable() {
    this.enabled = true;
    if (this.group) {
      this.group.visible = true;
    }
  }

  disable() {
    this.enabled = false;
    if (this.group) {
      this.group.visible = false;
    }
  }

  dispose() {
    if (this.group) {
      this.group.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (child.material.uniforms) {
            // Dispose textures if any
            Object.values(child.material.uniforms).forEach(uniform => {
              if (uniform.value && uniform.value.dispose) {
                uniform.value.dispose();
              }
            });
          }
          child.material.dispose();
        }
      });
      this.scene.remove(this.group);
      this.group = null;
    }
  }
}

export default GlowingAura;
