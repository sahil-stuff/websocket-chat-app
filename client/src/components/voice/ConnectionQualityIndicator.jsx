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
  size = 'md', // 'sm', 'md', 'lg'
  className = ''
}) => {
  const [bars, setBars] = useState(4);
  const [color, setColor] = useState('text-green-500');

  // Size configurations
  const sizeConfig = {
    sm: { barWidth: 'w-0.5', spacing: 'space-x-0.5', heights: [2, 4, 6, 8] },
    md: { barWidth: 'w-1', spacing: 'space-x-0.5', heights: [3, 6, 9, 12] },
    lg: { barWidth: 'w-1.5', spacing: 'space-x-1', heights: [4, 8, 12, 16] }
  };

  const config = sizeConfig[size] || sizeConfig.md;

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
      <div className={`flex items-end ${config.spacing}`}>
        {[1, 2, 3, 4].map((bar) => (
          <div
            key={bar}
            className={`${config.barWidth} rounded-sm transition-all ${
              bar <= bars ? color : 'text-gray-600'
            }`}
            style={{
              height: `${config.heights[bar - 1]}px`,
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
