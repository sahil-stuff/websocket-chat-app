/**
 * Blendshape Mapper
 * Maps MediaPipe blendshapes to face model morph targets
 */

import * as THREE from 'three';

/**
 * MediaPipe blendshape names to face model morph target names
 * Based on Apple ARKit Face Blendshapes standard
 */
export const BLENDSHAPE_MAP = {
  'browDownLeft': 'browDown_L',
  'browDownRight': 'browDown_R',
  'browInnerUp': 'browInnerUp',
  'browOuterUpLeft': 'browOuterUp_L',
  'browOuterUpRight': 'browOuterUp_R',
  'cheekPuff': 'cheekPuff',
  'cheekSquintLeft': 'cheekSquint_L',
  'cheekSquintRight': 'cheekSquint_R',
  'eyeBlinkLeft': 'eyeBlink_L',
  'eyeBlinkRight': 'eyeBlink_R',
  'eyeLookDownLeft': 'eyeLookDown_L',
  'eyeLookDownRight': 'eyeLookDown_R',
  'eyeLookInLeft': 'eyeLookIn_L',
  'eyeLookInRight': 'eyeLookIn_R',
  'eyeLookOutLeft': 'eyeLookOut_L',
  'eyeLookOutRight': 'eyeLookOut_R',
  'eyeLookUpLeft': 'eyeLookUp_L',
  'eyeLookUpRight': 'eyeLookUp_R',
  'eyeSquintLeft': 'eyeSquint_L',
  'eyeSquintRight': 'eyeSquint_R',
  'eyeWideLeft': 'eyeWide_L',
  'eyeWideRight': 'eyeWide_R',
  'jawForward': 'jawForward',
  'jawLeft': 'jawLeft',
  'jawOpen': 'jawOpen',
  'jawRight': 'jawRight',
  'mouthClose': 'mouthClose',
  'mouthDimpleLeft': 'mouthDimple_L',
  'mouthDimpleRight': 'mouthDimple_R',
  'mouthFrownLeft': 'mouthFrown_L',
  'mouthFrownRight': 'mouthFrown_R',
  'mouthFunnel': 'mouthFunnel',
  'mouthLeft': 'mouthLeft',
  'mouthLowerDownLeft': 'mouthLowerDown_L',
  'mouthLowerDownRight': 'mouthLowerDown_R',
  'mouthPressLeft': 'mouthPress_L',
  'mouthPressRight': 'mouthPress_R',
  'mouthPucker': 'mouthPucker',
  'mouthRight': 'mouthRight',
  'mouthRollLower': 'mouthRollLower',
  'mouthRollUpper': 'mouthRollUpper',
  'mouthShrugLower': 'mouthShrugLower',
  'mouthShrugUpper': 'mouthShrugUpper',
  'mouthSmileLeft': 'mouthSmile_L',
  'mouthSmileRight': 'mouthSmile_R',
  'mouthStretchLeft': 'mouthStretch_L',
  'mouthStretchRight': 'mouthStretch_R',
  'mouthUpperUpLeft': 'mouthUpperUp_L',
  'mouthUpperUpRight': 'mouthUpperUp_R',
  'noseSneerLeft': 'noseSneer_L',
  'noseSneerRight': 'noseSneer_R'
};

/**
 * Apply blendshapes to face mesh morph targets
 * @param {THREE.Mesh} faceMesh - Face mesh with morph targets
 * @param {Array} blendshapes - MediaPipe blendshapes array
 */
export function applyBlendshapes(faceMesh, blendshapes) {
  if (!faceMesh || !faceMesh.morphTargetInfluences || !blendshapes) {
    return;
  }

  for (const blendshape of blendshapes) {
    const categoryName = blendshape.categoryName;
    const score = blendshape.score;
    const morphTargetName = BLENDSHAPE_MAP[categoryName];

    if (morphTargetName && faceMesh.morphTargetDictionary) {
      const index = faceMesh.morphTargetDictionary[morphTargetName];
      if (index !== undefined) {
        faceMesh.morphTargetInfluences[index] = score;
      }
    }
  }
}

/**
 * Calculate eye rotations from blendshapes
 * Eye movements are handled separately as rotation rather than morph targets
 * @param {Array} blendshapes - MediaPipe blendshapes array
 * @param {number} rotationLimit - Maximum rotation in radians (default: π/6 = 30°)
 * @returns {Object} {left: {x, z}, right: {x, z}}
 */
