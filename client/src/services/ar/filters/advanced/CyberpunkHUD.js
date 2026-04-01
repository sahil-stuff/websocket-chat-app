/**
 * Cyberpunk HUD Filter
 * Features: Holographic glasses, scanning lines, floating UI elements
 */

import * as THREE from 'three';
import BaseFilter from '../base/BaseFilter';
import { HolographicShader, ScanLineShader } from '../utils/ShaderLibrary';

class CyberpunkHUD extends BaseFilter {
  constructor() {
    super('cyberpunk-hud', 'Cyberpunk HUD', '🤖', 'Futuristic holographic interface');
    
    this.glasses = null;
    this.scanLines = [];
    this.uiElements = [];
    this.time = 0;
    this.smoothPosition = { x: 0, y: 0, z: 0 };
    this.smoothRotation = { pitch: 0, yaw: 0, roll: 0 };
  }

  async init(scene, camera) {
    this.scene = scene;
    this.camera = camera;

    // Create a group to hold all filter objects
    this.group = new THREE.Group();
    this.scene.add(this.group);

    // Create holographic glasses
    this.createGlasses();
    
    // Create scanning lines
    this.createScanLines();
    
    // Create floating UI elements
    this.createUIElements();

    // Start hidden
    this.group.visible = false;

    this.initialized = true;
  }

