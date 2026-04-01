/**
 * Heart Eyes Filter
 * Animated heart shapes over eyes with pulsing animation
 * Popular Snapchat-style filter
 */

import * as THREE from 'three';
import BaseFilter from '../base/BaseFilter';

class HeartEyes extends BaseFilter {
  constructor() {
    super('heart-eyes', 'Heart Eyes', '💕', 'Animated hearts over eyes');
    
    this.group = null;
    this.leftHeart = null;
    this.rightHeart = null;
    this.time = 0;
  }

  async init(scene, camera) {
    this.scene = scene;
    this.camera = camera;

    // Create group for hearts
    this.group = new THREE.Group();

    // Create heart shapes
    this.createHearts();

    // Start hidden
    this.group.visible = false;
    scene.add(this.group);

    this.initialized = true;
  }

  createHeartShape() {
    // Create heart shape using curves
    const heartShape = new THREE.Shape();
    
    const x = 0, y = 0;
    heartShape.moveTo(x + 0, y + 0);
    heartShape.bezierCurveTo(x + 0, y - 0.3, x - 0.6, y - 0.3, x - 0.6, y + 0);
    heartShape.bezierCurveTo(x - 0.6, y + 0.3, x + 0, y + 0.6, x + 0, y + 1);
    heartShape.bezierCurveTo(x + 0, y + 0.6, x + 0.6, y + 0.3, x + 0.6, y + 0);
    heartShape.bezierCurveTo(x + 0.6, y - 0.3, x + 0, y - 0.3, x + 0, y + 0);

    return heartShape;
  }

  createHearts() {
    const heartShape = this.createHeartShape();
    const heartGeometry = new THREE.ShapeGeometry(heartShape);

    // Animated heart material with gradient
    const heartMaterial = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        color1: { value: new THREE.Color(0xff1493) }, // Deep pink
        color2: { value: new THREE.Color(0xff69b4) }  // Hot pink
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
          // Pulsing effect
          float pulse = sin(time * 3.0) * 0.5 + 0.5;
          
          // Gradient from top to bottom
          vec3 color = mix(color1, color2, vUv.y);
          
          // Add sparkle
          float sparkle = sin(time * 5.0 + vUv.x * 10.0) * 0.3 + 0.7;
          color *= sparkle;
          
          // Pulsing opacity
          float alpha = 0.85 + pulse * 0.15;
          
          gl_FragColor = vec4(color, alpha);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    // Left heart
    this.leftHeart = new THREE.Mesh(heartGeometry, heartMaterial.clone());
    this.leftHeart.scale.set(0.08, 0.08, 1);
    this.group.add(this.leftHeart);

    // Right heart
    this.rightHeart = new THREE.Mesh(heartGeometry, heartMaterial.clone());
    this.rightHeart.scale.set(0.08, 0.08, 1);
    this.group.add(this.rightHeart);

    // Add glow effect around hearts
    const glowGeometry = new THREE.CircleGeometry(0.06, 32);
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: 0xff69b4,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const leftGlow = new THREE.Mesh(glowGeometry, glowMaterial);
    leftGlow.position.z = -0.01;
    this.leftHeart.add(leftGlow);

    const rightGlow = new THREE.Mesh(glowGeometry, glowMaterial.clone());
    rightGlow.position.z = -0.01;
    this.rightHeart.add(rightGlow);
  }

  update(landmarks, camera, headPose = null) {
    if (!this.enabled || !this.initialized || !landmarks) return;

    this.time += 0.016; // ~60 FPS

    // Update shader time for pulsing animation
    if (this.leftHeart && this.leftHeart.material.uniforms) {
      this.leftHeart.material.uniforms.time.value = this.time;
    }
    if (this.rightHeart && this.rightHeart.material.uniforms) {
      this.rightHeart.material.uniforms.time.value = this.time;
    }

    // Get eye positions
    const leftEye = landmarks[33];  // Left eye center
    const rightEye = landmarks[263]; // Right eye center

    if (!leftEye || !rightEye) return;

    // Position hearts over eyes
    const leftEyePos = new THREE.Vector3(
      (leftEye.x - 0.5) * 2,
      -(leftEye.y - 0.5) * 2,
      -leftEye.z * 2
    );

    const rightEyePos = new THREE.Vector3(
      (rightEye.x - 0.5) * 2,
      -(rightEye.y - 0.5) * 2,
      -rightEye.z * 2
    );

    // Calculate scale based on face size
    const faceScale = this.getFaceScale(landmarks);

    // Apply pulsing scale animation
    const pulse = Math.sin(this.time * 3) * 0.1 + 1;
    const animatedScale = faceScale * pulse;

    // Position and scale hearts
    this.leftHeart.position.copy(leftEyePos);
    this.leftHeart.scale.setScalar(animatedScale * 0.08);

    this.rightHeart.position.copy(rightEyePos);
    this.rightHeart.scale.setScalar(animatedScale * 0.08);

    // Slight rotation for dynamic effect
    const rotation = Math.sin(this.time * 2) * 0.1;
    this.leftHeart.rotation.z = rotation;
    this.rightHeart.rotation.z = -rotation;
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

export default HeartEyes;