export function calculateEyeRotations(blendshapes, rotationLimit = Math.PI / 6) {
  const eyeScore = {
    leftHorizontal: 0,
    rightHorizontal: 0,
    leftVertical: 0,
    rightVertical: 0
  };

  if (!blendshapes) {
    return {
      left: { x: 0, z: 0 },
      right: { x: 0, z: 0 }
    };
  }

  for (const blendshape of blendshapes) {
    const categoryName = blendshape.categoryName;
    const score = blendshape.score;

    // Horizontal eye movements (left-right)
    switch (categoryName) {
      case 'eyeLookInLeft':
        eyeScore.leftHorizontal += score;
        break;
      case 'eyeLookOutLeft':
        eyeScore.leftHorizontal -= score;
        break;
      case 'eyeLookInRight':
        eyeScore.rightHorizontal -= score;
        break;
      case 'eyeLookOutRight':
        eyeScore.rightHorizontal += score;
        break;
      
      // Vertical eye movements (up-down)
      case 'eyeLookUpLeft':
        eyeScore.leftVertical -= score;
        break;
      case 'eyeLookDownLeft':
        eyeScore.leftVertical += score;
        break;
      case 'eyeLookUpRight':
        eyeScore.rightVertical -= score;
        break;
      case 'eyeLookDownRight':
        eyeScore.rightVertical += score;
        break;
    }
  }

  return {
    left: {
      x: eyeScore.leftVertical * rotationLimit,
      z: eyeScore.leftHorizontal * rotationLimit
    },
    right: {
      x: eyeScore.rightVertical * rotationLimit,
      z: eyeScore.rightHorizontal * rotationLimit
    }
  };
}

/**
 * Apply eye rotations to eye meshes
 * @param {THREE.Object3D} leftEye - Left eye object
 * @param {THREE.Object3D} rightEye - Right eye object
 * @param {Array} blendshapes - MediaPipe blendshapes array
 * @param {number} rotationLimit - Maximum rotation in radians
 */
export function applyEyeRotations(leftEye, rightEye, blendshapes, rotationLimit = Math.PI / 6) {
  if (!leftEye || !rightEye || !blendshapes) return;

  const rotations = calculateEyeRotations(blendshapes, rotationLimit);

  leftEye.rotation.x = rotations.left.x;
  leftEye.rotation.z = rotations.left.z;

  rightEye.rotation.x = rotations.right.x;
  rightEye.rotation.z = rotations.right.z;
}

/**
 * Get blendshape value by name
 * @param {Array} blendshapes - MediaPipe blendshapes array
 * @param {string} name - Blendshape name
 * @returns {number} Score between 0 and 1
 */
export function getBlendshapeValue(blendshapes, name) {
  if (!blendshapes) return 0;
  const blendshape = blendshapes.find(b => b.categoryName === name);
  return blendshape ? blendshape.score : 0;
}

/**
 * Detect facial expressions from blendshapes
 * @param {Array} blendshapes - MediaPipe blendshapes array
 * @returns {Object} Expression detection results
 */
export function detectExpressions(blendshapes) {
  if (!blendshapes) {
    return {
      smiling: false,
      mouthOpen: false,
      eyesClosed: false,
      eyebrowsRaised: false,
      surprised: false
    };
  }

  const smileLeft = getBlendshapeValue(blendshapes, 'mouthSmileLeft');
  const smileRight = getBlendshapeValue(blendshapes, 'mouthSmileRight');
  const jawOpen = getBlendshapeValue(blendshapes, 'jawOpen');
  const blinkLeft = getBlendshapeValue(blendshapes, 'eyeBlinkLeft');
  const blinkRight = getBlendshapeValue(blendshapes, 'eyeBlinkRight');
  const browInnerUp = getBlendshapeValue(blendshapes, 'browInnerUp');
  const eyeWideLeft = getBlendshapeValue(blendshapes, 'eyeWideLeft');
  const eyeWideRight = getBlendshapeValue(blendshapes, 'eyeWideRight');

  return {
    smiling: (smileLeft + smileRight) / 2 > 0.5,
    mouthOpen: jawOpen > 0.3,
    eyesClosed: (blinkLeft + blinkRight) / 2 > 0.8,
    eyebrowsRaised: browInnerUp > 0.5,
    surprised: jawOpen > 0.5 && (eyeWideLeft + eyeWideRight) / 2 > 0.5
  };
}

/**
 * Smooth blendshape transitions using exponential moving average
 * Reduces jitter in facial tracking
 */
export class BlendshapeSmoother {
  constructor(smoothingFactor = 0.3) {
    this.smoothingFactor = smoothingFactor;
    this.previousValues = new Map();
  }

  /**
   * Smooth blendshape values
   * @param {Array} blendshapes - Current blendshapes
   * @returns {Array} Smoothed blendshapes
   */
  smooth(blendshapes) {
    if (!blendshapes) return blendshapes;

    return blendshapes.map(blendshape => {
      const name = blendshape.categoryName;
      const currentValue = blendshape.score;
      const previousValue = this.previousValues.get(name) || currentValue;

      // Exponential moving average
      const smoothedValue = previousValue + this.smoothingFactor * (currentValue - previousValue);
      
      this.previousValues.set(name, smoothedValue);

      return {
        categoryName: name,
        score: smoothedValue,
        displayName: blendshape.displayName
      };
    });
  }

  /**
   * Reset smoother state
   */
  reset() {
    this.previousValues.clear();
  }
}

export default {
  BLENDSHAPE_MAP,
  applyBlendshapes,
  calculateEyeRotations,
  applyEyeRotations,
  getBlendshapeValue,
  detectExpressions,
  BlendshapeSmoother
};
