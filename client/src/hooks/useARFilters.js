/**
 * useARFilters Hook
 * React hook for managing AR filters
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import ARFilterEngine from '../services/ar/ARFilterEngine';
import GlassesFilter from '../services/ar/filters/GlassesFilter';
// Advanced filters
import CyberpunkHUD from '../services/ar/filters/advanced/CyberpunkHUD';
import AnimeFace from '../services/ar/filters/advanced/AnimeFace';
import MagicAura from '../services/ar/filters/advanced/MagicAura';
// Snapchat-style filters (kept good ones)
import DevilHorns from '../services/ar/filters/snapchat/DevilHorns';
import Sunglasses from '../services/ar/filters/snapchat/Sunglasses';
import CatEars from '../services/ar/filters/snapchat/CatEars';
import GoldenCrown from '../services/ar/filters/snapchat/GoldenCrown';
// New professional filters
import GlowingAura from '../services/ar/filters/snapchat/GlowingAura';
import HeartEyes from '../services/ar/filters/snapchat/HeartEyes';
import SmoothSkin from '../services/ar/filters/snapchat/SmoothSkin';
import PixelatedFace from '../services/ar/filters/snapchat/PixelatedFace';
import GemstoneFace from '../services/ar/filters/snapchat/GemstoneFace';
import NeonOutline from '../services/ar/filters/snapchat/NeonOutline';
import DogFace from '../services/ar/filters/snapchat/DogFace';
import ButterflyCrown from '../services/ar/filters/snapchat/ButterflyCrown';
import ColorSplash from '../services/ar/filters/snapchat/ColorSplash';
import SparkleEyes from '../services/ar/filters/snapchat/SparkleEyes';
import FaceZoom from '../services/ar/filters/snapchat/FaceZoom';
import SoftFocus from '../services/ar/filters/snapchat/SoftFocus';
// Debug filter
import BlendshapeDebugFilter from '../services/ar/filters/BlendshapeDebugFilter';

const useARFilters = (videoRef) => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [activeFilter, setActiveFilter] = useState(null);
  const [availableFilters, setAvailableFilters] = useState([]);
  const [error, setError] = useState(null);
  const [faceDetected, setFaceDetected] = useState(false);

  const engineRef = useRef(null);
  const canvasRef = useRef(null);
  const filtersRef = useRef(new Map());
  const checkFaceIntervalRef = useRef(null);

  /**
   * Initialize AR engine
   */
  const initialize = useCallback(async () => {
    if (isInitialized || !videoRef?.current) return;

    try {
      console.log('[useARFilters] Initializing...');

      // Create canvas element
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
      canvas.style.position = 'absolute';
      canvas.style.top = '0';
      canvas.style.left = '0';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.pointerEvents = 'none';
      canvas.style.zIndex = '10';
      canvas.style.backgroundColor = 'transparent'; // CRITICAL: Ensure transparent background
      canvas.id = 'ar-filter-canvas';
      canvasRef.current = canvas;

      console.log('[useARFilters] Canvas created:', {
        width: canvas.width,
        height: canvas.height,
        style: canvas.style.cssText
      });

      // Create AR engine
      const engine = new ARFilterEngine();
      await engine.initialize(videoRef.current, canvas);
      engineRef.current = engine;

      // Initialize basic filters
      const glassesFilter = new GlassesFilter();
      engine.addFilter(glassesFilter);
      filtersRef.current.set('glasses', glassesFilter);

      // Initialize advanced filters
      const cyberpunkHUD = new CyberpunkHUD();
      const animeFace = new AnimeFace();
      const magicAura = new MagicAura();

      engine.addFilter(cyberpunkHUD);
      engine.addFilter(animeFace);
      engine.addFilter(magicAura);

      filtersRef.current.set('cyberpunk-hud', cyberpunkHUD);
      filtersRef.current.set('anime-face', animeFace);
      filtersRef.current.set('magic-aura', magicAura);

      // Initialize kept Snapchat-style filters
      const devilHorns = new DevilHorns();
      const sunglasses = new Sunglasses();
      const catEars = new CatEars();
      const goldenCrown = new GoldenCrown();

      engine.addFilter(devilHorns);
      engine.addFilter(sunglasses);
      engine.addFilter(catEars);
      engine.addFilter(goldenCrown);

      filtersRef.current.set('devil-horns', devilHorns);
      filtersRef.current.set('sunglasses', sunglasses);
      filtersRef.current.set('cat-ears', catEars);
      filtersRef.current.set('golden-crown', goldenCrown);

      // Initialize new professional filters
      const glowingAura = new GlowingAura();
      const heartEyes = new HeartEyes();
      const smoothSkin = new SmoothSkin();
      const pixelatedFace = new PixelatedFace();
      const gemstoneFace = new GemstoneFace();
      const neonOutline = new NeonOutline();
      const dogFace = new DogFace();
      const butterflyCrown = new ButterflyCrown();
      const colorSplash = new ColorSplash();
      const sparkleEyes = new SparkleEyes();
      const faceZoom = new FaceZoom();
      const softFocus = new SoftFocus();

      engine.addFilter(glowingAura);
      engine.addFilter(heartEyes);
      engine.addFilter(smoothSkin);
      engine.addFilter(pixelatedFace);
      engine.addFilter(gemstoneFace);
      engine.addFilter(neonOutline);
      engine.addFilter(dogFace);
      engine.addFilter(butterflyCrown);
      engine.addFilter(colorSplash);
      engine.addFilter(sparkleEyes);
      engine.addFilter(faceZoom);
      engine.addFilter(softFocus);

      filtersRef.current.set('glowing-aura', glowingAura);
      filtersRef.current.set('heart-eyes', heartEyes);
      filtersRef.current.set('smooth-skin', smoothSkin);
      filtersRef.current.set('pixelated-face', pixelatedFace);
      filtersRef.current.set('gemstone-face', gemstoneFace);
      filtersRef.current.set('neon-outline', neonOutline);
      filtersRef.current.set('dog-face', dogFace);
      filtersRef.current.set('butterfly-crown', butterflyCrown);
      filtersRef.current.set('color-splash', colorSplash);
      filtersRef.current.set('sparkle-eyes', sparkleEyes);
      filtersRef.current.set('face-zoom', faceZoom);
      filtersRef.current.set('soft-focus', softFocus);

      // Initialize debug filter
      const blendshapeDebug = new BlendshapeDebugFilter();
      engine.addFilter(blendshapeDebug);
      filtersRef.current.set('blendshape-debug', blendshapeDebug);

      // Set available filters
      setAvailableFilters([
        // Debug filter (first for easy access)
        { id: 'blendshape-debug', name: 'Blendshape Debug', icon: '🎭', description: 'Show blendshape values (testing)' },
        // Basic filters
        { id: 'glasses', name: 'Glasses', icon: '🕶️', description: '3D glasses' },
        // Advanced filters
        { id: 'cyberpunk-hud', name: 'Cyberpunk HUD', icon: '🤖', description: 'Futuristic HUD overlay' },
        { id: 'anime-face', name: 'Anime Face', icon: '👁️', description: 'Kawaii anime transformation' },
        { id: 'magic-aura', name: 'Magic Aura', icon: '🦋', description: 'Mystical butterfly aura' },
        // Kept Snapchat-style filters
        { id: 'devil-horns', name: 'Devil Horns', icon: '😈', description: 'Devilish curved horns' },
        { id: 'sunglasses', name: 'Sunglasses', icon: '🕶️', description: 'Cool aviator shades' },
        { id: 'cat-ears', name: 'Cat Ears', icon: '🐱', description: 'Cute cat ears & whiskers' },
        { id: 'golden-crown', name: 'Crown', icon: '👑', description: 'Royal golden crown' },
        // New professional filters
        { id: 'glowing-aura', name: 'Glowing Aura', icon: '✨', description: 'Soft colorful glow' },
        { id: 'heart-eyes', name: 'Heart Eyes', icon: '💕', description: 'Animated hearts over eyes' },
        { id: 'smooth-skin', name: 'Smooth Skin', icon: '✨', description: 'Beauty filter with skin smoothing' },
        { id: 'pixelated-face', name: 'Pixelated', icon: '🟦', description: 'Retro pixel effect' },
        { id: 'gemstone-face', name: 'Gemstone', icon: '💎', description: 'Crystal face with sparkles' },
        { id: 'neon-outline', name: 'Neon Outline', icon: '⚡', description: 'Bright neon edge glow' },
        { id: 'dog-face', name: 'Dog Face', icon: '🐶', description: 'Cute dog ears and nose' },
        { id: 'butterfly-crown', name: 'Butterfly Crown', icon: '🦋', description: 'Animated butterflies around head' },
        { id: 'color-splash', name: 'Color Splash', icon: '🌈', description: 'Rainbow color burst' },
        { id: 'sparkle-eyes', name: 'Sparkle Eyes', icon: '✨👁️', description: 'Twinkling star eyes' },
        { id: 'face-zoom', name: 'Face Zoom', icon: '🔍', description: 'Dynamic zoom distortion' },
        { id: 'soft-focus', name: 'Soft Focus', icon: '🌸', description: 'Dreamy blur effect' }
      ]);

      setIsInitialized(true);
      console.log('[useARFilters] Initialized successfully');
      
      // Auto-start AR engine
      console.log('[useARFilters] Auto-starting AR engine...');
      engine.start();
      setIsRunning(true);
      
      // Start face detection check
      checkFaceIntervalRef.current = setInterval(() => {
        if (engineRef.current) {
          setFaceDetected(engineRef.current.isFaceDetected());
        }
      }, 500);
    } catch (err) {
      console.error('[useARFilters] Initialization error:', err);
      setError(err.message);
    }
  }, [videoRef, isInitialized]);

  /**
   * Start AR processing
   */
  const start = useCallback(() => {
    if (!engineRef.current || isRunning) return;

    console.log('[useARFilters] Starting...');
    engineRef.current.start();
    setIsRunning(true);

    // Start face detection check
    checkFaceIntervalRef.current = setInterval(() => {
      if (engineRef.current) {
        setFaceDetected(engineRef.current.isFaceDetected());
      }
    }, 500);
  }, [isRunning]);

  /**
   * Stop AR processing
   */
  const stop = useCallback(() => {
    if (!engineRef.current || !isRunning) return;

    console.log('[useARFilters] Stopping...');
    engineRef.current.stop();
    setIsRunning(false);

    // Stop face detection check
    if (checkFaceIntervalRef.current) {
      clearInterval(checkFaceIntervalRef.current);
      checkFaceIntervalRef.current = null;
    }

    setFaceDetected(false);
  }, [isRunning]);

  /**
   * Select and enable filter
   */
  const selectFilter = useCallback((filterId) => {
    if (!engineRef.current) return;

    console.log('[useARFilters] Selecting filter:', filterId);

    // Disable current filter
    if (activeFilter) {
      engineRef.current.disableFilter(activeFilter);
    }

    // Enable new filter
    if (filterId) {
      engineRef.current.enableFilter(filterId);
      setActiveFilter(filterId);
    } else {
      setActiveFilter(null);
    }
  }, [activeFilter]);

  /**
   * Get AR canvas element
   */
  const getCanvas = useCallback(() => {
    return canvasRef.current;
  }, []);

  /**
   * Get canvas stream for video calls
   */
  const getCanvasStream = useCallback((frameRate = 30) => {
    if (!engineRef.current) return null;
    return engineRef.current.getCanvasStream(frameRate);
  }, []);

  /**
   * Capture snapshot with AR filters
   */
  const captureSnapshot = useCallback(async () => {
    if (!engineRef.current) {
      throw new Error('AR engine not initialized');
    }
    return await engineRef.current.captureSnapshot();
  }, []);

  /**
   * Resize canvas
   */
  const resize = useCallback((width, height) => {
    if (engineRef.current) {
      engineRef.current.resize(width, height);
    }
    if (canvasRef.current) {
      canvasRef.current.width = width;
      canvasRef.current.height = height;
    }
  }, []);

  /**
   * Initialize when video is ready
   */
  useEffect(() => {
    if (videoRef?.current && videoRef.current.readyState >= 2) {
      initialize();
    }
  }, [videoRef, initialize]);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      console.log('[useARFilters] Cleaning up...');

      if (checkFaceIntervalRef.current) {
        clearInterval(checkFaceIntervalRef.current);
      }

      if (engineRef.current) {
        engineRef.current.destroy();
        engineRef.current = null;
      }

      if (canvasRef.current) {
        canvasRef.current.remove();
        canvasRef.current = null;
      }

      filtersRef.current.clear();
    };
  }, []);

  return {
    isInitialized,
    isRunning,
    activeFilter,
    availableFilters,
    faceDetected,
    error,
    initialize,
    start,
    stop,
    selectFilter,
    getCanvas,
    getCanvasStream,
    captureSnapshot,
    resize
  };
};

export default useARFilters;
