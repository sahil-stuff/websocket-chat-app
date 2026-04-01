import * as THREE from 'three';

/**
 * CameraAnimator - Smooth camera transitions and animations
 */
class CameraAnimator {
  constructor(camera, controls) {
    this.camera = camera;
    this.controls = controls;
    this.isAnimating = false;
  }

  /**
   * Fly to position with smooth animation
   */
  flyTo(target, duration = 2000) {
    if (this.isAnimating) return;

    this.isAnimating = true;
    const startPos = this.camera.position.clone();
    const startTarget = this.controls.target.clone();
    const endPos = new THREE.Vector3(target.x, target.y, target.z);
    const endTarget = new THREE.Vector3(target.lookAt.x, target.lookAt.y, target.lookAt.z);
    
    const startTime = Date.now();

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = this.easeInOutCubic(progress);

      this.camera.position.lerpVectors(startPos, endPos, eased);
      this.controls.target.lerpVectors(startTarget, endTarget, eased);
      this.controls.update();

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        this.isAnimating = false;
      }
    };

    animate();
  }

  /**
   * Orbit around target
   */
  orbitAround(center, radius, duration = 5000) {
    const startTime = Date.now();
    const startAngle = Math.atan2(
      this.camera.position.z - center.z,
      this.camera.position.x - center.x
    );

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = (elapsed % duration) / duration;
      const angle = startAngle + progress * Math.PI * 2;

      this.camera.position.x = center.x + Math.cos(angle) * radius;
      this.camera.position.z = center.z + Math.sin(angle) * radius;
      this.camera.lookAt(center.x, center.y, center.z);

      requestAnimationFrame(animate);
    };

    animate();
  }

  /**
   * Easing function
   */
  easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
}

export default CameraAnimator;
