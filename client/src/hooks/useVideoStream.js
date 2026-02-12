/**
 * useVideoStream Hook
 * 
 * Manages video stream capture and device selection
 * 
 * @module hooks/useVideoStream
 */

import { useState, useEffect, useRef, useCallback } from 'react';

const useVideoStream = (initialDeviceId = null) => {
  const [videoStream, setVideoStream] = useState(null);
  const [isVideoEnabled, setIsVideoEnabled] = useState(false);
  const [videoDevices, setVideoDevices] = useState([]);
  const [selectedVideoDevice, setSelectedVideoDevice] = useState(initialDeviceId);
  const [error, setError] = useState(null);
  const streamRef = useRef(null);

  // Get available video devices
  const getVideoDevices = useCallback(async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cameras = devices.filter(d => d.kind === 'videoinput');
      setVideoDevices(cameras);
      
      if (cameras.length > 0 && !selectedVideoDevice) {
        setSelectedVideoDevice(cameras[0].deviceId);
      }
    } catch (err) {
      console.error('Error getting video devices:', err);
      setError('Failed to get video devices');
    }
  }, [selectedVideoDevice]);

  // Start video stream
  const startVideo = useCallback(async (deviceId = selectedVideoDevice) => {
    try {
      setError(null);
      
      const constraints = {
        video: {
          deviceId: deviceId ? { exact: deviceId } : undefined,
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30 }
        }
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      setVideoStream(stream);
      setIsVideoEnabled(true);
      
      return stream;
    } catch (err) {
      console.error('Error starting video:', err);
      setError('Failed to start video');
      setIsVideoEnabled(false);
      throw err;
    }
  }, [selectedVideoDevice]);

  // Stop video stream
  const stopVideo = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setVideoStream(null);
    setIsVideoEnabled(false);
  }, []);

  // Toggle video on/off
  const toggleVideo = useCallback(async () => {
    if (isVideoEnabled) {
      stopVideo();
    } else {
      await startVideo();
    }
  }, [isVideoEnabled, startVideo, stopVideo]);

  // Switch video device
  const switchVideoDevice = useCallback(async (deviceId) => {
    stopVideo();
    setSelectedVideoDevice(deviceId);
    if (isVideoEnabled) {
      await startVideo(deviceId);
    }
  }, [isVideoEnabled, startVideo, stopVideo]);

  // Get video devices on mount
  useEffect(() => {
    getVideoDevices();
  }, [getVideoDevices]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopVideo();
    };
  }, [stopVideo]);

  return {
    videoStream,
    isVideoEnabled,
    videoDevices,
    selectedVideoDevice,
    error,
    startVideo,
    stopVideo,
    toggleVideo,
    switchVideoDevice,
    getVideoDevices
  };
};

export default useVideoStream;
