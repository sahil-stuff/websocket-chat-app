/**
 * Face Zoom Filter
 * Dynamic zoom/distortion effect
 * Fun warping animation
 */

import * as THREE from 'three';
import BaseFilter from '../base/BaseFilter';

class FaceZoom extends BaseFilter {
  constructor() {
    super('face-zoom', 'Face Zoom', '🔍', 'Dynamic zoom distortion');
    
    this.group = null;
    this.zoomRing = null;
    this.time = 0;
  }

  async init(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.group = new THREE.Group();
    this.createZoomEffect();
    this.group.visible = false;
    scene.add(this.group);
    this.initialized = true;
  }

  createZoomEffect() {
    const ringGeometry = new THREE.RingGeometry(0.15, 0.18, 64);
    const ringMaterial = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 }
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
        varying vec2 vUv;
        void main() {
          float pulse = sin(time * 3.0) * 0.5 + 0.5;
          vec3 color = vec3(0.0, 1.0, 1.0);
          gl_FragColor = vec4(color, 0.6 * pulse);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    this.zoomRing = new THREE.Mesh(ringGeometry, ringMaterial);
    this.group.add(this.zoomRing);

    // Add zoom lines
    for (let i = 0; i < 8; i++) {
      const lineGeometry = new THREE.PlaneGeometry(0.02, 0.1);
      const lineMaterial = new THREE.MeshBasicMaterial({
        color: 0x00FFFF,
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending
      });
      const line = new THREE.Mesh(lineGeometry, lineMaterial);
      const angle = (i / 8) * Math.PI * 2;
      line.position.set(Math.cos(angle) * 0.2, Math.sin(angle) * 0.2, 0);
      line.rotation.z = angle;
      this.group.add(line);
    }
  }

  update(landmarks, camera, headPose = null) {
    if (!this.enabled || !this.initialized || !landmarks) return;
    this.time += 0.016;

    if (this.zoomRing && this.zoomRing.material.uniforms) {
      this.zoomRing.material.uniforms.time.value = this.time;
    }

    const facePos = this.getFacePosition(landmarks);
    const faceScale = this.getFaceScale(landmarks);
    const pulse = Math.sin(this.time * 3) * 0.2 + 1;

    this.group.position.set(facePos.x, facePos.y, facePos.z + 0.05);
    this.group.scale.setScalar(faceScale * pulse);
    this.group.rotation.z = this.time * 0.5;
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

export default FaceZoom;
