import { useState, useEffect } from 'react';
import { LockClosedIcon, LockOpenIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import api from '../../../services/api';

/**
 * LocationLockButton - Toggle to lock/unlock location updates
 * Useful for testing with multiple accounts on same device
 */
export default function LocationLockButton({ className = '' }) {
  const [isLocked, setIsLocked] = useState(false);
  const [loading, setLoading] = useState(false);

  // Check lock status on mount
  useEffect(() => {
    checkLockStatus();
  }, []);

  const checkLockStatus = async () => {
    try {
      const response = await api.get('/location/status');
      if (response.data?.isLocked) {
        setIsLocked(true);
      }
    } catch (error) {
      // Ignore error, assume unlocked
    }
  };

  const toggleLock = async () => {
    setLoading(true);
    try {
      if (isLocked) {
        // Unlock
        await api.post('/location/unlock');
        setIsLocked(false);
        toast.success('Location unlocked - updates enabled', {
          icon: '🔓',
          duration: 2000
        });
      } else {
        // Lock
        await api.post('/location/lock', {
          reason: 'User locked via map controls'
        });
        setIsLocked(true);
        toast.success('Location locked - position fixed', {
          icon: '🔒',
          duration: 2000
        });
      }
    } catch (error) {
      console.error('Failed to toggle location lock:', error);
      toast.error('Failed to toggle location lock');
    } finally {
      setLoading(false);
    }
  };

  const glassmorphismStyle = {
    background: 'rgba(30, 30, 50, 0.85)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
  };

  return (
    <button
      onClick={toggleLock}
      disabled={loading}
      className={`w-12 h-12 rounded-full flex items-center justify-center hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      style={glassmorphismStyle}
      title={isLocked ? 'Location Locked (Click to unlock)' : 'Location Unlocked (Click to lock)'}
      aria-label={isLocked ? 'Unlock location' : 'Lock location'}
    >
      {loading ? (
        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      ) : isLocked ? (
        <LockClosedIcon className="w-5 h-5 text-yellow-400" />
      ) : (
        <LockOpenIcon className="w-5 h-5 text-white/80" />
      )}
    </button>
  );
}
