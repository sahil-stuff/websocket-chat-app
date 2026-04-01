/**
 * Blendshape Debug Filter
 * Displays blendshape values on screen for testing
 */

import { detectExpressions, getBlendshapeValue } from '../BlendshapeMapper';

class BlendshapeDebugFilter {
  constructor() {
    this.id = 'blendshape-debug';
    this.name = 'Blendshape Debug';
    this.enabled = false;
    this.debugElement = null;
  }

  /**
   * Initialize filter
   */
  init(scene, camera) {
    console.log('[BlendshapeDebugFilter] Initializing...');

    // Create debug overlay element
    this.debugElement = document.createElement('div');
    this.debugElement.id = 'blendshape-debug-overlay';
    this.debugElement.style.cssText = `
      position: fixed;
      top: 10px;
      left: 10px;
      background: rgba(0, 0, 0, 0.95);
      color: #00ff00;
      font-family: 'Courier New', monospace;
      font-size: 12px;
      padding: 10px;
      border-radius: 5px;
      max-height: 90vh;
      overflow-y: auto;
      z-index: 99999;
      pointer-events: none;
      display: none;
      min-width: 300px;
      box-shadow: 0 4px 20px rgba(0, 255, 0, 0.3);
      border: 2px solid #00ff00;
    `;
    document.body.appendChild(this.debugElement);
    console.log('[BlendshapeDebugFilter] Debug overlay element created and appended to body');
  }

  /**
   * Update filter with tracking data
   */
  update(landmarks, camera, headPose, blendshapes, transformMatrix) {
    if (!this.enabled || !this.debugElement) return;

    console.log('[BlendshapeDebugFilter] Update called:', {
      hasLandmarks: !!landmarks,
      hasBlendshapes: !!blendshapes,
      blendshapeCount: blendshapes ? blendshapes.length : 0,
      hasTransformMatrix: !!transformMatrix
    });

    let html = '<div style="margin-bottom: 10px;"><strong>🎭 BLENDSHAPE DEBUG</strong></div>';

    if (blendshapes) {
      // Detect expressions
      const expressions = detectExpressions(blendshapes);
      
      html += '<div style="margin-bottom: 10px; color: #ffff00;">';
      html += '<strong>Expressions:</strong><br/>';
      html += `😊 Smiling: ${expressions.smiling ? 'YES' : 'no'}<br/>`;
      html += `😮 Mouth Open: ${expressions.mouthOpen ? 'YES' : 'no'}<br/>`;
      html += `😴 Eyes Closed: ${expressions.eyesClosed ? 'YES' : 'no'}<br/>`;
      html += `🤨 Eyebrows Raised: ${expressions.eyebrowsRaised ? 'YES' : 'no'}<br/>`;
      html += `😲 Surprised: ${expressions.surprised ? 'YES' : 'no'}<br/>`;
      html += '</div>';

      // Show top 10 active blendshapes
      const sortedBlendshapes = [...blendshapes]
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);

      html += '<div style="margin-bottom: 10px; color: #00ffff;">';
      html += '<strong>Top 10 Active Blendshapes:</strong><br/>';
      sortedBlendshapes.forEach(b => {
        const percentage = (b.score * 100).toFixed(1);
        const bar = '█'.repeat(Math.floor(b.score * 20));
        html += `${b.categoryName}: ${percentage}% ${bar}<br/>`;
      });
      html += '</div>';

      // Show key blendshapes
      html += '<div style="color: #ff00ff;">';
      html += '<strong>Key Blendshapes:</strong><br/>';
      const keyBlendshapes = [
        'mouthSmileLeft',
        'mouthSmileRight',
        'jawOpen',
        'eyeBlinkLeft',
        'eyeBlinkRight',
        'browInnerUp',
        'eyeLookUpLeft',
        'eyeLookDownLeft'
      ];
      
      keyBlendshapes.forEach(name => {
        const value = getBlendshapeValue(blendshapes, name);
        const percentage = (value * 100).toFixed(1);
        html += `${name}: ${percentage}%<br/>`;
      });
      html += '</div>';
    } else {
      html += '<div style="color: #ff0000;">No blendshapes detected</div>';
    }

    // Show transformation matrix info
    if (transformMatrix) {
      html += '<div style="margin-top: 10px; color: #00ff00;">';
      html += '<strong>Transformation Matrix:</strong> ✅ Available<br/>';
      html += '</div>';
    } else {
      html += '<div style="margin-top: 10px; color: #ff0000;">';
      html += '<strong>Transformation Matrix:</strong> ❌ Not available<br/>';
      html += '</div>';
    }

    this.debugElement.innerHTML = html;
  }

  /**
   * Enable filter
   */
  enable() {
    this.enabled = true;
    if (this.debugElement) {
      this.debugElement.style.display = 'block';
    }
    console.log('[BlendshapeDebugFilter] Enabled - Debug overlay should now be visible');
    console.log('[BlendshapeDebugFilter] Debug element:', this.debugElement);
    console.log('[BlendshapeDebugFilter] Debug element display:', this.debugElement?.style.display);
  }

  /**
   * Disable filter
   */
  disable() {
    this.enabled = false;
    if (this.debugElement) {
      this.debugElement.style.display = 'none';
    }
    console.log('[BlendshapeDebugFilter] Disabled');
  }

  /**
   * Clean up
   */
  dispose() {
    if (this.debugElement) {
      this.debugElement.remove();
      this.debugElement = null;
    }
    console.log('[BlendshapeDebugFilter] Disposed');
  }
}

export default BlendshapeDebugFilter;
