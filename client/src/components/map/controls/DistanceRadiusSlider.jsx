import { useState, useEffect } from 'react';

/**
 * Distance Radius Slider
 * Allows users to control search radius (1km - 100km)
 */
function DistanceRadiusSlider({ value, onChange, min = 1000, max = 100000 }) {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    setDisplayValue(value);
  }, [value]);

  const handleChange = (e) => {
    const newValue = parseInt(e.target.value);
    setDisplayValue(newValue);
  };

  const handleChangeEnd = () => {
    onChange(displayValue);
  };

  const formatDistance = (meters) => {
    return meters >= 1000 ? `${(meters / 1000).toFixed(0)} km` : `${meters} m`;
  };

  return (
    <div className="bg-white/10 backdrop-blur-md rounded-lg p-3 shadow-lg">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-white">Search Radius</span>
        <span className="text-sm font-bold text-white">{formatDistance(displayValue)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={1000}
        value={displayValue}
        onChange={handleChange}
        onMouseUp={handleChangeEnd}
        onTouchEnd={handleChangeEnd}
        className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer slider"
        style={{
          background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${((displayValue - min) / (max - min)) * 100}%, rgba(255,255,255,0.2) ${((displayValue - min) / (max - min)) * 100}%, rgba(255,255,255,0.2) 100%)`
        }}
      />
      <div className="flex justify-between text-xs text-white/60 mt-1">
        <span>{formatDistance(min)}</span>
        <span>{formatDistance(max)}</span>
      </div>
    </div>
  );
}

export default DistanceRadiusSlider;
