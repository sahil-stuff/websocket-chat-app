/**
 * useVideoEffects Hook
 * 
 * React hook for managing video effects (background blur, virtual backgrounds, AR filters)
 * 
 * @module hooks/useVideoEffects
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import VideoProcessor from '../services/videoEffects/VideoProcessor';
import BackgroundBlur from '../services/videoEffects/BackgroundBlur';

const useVideoEffects = (inputStream) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [outputStream, setOutputStream] = useState(null);
  const [activeEffects, setActiveEffects] = useState([]);
  const [error, setError] = useState(null);
  
  const processorRef = useRef(null);
  const effectsRef = useRef({});

  /**
   * Initialize video processor
   */
  useEffect(() => {
    if (!inputStream) return;

    const initProcessor = async () => {
      try {
        console.log('[useVideoEffects] Initializing processor...');
        
        const processor = new VideoProcessor();
        const stream = await processor.initialize(inputStream);
        
        processorRef.current = processor;
        setOutputStream(stream);
        setIsProcessing(true);
        
        console.log('[useVideoEffects] Processor initialized');
      } catch (err) {
        console.error('[useVideoEffects] Initialization error:', err);
        setError(err.message);
      }
    };

    initProcessor();

    // Cleanup
    return () => {
      if (processorRef.current) {
        processorRef.current.destroy();
        processorRef.current = null;
      }
      setIsProcessing(false);
      setOutputStream(null);
    };
  }, [inputStream]);

  /**
   * Enable background blur
   */
  const enableBackgroundBlur = useCallback(async (intensity = 10) => {
    if (!processorRef.current) {
      console.error('[useVideoEffects] Processor not initialized');
      return;
    }

    try {
      console.log('[useVideoEffects] Enabling background blur...');

      // Create blur effect if not exists
      if (!effectsRef.current['background-blur']) {
        const blurEffect = new BackgroundBlur({ intensity });
        await blurEffect.initialize();
        effectsRef.current['background-blur'] = blurEffect;
        processorRef.current.addEffect(blurEffect);
      }

      // Enable effect
      const blurEffect = effectsRef.current['background-blur'];
      blurEffect.enable();
      blurEffect.setIntensity(intensity);

      setActiveEffects(prev => {
        if (!prev.includes('background-blur')) {
          return [...prev, 'background-blur'];
        }
        return prev;
      });

      console.log('[useVideoEffects] Background blur enabled');
    } catch (err) {
      console.error('[useVideoEffects] Error enabling blur:', err);
      setError(err.message);
    }
  }, []);

  /**
   * Disable background blur
   */
  const disableBackgroundBlur = useCallback(() => {
    if (!processorRef.current) return;

    console.log('[useVideoEffects] Disabling background blur...');

    const blurEffect = effectsRef.current['background-blur'];
    if (blurEffect) {
      blurEffect.disable();
      setActiveEffects(prev => prev.filter(id => id !== 'background-blur'));
    }

    console.log('[useVideoEffects] Background blur disabled');
  }, []);

  /**
   * Update blur intensity
   */
  const setBlurIntensity = useCallback((intensity) => {
    const blurEffect = effectsRef.current['background-blur'];
    if (blurEffect) {
      blurEffect.setIntensity(intensity);
    }
  }, []);

  /**
   * Check if effect is active
   */
  const isEffectActive = useCallback((effectId) => {
    return activeEffects.includes(effectId);
  }, [activeEffects]);

  return {
    isProcessing,
    outputStream,
    activeEffects,
    error,
    enableBackgroundBlur,
    disableBackgroundBlur,
    setBlurIntensity,
    isEffectActive
  };
};

export default useVideoEffects;
