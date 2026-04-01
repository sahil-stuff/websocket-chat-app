import { useEffect, useState } from 'react';

/**
 * LoadingScreen - Animated loading screen with progress
 */
function LoadingScreen({ progress = 0, message = 'Loading...' }) {
  const [dots, setDots] = useState('');

  useEffect(() => {
    const interval = setInterval(() => {
      setDots(prev => prev.length >= 3 ? '' : prev + '.');
    }, 500);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center z-50">
      <div className="text-center space-y-6">
        {/* Logo/Icon */}
        <div className="w-20 h-20 mx-auto">
          <div className="w-full h-full rounded-full border-4 border-blue-500/30 border-t-blue-500 animate-spin" />
        </div>

        {/* Message */}
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-white">
            {message}{dots}
          </h2>
          
          {/* Progress bar */}
          {progress > 0 && (
            <div className="w-64 h-2 bg-white/10 rounded-full overflow-hidden mx-auto">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}

          {progress > 0 && (
            <p className="text-sm text-white/60 font-mono">{progress}%</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default LoadingScreen;
