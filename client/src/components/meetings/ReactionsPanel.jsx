/**
 * ReactionsPanel Component
 * 
 * Enhanced emoji reactions for rooms
 * Shows floating animations when reactions are sent
 */

import { useState } from 'react';
import PropTypes from 'prop-types';
import { FaceSmileIcon } from '@heroicons/react/24/solid';
import GlassPanel from './GlassPanel';

const REACTIONS = [
  { emoji: '👍', label: 'Thumbs Up' },
  { emoji: '❤️', label: 'Love' },
  { emoji: '😂', label: 'Laugh' },
  { emoji: '🎉', label: 'Celebrate' },
  { emoji: '👏', label: 'Clap' },
  { emoji: '🔥', label: 'Fire' },
  { emoji: '💯', label: 'Perfect' },
  { emoji: '🤔', label: 'Thinking' },
];

const ReactionsPanel = ({ onReaction }) => {
  const [showPanel, setShowPanel] = useState(false);

  const handleReaction = (emoji) => {
    onReaction(emoji);
    setShowPanel(false);
  };

  return (
    <div className="relative">
      {/* Reactions Button */}
      <button
        onClick={() => setShowPanel(!showPanel)}
        className={`p-2.5 sm:p-3 rounded-lg backdrop-blur-md transition-all transform hover:scale-105 border ${
          showPanel
            ? 'bg-[#4913ec]/90 hover:bg-[#4913ec] border-[#4913ec]/50 shadow-lg shadow-[#4913ec]/30'
            : 'bg-white/10 hover:bg-white/20 border-white/20'
        }`}
        title="Reactions"
      >
        <FaceSmileIcon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
      </button>

      {/* Reactions Panel */}
      {showPanel && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setShowPanel(false)}
          />

          {/* Panel */}
          <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 z-50">
            <GlassPanel className="p-3">
              <div className="grid grid-cols-4 gap-2">
                {REACTIONS.map((reaction) => (
                  <button
                    key={reaction.emoji}
                    onClick={() => handleReaction(reaction.emoji)}
                    className="w-12 h-12 flex items-center justify-center text-2xl hover:bg-white/20 rounded-lg transition-all transform hover:scale-125"
                    title={reaction.label}
                  >
                    {reaction.emoji}
                  </button>
                ))}
              </div>
            </GlassPanel>
          </div>
        </>
      )}
    </div>
  );
};

ReactionsPanel.propTypes = {
  onReaction: PropTypes.func.isRequired,
};

export default ReactionsPanel;
