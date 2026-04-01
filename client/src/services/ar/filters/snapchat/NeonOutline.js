/**
 * Neon Outline Filter
 * Bright neon edge detection around face
 * Glowing outline effect
 */

import * as THREE from 'three';
import BaseFilter from '../base/BaseFilter';

class NeonOutline extends BaseFilter {
  constructor() {
    super('neon-outline', 'Neon Outline', '⚡', 'Bright neon edge glow');
    
    this.group = null;
    this.outlineMesh = null;
    this.time = 0;
  }

  async init(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.group = new THREE.Group();
    this.createNeonOutline();
    this.group.visible = false;
    scene.add(this.group);
    this.initialized = true;
  }

  createNeonOutline() {
    // Create face contour outline
    const outlineGeometry = new THREE.RingGeometry(0.18, 0.2, 64);
    
    const outlineMaterial = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        color1: { value: new THREE.Color(0x00FFFF) },
        color2: { value: new THREE.Color(0xFF00FF) }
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
        varying vec2 vUv;
        
        void main() {
          float colorMix = sin(time * 2.0) * 0.5 + 0.5;
          vec3 color = mix(color1, color2, colorMix);
          float pulse = sin(time * 4.0) * 0.3 + 0.7;
          gl_FragColor = vec4(color, pulse);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    this.outlineMesh = new THREE.Mesh(outlineGeometry, outlineMaterial);
    this.group.add(this.outlineMesh);
  }

  update(landmarks, camera, headPose = null) {
    if (!this.enabled || !this.initialized || !landmarks) return;
    this.time += 0.016;
    if (this.outlineMesh && this.outlineMesh.material.uniforms) {
      this.outlineMesh.material.uniforms.time.value = this.time;
    }
    const facePos = this.getFacePosition(landmarks);
    const faceScale = this.getFaceScale(landmarks);
    this.outlineMesh.position.set(facePos.x, facePos.y, facePos.z + 0.01);
    this.outlineMesh.scale.setScalar(faceScale * 1.2);
  }

  enable() {
    this.enabled = true;
    if (this.group) this.group.visible = true;
  }

  disable() {
    this.enabled = false;
    if (this.group) this.group.visible = false;
  }

  dispose() {
    if (this.group) {
      this.group.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (child.material.uniforms) {
            Object.values(child.material.uniforms).forEach(uniform => {
              if (uniform.value && uniform.value.dispose) uniform.value.dispose();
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

export default NeonOutline;
