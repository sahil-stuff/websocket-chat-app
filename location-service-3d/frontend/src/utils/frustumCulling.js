import * as THREE from 'three';

/**
 * Frustum culling utilities for performance optimization
 */

/**
 * Check if object is in camera frustum
 */
export function isInFrustum(object, camera) {
  const frustum = new THREE.Frustum();
  const matrix = new THREE.Matrix4().multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse
  );
  frustum.setFromProjectionMatrix(matrix);

  return frustum.intersectsObject(object);
}

/**
 * Filter objects by frustum visibility
 */
export function filterByFrustum(objects, camera) {
  const frustum = new THREE.Frustum();
  const matrix = new THREE.Matrix4().multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse
  );
  frustum.setFromProjectionMatrix(matrix);

  return objects.filter(obj => frustum.intersectsObject(obj));
}

/**
 * Get distance from camera
 */
export function getDistanceFromCamera(object, camera) {
  return camera.position.distanceTo(object.position);
}

/**
 * Sort objects by distance from camera
 */
export function sortByDistance(objects, camera) {
  return objects.sort((a, b) => {
    const distA = getDistanceFromCamera(a, camera);
    const distB = getDistanceFromCamera(b, camera);
    return distA - distB;
  });
}
