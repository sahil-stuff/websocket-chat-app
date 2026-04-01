/**
 * ARCamera Component
 * Wrapper component that manages video + AR canvas overlay
 */

import { useEffect, useRef, useState } from 'react';
import useARFilters from '../../hooks/useARFilters';
import FilterSelector from './FilterSelector';

export default function ARCamera({ 
  videoStream, 
  onFilteredStreamReady,
  showFilterSelector = true,
  className = ''
}) {
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const [videoReady, setVideoReady] = useState(false);

  const {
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
    resize
  } = useARFilters(videoRef);

  // Set up video stream
  useEffect(() => {
    if (videoRef.current && videoStream) {
      videoRef.current.srcObject = videoStream;
      videoRef.current.onloadedmetadata = () => {
        videoRef.current.play();
        setVideoReady(true);
      };
    }
  }, [videoStream]);

  // Initialize AR when video is ready
  useEffect(() => {
    if (videoReady && !isInitialized) {
      initialize();
    }
  }, [videoReady, isInitialized, initialize]);

  // Start AR processing when initialized
  useEffect(() => {
    if (isInitialized && !isRunning) {
      start();
    }
  }, [isInitialized, isRunning, start]);

  // Append AR canvas to container
  useEffect(() => {
    if (isInitialized && containerRef.current) {
      const canvas = getCanvas();
      if (canvas && !containerRef.current.contains(canvas)) {
        containerRef.current.appendChild(canvas);
      }
    }
  }, [isInitialized, getCanvas]);

  // Provide filtered stream to parent
  useEffect(() => {
    if (isRunning && activeFilter && onFilteredStreamReady) {
      const stream = getCanvasStream(30);
      if (stream) {
        onFilteredStreamReady(stream);
      }
    }
  }, [isRunning, activeFilter, getCanvasStream, onFilteredStreamReady]);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      if (videoRef.current && isInitialized) {
        resize(videoRef.current.videoWidth, videoRef.current.videoHeight);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isInitialized, resize]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return (
    <div className={`relative ${className}`}>
      {/* Video container with AR overlay */}
      <div ref={containerRef} className="relative w-full h-full">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
        />
        {/* AR canvas will be appended here */}
      </div>

      {/* Face detection indicator */}
      {isRunning && (
        <div className="absolute top-4 left-4 flex items-center gap-2 bg-black/50 backdrop-blur-sm px-3 py-2 rounded-full">
          <div className={`w-2 h-2 rounded-full ${faceDetected ? 'bg-green-500' : 'bg-red-500'}`} />
          <span className="text-white text-xs">
            {faceDetected ? 'Face detected' : 'No face detected'}
          </span>
        </div>
      )}

      {/* Error display */}
      {error && (
        <div className="absolute top-4 right-4 bg-red-500/90 backdrop-blur-sm px-4 py-2 rounded-lg">
          <p className="text-white text-sm">{error}</p>
        </div>
      )}

      {/* Filter selector */}
      {showFilterSelector && isInitialized && (
        <div className="absolute bottom-4 left-0 right-0 px-4">
          <FilterSelector
            filters={availableFilters}
            activeFilter={activeFilter}
            onSelectFilter={selectFilter}
          />
        </div>
      )}

      {/* Loading indicator */}
      {!isInitialized && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50">
          <div className="text-center">
            <span className="material-symbols-outlined text-white text-4xl animate-spin">refresh</span>
            <p className="text-white text-sm mt-2">Initializing AR...</p>
          </div>
        </div>
      )}
    </div>
  );
}
