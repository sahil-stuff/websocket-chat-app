/**
 * One-Euro Filter Test & Configuration Examples
 * 
 * This file demonstrates how to use and tune the One-Euro Filter
 * for different tracking scenarios.
 */

import OneEuroFilter from './OneEuroFilter.js';

/**
 * Example 1: Basic Usage
 */
function basicUsageExample() {
  const filter = new OneEuroFilter();
  
  let timestamp = 0;
  const values = [1.0, 1.1, 0.9, 1.05, 0.95, 1.0]; // Noisy input
  
  console.log('Basic Usage Example:');
  values.forEach(value => {
    timestamp += 16.67; // ~60 FPS
    const smoothed = filter.filter(value, timestamp);
    console.log(`Input: ${value.toFixed(2)}, Smoothed: ${smoothed.toFixed(2)}`);
  });
}

/**
 * Example 2: Tuning for Different Scenarios
 */
function tuningExamples() {
  console.log('\nTuning Examples:');
  
  // Scenario 1: Maximum smoothing (remove all jitter, slower response)
  const maxSmoothing = new OneEuroFilter(0.5, 0.001, 1.0);
  console.log('Max Smoothing: minCutoff=0.5, beta=0.001');
  
  // Scenario 2: Balanced (default, good for face tracking)
  const balanced = new OneEuroFilter(1.0, 0.007, 1.0);
  console.log('Balanced: minCutoff=1.0, beta=0.007 (default)');
  
  // Scenario 3: Maximum responsiveness (less smoothing, faster response)
  const maxResponsive = new OneEuroFilter(2.0, 0.02, 1.0);
  console.log('Max Responsive: minCutoff=2.0, beta=0.02');
}

/**
 * Example 3: Simulating Jitter vs Fast Movement
 */
function jitterVsFastMovementExample() {
  const filter = new OneEuroFilter(1.0, 0.007, 1.0);
  
  console.log('\nJitter vs Fast Movement:');
  
  // Simulate jitter (small random noise around 1.0)
  console.log('Jitter (should be heavily smoothed):');
  let timestamp = 0;
  for (let i = 0; i < 5; i++) {
    timestamp += 16.67;
    const noisy = 1.0 + (Math.random() - 0.5) * 0.02; // ±1% noise
    const smoothed = filter.filter(noisy, timestamp);
    console.log(`  Input: ${noisy.toFixed(4)}, Smoothed: ${smoothed.toFixed(4)}`);
  }
  
  // Simulate fast movement (large change)
  console.log('Fast Movement (should respond quickly):');
  for (let i = 0; i < 5; i++) {
    timestamp += 16.67;
    const moving = 1.0 + i * 0.2; // Moving from 1.0 to 1.8
    const smoothed = filter.filter(moving, timestamp);
    console.log(`  Input: ${moving.toFixed(4)}, Smoothed: ${smoothed.toFixed(4)}`);
  }
}

/**
 * Example 4: Parameter Effects
 */
function parameterEffectsExample() {
  console.log('\nParameter Effects:');
  
  console.log('minCutoff (lower = more smoothing when still):');
  console.log('  0.5 = Very smooth, removes all jitter');
  console.log('  1.0 = Balanced (default)');
  console.log('  2.0 = Less smooth, more responsive');
  
  console.log('\nbeta (higher = more responsive to fast movement):');
  console.log('  0.001 = Slow response to movement');
  console.log('  0.007 = Balanced (default)');
  console.log('  0.02 = Fast response to movement');
  
  console.log('\ndCutoff (cutoff for derivative calculation):');
  console.log('  1.0 = Standard (default)');
  console.log('  Usually doesn\'t need tuning');
}

/**
 * Example 5: Real-time Tuning
 */
function realTimeTuningExample() {
  const filter = new OneEuroFilter(1.0, 0.007, 1.0);
  
  console.log('\nReal-time Tuning:');
  
  // Start with default parameters
  let timestamp = 0;
  const value = 1.0 + Math.random() * 0.01;
  timestamp += 16.67;
  console.log(`Default: ${filter.filter(value, timestamp).toFixed(4)}`);
  
  // Update parameters on the fly
  filter.updateParams({ minCutoff: 0.5, beta: 0.001 });
  timestamp += 16.67;
  console.log(`After update: ${filter.filter(value, timestamp).toFixed(4)}`);
}

/**
 * Recommended Settings for Different Use Cases
 */
function recommendedSettings() {
  console.log('\nRecommended Settings:');
  
  console.log('\n1. Face Tracking (default):');
  console.log('   minCutoff: 1.0, beta: 0.007, dCutoff: 1.0');
  console.log('   Good balance between smoothness and responsiveness');
  
  console.log('\n2. Hand Tracking (more responsive):');
  console.log('   minCutoff: 1.5, beta: 0.01, dCutoff: 1.0');
  console.log('   Hands move faster than head, need more responsiveness');
  
  console.log('\n3. Body Tracking (smoother):');
  console.log('   minCutoff: 0.8, beta: 0.005, dCutoff: 1.0');
  console.log('   Body moves slower, can afford more smoothing');
  
  console.log('\n4. Eye Tracking (very responsive):');
  console.log('   minCutoff: 2.0, beta: 0.02, dCutoff: 1.0');
  console.log('   Eyes move very fast, need minimal smoothing');
}

// Run examples (uncomment to test)
// basicUsageExample();
// tuningExamples();
// jitterVsFastMovementExample();
// parameterEffectsExample();
// realTimeTuningExample();
// recommendedSettings();

export {
  basicUsageExample,
  tuningExamples,
  jitterVsFastMovementExample,
  parameterEffectsExample,
  realTimeTuningExample,
  recommendedSettings
};
