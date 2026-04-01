/**
 * WinnerModal - Celebration Modal for Tic-Tac-Toe Winner
 * Shows winner with animation
 */

import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import GlassModal from '../../../../components/ui/GlassModal';
import GalacticCelebration from './GalacticCelebration';

const WinnerModal = ({ isOpen, onClose, winner, winType, onPlayAgain }) => {
  const [confetti, setConfetti] = useState([]);
  const [showGalactic, setShowGalactic] = useState(false);
  const [hasShownGalactic, setHasShownGalactic] = useState(false);

  useEffect(() => {
    if (isOpen && winner !== 'draw') {
      // Only show galactic celebration once per win
      if (!hasShownGalactic) {
        console.log('[WinnerModal] Showing galactic celebration');
        setShowGalactic(true);
        setHasShownGalactic(true);
      }
      
      // Generate confetti particles
      const particles = [];
      for (let i = 0; i < 50; i++) {
        particles.push({
          id: i,
          left: Math.random() * 100,
          delay: Math.random() * 0.5,
          duration: 2 + Math.random() * 2
        });
      }
      setConfetti(particles);
    } else if (!isOpen) {
      // Reset when modal closes
      setShowGalactic(false);
      setHasShownGalactic(false);
    }
  }, [isOpen, winner, hasShownGalactic]);

  const handleGalacticComplete = () => {
    console.log('[WinnerModal] Galactic celebration complete');
    setShowGalactic(false);
  };

  const getWinnerMessage = () => {
    if (winner === 'draw') {
      return {
        title: "It's a Draw!",
        message: "Well played! The game ended in a tie.",
        emoji: '🤝',
        color: 'text-yellow-400'
      };
    }
    
    // Check if winner is color-based (contains "Team")
    if (winner && winner.includes('Team')) {
      // Extract emoji from winner string (first character)
      const winnerEmoji = winner.split(' ')[0];
      const colorName = winner.split(' ')[1]; // e.g., "Red"
      
      return {
        title: `${winner} Wins!`,
        message: `Congratulations! ${winner} won by ${winType}!`,
        emoji: winnerEmoji,
        color: 'text-white' // Use white for all colors
      };
    }
    
    // Fallback to X/O
    return {
      title: `${winner} Wins!`,
      message: `Congratulations! ${winner} won by ${winType}!`,
      emoji: winner === 'X' ? '❌' : '⭕',
      color: winner === 'X' ? 'text-blue-400' : 'text-red-400'
    };
  };

  const { title, message, emoji, color } = getWinnerMessage();

  // Show galactic celebration for 3 seconds
  if (showGalactic && winner !== 'draw') {
    return <GalacticCelebration winner={winner} onComplete={handleGalacticComplete} />;
  }

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={onClose}
      title=""
      size="md"
    >
      <div className="relative overflow-hidden">
        {/* Confetti Animation */}
        {winner !== 'draw' && confetti.map(particle => (
          <div
            key={particle.id}
            className="absolute w-2 h-2 bg-gradient-to-br from-yellow-400 to-pink-500 rounded-full animate-fall"
            style={{
              left: `${particle.left}%`,
              animationDelay: `${particle.delay}s`,
              animationDuration: `${particle.duration}s`
            }}
          />
        ))}

        {/* Winner Content */}
        <div className="text-center py-8 px-6">
          {/* Emoji */}
          <div className="text-8xl mb-6 animate-bounce">
            {emoji}
          </div>

          {/* Title */}
          <h2 className={`text-4xl font-bold mb-4 ${color}`}>
            {title}
          </h2>

          {/* Message */}
          <p className="text-lg text-slate-300 mb-8">
            {message}
          </p>

          {/* Buttons */}
          <div className="flex gap-4 justify-center">
            <button
              onClick={onPlayAgain}
              className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg font-semibold hover:from-blue-600 hover:to-purple-700 transition-all transform hover:scale-105"
            >
              Play Again
            </button>
            
            <button
              onClick={onClose}
              className="px-6 py-3 bg-slate-700 text-white rounded-lg font-semibold hover:bg-slate-600 transition-all"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes fall {
          0% {
            transform: translateY(-100vh) rotate(0deg);
            opacity: 1;
          }
          100% {
            transform: translateY(100vh) rotate(360deg);
            opacity: 0;
          }
        }
        
        .animate-fall {
          animation: fall linear infinite;
        }
      `}</style>
    </GlassModal>
  );
};

WinnerModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  winner: PropTypes.string,
  winType: PropTypes.string,
  onPlayAgain: PropTypes.func.isRequired
};

export default WinnerModal;
