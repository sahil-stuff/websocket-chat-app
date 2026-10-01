import React from 'react';
import { useLudoStore } from '../../store/ludoStore';
import ludoSocketService from '../../services/ludoSocketService';

export const LudoVictoryModal = ({ currentUserId }) => {
  const gameId = useLudoStore((state) => state.gameId);
  const status = useLudoStore((state) => state.status);
  const winner = useLudoStore((state) => state.winner);

  if (status !== 'COMPLETED' || !winner) return null;

  const isWinnerYou = winner.userId === currentUserId;

  const handleLeaveGame = () => {
    if (gameId) {
      ludoSocketService.leaveGame({ gameId });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md" data-testid="ludo-victory-modal">
      <div className="w-full max-w-sm backdrop-blur-xl bg-slate-900/95 border border-amber-500/40 rounded-2xl p-6 shadow-2xl text-center text-white">
        
        {/* Trophy Header */}
        <div className="w-16 h-16 mx-auto mb-4 bg-amber-500/20 border border-amber-500/50 rounded-full flex items-center justify-center text-amber-400">
          <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2a1 1 0 011 1v1.07A7.002 7.002 0 0119 11v1a3 3 0 01-3 3h-1v1.17A5.002 5.002 0 0111 21H9a1 1 0 010-2h2a3 3 0 003-3V15H8a3 3 0 01-3-3v-1a7.002 7.002 0 016-6.93V3a1 1 0 011-1z" />
          </svg>
        </div>

        <h2 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-amber-400 to-amber-200 uppercase tracking-wide mb-2">
          {isWinnerYou ? 'VICTORY!' : 'GAME OVER'}
        </h2>

        <p className="text-sm text-slate-300 mb-6">
          {isWinnerYou ? (
            <span className="font-bold text-emerald-400">Congratulations! You won the game!</span>
          ) : (
            <span>
              Winner: <strong data-testid="winner-user-id" className="text-amber-300">{winner.userId}</strong> (<span data-testid="winner-color" className="font-bold uppercase text-amber-400">{winner.color}</span>)
            </span>
          )}
        </p>

        <button
          data-testid="leave-game-btn"
          onClick={handleLeaveGame}
          className="w-full py-3 px-6 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-xl uppercase tracking-wider text-xs shadow-lg shadow-amber-900/30 transition-all"
        >
          Leave Game
        </button>

      </div>
    </div>
  );
};

export default LudoVictoryModal;
