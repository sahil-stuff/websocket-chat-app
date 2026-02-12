/**
 * ConnectionQualityIndicator Component
 * 
 * Shows network connection quality with 4-bar indicator
 * 
 * @module components/voice/ConnectionQualityIndicator
 */

import { useState, useEffect } from 'react';

const ConnectionQualityIndicator = ({ 
  quality = 'good', // 'excellent', 'good', 'fair', 'poor'
  showLabel = false,
  className = ''
}) => {
  const [bars, setBars] = useState(4);
  const [color, setColor] = useState('text-green-500');

  useEffect(() => {
    switch (quality) {
      case 'excellent':
        setBars(4);
        setColor('text-green-500');
        break;
      case 'good':
        setBars(3);
        setColor('text-green-400');
        break;
      case 'fair':
        setBars(2);
        setColor('text-yellow-500');
        break;
      case 'poor':
        setBars(1);
        setColor('text-red-500');
        break;
      default:
        setBars(4);
        setColor('text-green-500');
    }
  }, [quality]);

  return (
    <div className={`flex items-center space-x-1 ${className}`}>
      {/* Signal Bars */}
      <div className="flex items-end space-x-0.5">
        {[1, 2, 3, 4].map((bar) => (
          <div
            key={bar}
            className={`w-1 rounded-sm transition-all ${
              bar <= bars ? color : 'text-gray-600'
            }`}
            style={{
              height: `${bar * 3}px`,
              backgroundColor: 'currentColor'
            }}
          />
        ))}
      </div>

      {/* Label */}
      {showLabel && (
        <span className={`text-xs font-medium ${color}`}>
          {quality.charAt(0).toUpperCase() + quality.slice(1)}
        </span>
      )}
    </div>
  );
};

export default ConnectionQualityIndicator;