  createGlasses() {
    const group = new THREE.Group();

    // Left lens
    const lensGeometry = new THREE.CylinderGeometry(0.08, 0.08, 0.02, 32);
    const lensMaterial = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        color: { value: new THREE.Color(0x00ffff) },
        opacity: { value: 0.6 }
      },
      vertexShader: HolographicShader.vertexShader,
      fragmentShader: HolographicShader.fragmentShader,
      transparent: true,
      side: THREE.DoubleSide
    });

    const leftLens = new THREE.Mesh(lensGeometry, lensMaterial);
    leftLens.rotation.z = Math.PI / 2;
    leftLens.position.set(-0.12, 0, 0);
    group.add(leftLens);

    // Right lens
    const rightLens = leftLens.clone();
    rightLens.position.set(0.12, 0, 0);
    group.add(rightLens);

    // Bridge
    const bridgeGeometry = new THREE.CylinderGeometry(0.01, 0.01, 0.08, 8);
    const bridgeMaterial = new THREE.MeshBasicMaterial({
      color: 0x00ffff,
      transparent: true,
      opacity: 0.8
    });
    const bridge = new THREE.Mesh(bridgeGeometry, bridgeMaterial);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0, 0);
    group.add(bridge);

    // Temples (arms)
    const templeGeometry = new THREE.CylinderGeometry(0.008, 0.008, 0.15, 8);
    const templeMaterial = bridgeMaterial.clone();
    
    const leftTemple = new THREE.Mesh(templeGeometry, templeMaterial);
    leftTemple.rotation.set(0, 0, Math.PI / 2);
    leftTemple.position.set(-0.2, 0, -0.05);
    group.add(leftTemple);

    const rightTemple = leftTemple.clone();
    rightTemple.position.set(0.2, 0, -0.05);
    group.add(rightTemple);

    // Add glow effect
    const glowGeometry = new THREE.TorusGeometry(0.09, 0.005, 16, 32);
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: 0x00ffff,
      transparent: true,
      opacity: 0.5
    });
    
    const leftGlow = new THREE.Mesh(glowGeometry, glowMaterial);
    leftGlow.position.set(-0.12, 0, 0);
    group.add(leftGlow);

    const rightGlow = leftGlow.clone();
    rightGlow.position.set(0.12, 0, 0);
    group.add(rightGlow);

    this.glasses = group;
    this.group.add(this.glasses);
  }

  createScanLines() {
    for (let i = 0; i < 3; i++) {
      const geometry = new THREE.PlaneGeometry(0.5, 0.02);
      const material = new THREE.ShaderMaterial({
        uniforms: {
          time: { value: 0 },
          color: { value: new THREE.Color(0x00ff00) },
          speed: { value: 0.5 + i * 0.2 }
        },
        vertexShader: ScanLineShader.vertexShader,
        fragmentShader: ScanLineShader.fragmentShader,
        transparent: true,
        depthWrite: false
      });

      const scanLine = new THREE.Mesh(geometry, material);
      scanLine.position.set(0, 0.2 - i * 0.15, 0.1);
      this.scanLines.push(scanLine);
      this.group.add(scanLine);
    }
  }

  createUIElements() {
    // Corner brackets
    const bracketMaterial = new THREE.LineBasicMaterial({
      color: 0xff00ff,
      transparent: true,
      opacity: 0.7
    });

    const positions = [
      { x: -0.3, y: 0.25 },
      { x: 0.3, y: 0.25 },
      { x: -0.3, y: -0.25 },
      { x: 0.3, y: -0.25 }
    ];

    positions.forEach((pos, index) => {
      const points = [];
      const size = 0.05;
      
      if (index === 0 || index === 2) {
        // Left brackets
        points.push(new THREE.Vector3(pos.x + size, pos.y, 0.15));
        points.push(new THREE.Vector3(pos.x, pos.y, 0.15));
        points.push(new THREE.Vector3(pos.x, pos.y + (index === 0 ? -size : size), 0.15));
      } else {
        // Right brackets
        points.push(new THREE.Vector3(pos.x - size, pos.y, 0.15));
        points.push(new THREE.Vector3(pos.x, pos.y, 0.15));
        points.push(new THREE.Vector3(pos.x, pos.y + (index === 1 ? -size : size), 0.15));
      }

      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      const line = new THREE.Line(geometry, bracketMaterial);
      this.uiElements.push(line);
      this.group.add(line);
    });

    // Floating text indicators (using sprites)
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#00ffff';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('SCAN', 10, 40);

    const texture = new THREE.CanvasTexture(canvas);
    const spriteMaterial = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      opacity: 0.8
    });

    const sprite = new THREE.Sprite(spriteMaterial);
    sprite.scale.set(0.2, 0.1, 1);
    sprite.position.set(0, -0.35, 0.1);
    this.uiElements.push(sprite);
    this.group.add(sprite);
  }

  update(landmarks, videoWidth, videoHeight) {
    if (!this.enabled || !this.initialized || !landmarks) return;

    const deltaTime = 0.016; // ~60 FPS
    this.time += deltaTime;

    // Get face data
    const facePos = this.getFacePosition(landmarks, videoWidth, videoHeight);
    const faceScale = this.getFaceScale(landmarks);
    const faceRot = this.getFaceRotation(landmarks);

    // Smooth interpolation
    this.smoothPosition.x = this.lerp(this.smoothPosition.x, facePos.x, 0.3);
    this.smoothPosition.y = this.lerp(this.smoothPosition.y, facePos.y, 0.3);
    this.smoothPosition.z = this.lerp(this.smoothPosition.z, facePos.z, 0.3);

    this.smoothRotation.yaw = this.lerp(this.smoothRotation.yaw, faceRot.yaw, 0.3);
    this.smoothRotation.pitch = this.lerp(this.smoothRotation.pitch, faceRot.pitch, 0.3);
    this.smoothRotation.roll = this.lerp(this.smoothRotation.roll, faceRot.roll, 0.3);

    // Update glasses
    if (this.glasses) {
      this.glasses.position.set(
        this.smoothPosition.x,
        this.smoothPosition.y + 0.05,
        this.smoothPosition.z
      );
      this.glasses.scale.setScalar(faceScale);
      this.glasses.rotation.set(
        this.smoothRotation.pitch * 0.5,
        this.smoothRotation.yaw * 0.5,
        this.smoothRotation.roll
      );

      // Update shader time
      this.glasses.children.forEach(child => {
        if (child.material && child.material.uniforms && child.material.uniforms.time) {
          child.material.uniforms.time.value = this.time;
        }
      });
    }

    // Update scan lines
    this.scanLines.forEach((line, index) => {
      line.position.x = this.smoothPosition.x;
      line.position.y = this.smoothPosition.y + 0.2 - index * 0.15;
      line.scale.setScalar(faceScale);
      
      if (line.material.uniforms) {
        line.material.uniforms.time.value = this.time;
      }
    });

    // Update UI elements
    this.uiElements.forEach((element, index) => {
      if (index < 4) {
        // Brackets
        element.position.x = this.smoothPosition.x + (index % 2 === 0 ? -0.3 : 0.3) * faceScale;
        element.position.y = this.smoothPosition.y + (index < 2 ? 0.25 : -0.25) * faceScale;
      } else {
        // Sprite
        element.position.x = this.smoothPosition.x;
        element.position.y = this.smoothPosition.y - 0.35 * faceScale;
      }
      element.scale.setScalar(faceScale);
    });
  }

  dispose() {
    if (this.glasses) {
      this.glasses.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (child.material.map) child.material.map.dispose();
          child.material.dispose();
        }
      });
      this.scene.remove(this.glasses);
    }

    this.scanLines.forEach(line => {
      if (line.geometry) line.geometry.dispose();
      if (line.material) line.material.dispose();
      this.scene.remove(line);
    });

    this.uiElements.forEach(element => {
      if (element.geometry) element.geometry.dispose();
      if (element.material) {
        if (element.material.map) element.material.map.dispose();
        element.material.dispose();
      }
      this.scene.remove(element);
    });

    this.scanLines = [];
    this.uiElements = [];
  }
}

export default CyberpunkHUD;
