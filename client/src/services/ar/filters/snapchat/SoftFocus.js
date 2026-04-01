/**
 * Soft Focus Filter
 * Dreamy blur effect with soft glow
 * Romantic soft lighting
 */

import * as THREE from 'three';
import BaseFilter from '../base/BaseFilter';

class SoftFocus extends BaseFilter {
  constructor() {
    super('soft-focus', 'Soft Focus', '🌸', 'Dreamy blur effect');
    
    this.group = null;
    this.softGlow = null;
    this.time = 0;
  }

  async init(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.group = new THREE.Group();
    this.createSoftGlow();
    this.group.visible = false;
    scene.add(this.group);
    this.initialized = true;
  }

  createSoftGlow() {
    const glowGeometry = new THREE.CircleGeometry(0.25, 64);
    const glowMaterial = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        centerColor: { value: new THREE.Color(0xFFF5EE) },
        edgeColor: { value: new THREE.Color(0xFFE4E1) }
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
        uniform vec3 centerColor;
        uniform vec3 edgeColor;
        varying vec2 vUv;
        
        void main() {
          vec2 center = vec2(0.5, 0.5);
          float dist = distance(vUv, center);
          float glow = smoothstep(0.5, 0.0, dist);
          vec3 color = mix(edgeColor, centerColor, glow);
          float pulse = sin(time * 0.5) * 0.05 + 0.95;
          float alpha = glow * 0.25 * pulse;
          gl_FragColor = vec4(color, alpha);
        }
      `,
      transparent: true,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    this.softGlow = new THREE.Mesh(glowGeometry, glowMaterial);
    this.group.add(this.softGlow);

    // Add light particles
    const particleGeometry = new THREE.SphereGeometry(0.005, 8, 8);
    for (let i = 0; i < 15; i++) {
      const material = new THREE.MeshBasicMaterial({
        color: 0xFFFFFF,
        transparent: true,
        opacity: 0.3,
        blending: THREE.AdditiveBlending
      });
      const particle = new THREE.Mesh(particleGeometry, material);
      particle.userData.angle = (i / 15) * Math.PI * 2;
      particle.userData.radius = 0.15 + Math.random() * 0.1;
      particle.userData.speed = 0.3 + Math.random() * 0.3;
      particle.userData.phase = Math.random() * Math.PI * 2;
      this.group.add(particle);
    }
  }

  update(landmarks, camera, headPose = null) {
    if (!this.enabled || !this.initialized || !landmarks) return;
    this.time += 0.016;

    if (this.softGlow && this.softGlow.material.uniforms) {
      this.softGlow.material.uniforms.time.value = this.time;
    }

    const facePos = this.getFacePosition(landmarks);
    const faceScale = this.getFaceScale(landmarks);

    this.softGlow.position.set(facePos.x, facePos.y, facePos.z + 0.01);
    this.softGlow.scale.setScalar(faceScale * 1.4);

    // Update particles
    this.group.children.forEach((child, index) => {
      if (child !== this.softGlow && child.userData.angle !== undefined) {
        const angle = this.time * child.userData.speed + child.userData.angle;
        const radius = child.userData.radius * faceScale;
        const float = Math.sin(this.time * 2 + child.userData.phase) * 0.05;
        
        child.position.set(
          facePos.x + Math.cos(angle) * radius,
          facePos.y + Math.sin(angle) * radius + float,
          facePos.z + 0.08
        );

        const twinkle = Math.sin(this.time * 3 + child.userData.phase) * 0.5 + 0.5;
        child.material.opacity = 0.2 + twinkle * 0.2;
        child.scale.setScalar(faceScale * (0.5 + twinkle * 0.5));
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

export default SoftFocus;
