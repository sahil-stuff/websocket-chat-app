/**
 * Smooth Skin Filter
 * Beauty filter with skin smoothing and soft glow
 * Professional beauty enhancement
 */

import * as THREE from 'three';
import BaseFilter from '../base/BaseFilter';

class SmoothSkin extends BaseFilter {
  constructor() {
    super('smooth-skin', 'Smooth Skin', '✨', 'Beauty filter with skin smoothing');
    
    this.group = null;
    this.faceMesh = null;
    this.time = 0;
  }

  async init(scene, camera) {
    this.scene = scene;
    this.camera = camera;

    this.group = new THREE.Group();

    // Create soft glow overlay
    this.createSoftGlow();

    this.group.visible = false;
    scene.add(this.group);

    this.initialized = true;
  }

  createSoftGlow() {
    // Create face-shaped overlay with soft glow
    const glowGeometry = new THREE.CircleGeometry(0.2, 64);
    
    const glowMaterial = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        glowColor: { value: new THREE.Color(0xFFE4E1) }, // Misty rose
        intensity: { value: 0.3 }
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
        uniform vec3 glowColor;
        uniform float intensity;
        varying vec2 vUv;
        
        void main() {
          vec2 center = vec2(0.5, 0.5);
          float dist = distance(vUv, center);
          
          // Soft gradient from center
          float glow = smoothstep(0.5, 0.0, dist);
          
          // Subtle pulsing
          float pulse = sin(time * 0.5) * 0.05 + 0.95;
          
          // Soft glow effect
          float alpha = glow * intensity * pulse;
          
          gl_FragColor = vec4(glowColor, alpha);
        }
      `,
      transparent: true,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    this.faceMesh = new THREE.Mesh(glowGeometry, glowMaterial);
    this.group.add(this.faceMesh);

    // Add subtle highlight on cheeks
    const highlightGeometry = new THREE.CircleGeometry(0.04, 32);
    const highlightMaterial = new THREE.MeshBasicMaterial({
      color: 0xFFFFFF,
      transparent: true,
      opacity: 0.15,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const leftHighlight = new THREE.Mesh(highlightGeometry, highlightMaterial);
    this.group.add(leftHighlight);
    leftHighlight.userData.isLeftHighlight = true;

    const rightHighlight = new THREE.Mesh(highlightGeometry, highlightMaterial.clone());
    this.group.add(rightHighlight);
    rightHighlight.userData.isRightHighlight = true;
  }

  update(landmarks, camera, headPose = null) {
    if (!this.enabled || !this.initialized || !landmarks) return;

    this.time += 0.016;

    // Update shader time
    if (this.faceMesh && this.faceMesh.material.uniforms) {
      this.faceMesh.material.uniforms.time.value = this.time;
    }

    const facePos = this.getFacePosition(landmarks);
    const faceScale = this.getFaceScale(landmarks);

    // Position main glow
    this.faceMesh.position.set(facePos.x, facePos.y, facePos.z + 0.01);
    this.faceMesh.scale.setScalar(faceScale * 1.3);

    // Position cheek highlights
    const leftCheek = landmarks[205];
    const rightCheek = landmarks[425];

    this.group.children.forEach(child => {
      if (child.userData.isLeftHighlight && leftCheek) {
        child.position.set(
          (leftCheek.x - 0.5) * 2,
          -(leftCheek.y - 0.5) * 2,
          -leftCheek.z * 2 + 0.02
        );
        child.scale.setScalar(faceScale);
      } else if (child.userData.isRightHighlight && rightCheek) {
        child.position.set(
          (rightCheek.x - 0.5) * 2,
          -(rightCheek.y - 0.5) * 2,
          -rightCheek.z * 2 + 0.02
        );
        child.scale.setScalar(faceScale);
      }
    });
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

export default SmoothSkin;
