/**
 * HandRaiseButton Component
 * 
 * Button to raise/lower hand in voice channel
 * 
 * @module components/voice/HandRaiseButton
 */

import { useState } from 'react';

const HandRaiseButton = ({ isHandRaised, onToggle, disabled = false }) => {
  const [isAnimating, setIsAnimating] = useState(false);

  const handleClick = () => {
    setIsAnimating(true);
    onToggle();
    setTimeout(() => setIsAnimating(false), 600);
  };

  return (
    <button
      onClick={handleClick}
      disabled={disabled}
      className={`
        relative p-2.5 sm:p-3 rounded-lg backdrop-blur-md font-semibold transition-all transform hover:scale-105 border
        ${isHandRaised
          ? 'bg-yellow-500/90 hover:bg-yellow-600 border-yellow-400/50 text-white shadow-lg shadow-yellow-500/30'
          : 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
        }
        ${isAnimating ? 'animate-bounce' : ''}
        disabled:opacity-50 disabled:cursor-not-allowed
      `}
      title={isHandRaised ? 'Lower Hand' : 'Raise Hand'}
    >
      <span className="text-xl sm:text-2xl">
        {isHandRaised ? '✋' : '🖐️'}
      </span>
      
      {isHandRaised && (
        <span className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-400 rounded-full animate-ping" />
      )}
    </button>
  );
};

export default HandRaiseButton;
