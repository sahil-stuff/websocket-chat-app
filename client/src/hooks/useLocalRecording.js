import { useState, useRef, useCallback } from 'react';
import toast from 'react-hot-toast';

const useLocalRecording = () => {
  const [isRecordingLocally, setIsRecordingLocally] = useState(false);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  const startLocalRecording = useCallback(async () => {
    try {
      // Capture the screen with audio
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: 'browser' },
        audio: true
      });

      const options = { mimeType: 'video/webm; codecs=vp9' };
      const mediaRecorder = new MediaRecorder(stream, options);

      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        document.body.appendChild(a);
        a.style = 'display: none';
        a.href = url;
        a.download = `Meeting_Recording_${new Date().toISOString().split('T')[0]}.webm`;
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        setIsRecordingLocally(false);
        toast.success('Recording saved to your device', { icon: '💾' });
      };

      // Stop recording if user stops sharing via browser UI
      stream.getVideoTracks()[0].onended = () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      };

      mediaRecorder.start();
      setIsRecordingLocally(true);
      toast.success('Local recording started', { icon: '🔴' });
    } catch (err) {
      console.error('Error starting local recording:', err);
      toast.error('Failed to start recording');
      setIsRecordingLocally(false);
    }
  }, []);

  const stopLocalRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  }, []);

  return {
    isRecordingLocally,
    startLocalRecording,
    stopLocalRecording
  };
};

export default useLocalRecording;
