/**
 * ReactionsPanel Component
 * 
 * Quick emoji reactions for voice channels
 * 
 * @module components/voice/ReactionsPanel
 */

import { useState } from 'react';

const QUICK_REACTIONS = [
  { emoji: '👍', label: 'Thumbs Up' },
  { emoji: '❤️', label: 'Heart' },
  { emoji: '😂', label: 'Laugh' },
  { emoji: '👏', label: 'Clap' },
  { emoji: '🎉', label: 'Celebrate' },
  { emoji: '🤔', label: 'Thinking' },
  { emoji: '👀', label: 'Eyes' },
  { emoji: '🔥', label: 'Fire' }
];

const ReactionsPanel = ({ onReaction, className = '' }) => {
  const [showPanel, setShowPanel] = useState(false);
  const [floatingEmojis, setFloatingEmojis] = useState([]);

  const handleReaction = (emoji) => {
    // Add floating emoji animation
    const id = Date.now();
    setFloatingEmojis(prev => [...prev, { id, emoji }]);
    
    // Remove after animation
    setTimeout(() => {
      setFloatingEmojis(prev => prev.filter(e => e.id !== id));
    }, 3000);

    // Emit reaction
    onReaction(emoji);
  };

  return (
    <div className={`relative ${className}`}>
      {/* Floating Emojis */}
      <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 pointer-events-none">
        {floatingEmojis.map(({ id, emoji }) => (
          <div
            key={id}
            className="absolute bottom-0 left-0 text-4xl animate-float-up"
            style={{
              animation: 'floatUp 3s ease-out forwards',
              left: `${Math.random() * 40 - 20}px`
            }}
          >
            {emoji}
          </div>
        ))}
      </div>

      {/* Reactions Panel */}
      {showPanel && (
        <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 bg-black/90 backdrop-blur-md rounded-xl p-2 shadow-2xl border border-white/10">
          <div className="grid grid-cols-4 gap-2">
            {QUICK_REACTIONS.map(({ emoji, label }) => (
              <button
                key={emoji}
                onClick={() => handleReaction(emoji)}
                className="p-2 hover:bg-white/10 rounded-lg transition-colors text-2xl"
                title={label}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Toggle Button */}
      <button
        onClick={() => setShowPanel(!showPanel)}
        className={`
          p-2.5 sm:p-3 rounded-lg backdrop-blur-md transition-all transform hover:scale-105 border
          ${showPanel
            ? 'bg-pink-500/90 hover:bg-pink-600 border-pink-400/50 shadow-lg shadow-pink-500/30'
            : 'bg-white/10 hover:bg-white/20 border-white/20'
          }
        `}
        title="Reactions"
      >
        <span className="text-lg sm:text-xl">😊</span>
      </button>

      <style jsx>{`
        @keyframes floatUp {
          0% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
          100% {
            opacity: 0;
            transform: translateY(-100px) scale(1.5);
          }
        }
        .animate-float-up {
          animation: floatUp 3s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default ReactionsPanel;
