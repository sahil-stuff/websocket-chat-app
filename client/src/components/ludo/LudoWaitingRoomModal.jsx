import React from 'react';
import toast from 'react-hot-toast';
import { useLudoStore } from '../../store/ludoStore';
import ludoSocketService from '../../services/ludoSocketService';

const COLOR_STYLES = {
  RED: 'bg-red-500 text-white border-red-600',
  GREEN: 'bg-emerald-500 text-white border-emerald-600',
  YELLOW: 'bg-amber-500 text-white border-amber-600',
  BLUE: 'bg-blue-500 text-white border-blue-600'
};

export const LudoWaitingRoomModal = ({ currentUserId }) => {
  const gameId = useLudoStore((state) => state.gameId);
  const status = useLudoStore((state) => state.status);
  const maxPlayers = useLudoStore((state) => state.maxPlayers) || 4;
  const players = useLudoStore((state) => state.players) || [];

  if (status !== 'WAITING') return null;

  const myPlayer = players.find((p) => p.userId === currentUserId) || players[0];
  const isHost = myPlayer?.isHost === true;
  const canStart = isHost && players.length >= 2;

  const handleCopyCode = async () => {
    if (!gameId) return;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(gameId);
        toast.success('Game ID copied to clipboard!');
      } else {
        toast.info(`Game ID: ${gameId}`);
      }
    } catch {
      toast.info(`Game ID: ${gameId}`);
    }
  };

  const handleStartGame = () => {
    if (canStart && gameId) {
      ludoSocketService.startGame({ gameId });
    }
  };

  const handleLeaveLobby = () => {
    if (gameId) {
      ludoSocketService.leaveGame({ gameId });
    }
  };

  const emptySlotsCount = Math.max(0, maxPlayers - players.length);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" data-testid="ludo-waiting-modal">
      <div className="w-full max-w-md backdrop-blur-xl bg-slate-900/90 border border-white/20 rounded-2xl p-6 shadow-2xl text-white">
        
        {/* Header */}
        <div className="text-center mb-6">
          <h2 className="text-2xl font-extrabold tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-amber-200">
            Ludo Waiting Room
          </h2>
          <p className="text-xs text-slate-400 mt-1">Waiting for players to join (2–{maxPlayers} Players)</p>
        </div>

        {/* Game ID Copy Box */}
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3 mb-6 flex items-center justify-between">
          <div className="overflow-hidden mr-2">
            <span className="text-xs text-slate-400 block uppercase font-semibold">Game Code</span>
            <span className="text-sm font-mono font-bold text-amber-300 truncate block">{gameId || 'Generating...'}</span>
          </div>
          <button
            data-testid="copy-code-btn"
            onClick={handleCopyCode}
            className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 rounded-lg text-xs font-semibold transition-all"
          >
            Copy
          </button>
        </div>

        {/* Joined Players List */}
        <div className="space-y-3 mb-6">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
            Players Joined ({players.length}/{maxPlayers})
          </span>
          
          {players.map((player, idx) => (
            <div
              key={`player-slot-${player.userId || idx}`}
              data-testid={`player-slot-${idx}`}
              className="flex items-center justify-between p-3 bg-slate-800/60 border border-slate-700/60 rounded-xl"
            >
              <div className="flex items-center space-x-3">
                <span className={`w-3.5 h-3.5 rounded-full border ${COLOR_STYLES[player.color] || 'bg-slate-500'}`} />
                <span className="text-sm font-semibold text-slate-200">
                  {player.userId === currentUserId ? 'You' : `Player (${player.color})`}
                </span>
              </div>
              
              <div className="flex items-center space-x-2">
                {player.isHost && (
                  <span className="px-2 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-md text-[10px] font-bold uppercase" data-testid="host-badge">
                    Host
                  </span>
                )}
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" title="Connected" />
              </div>
            </div>
          ))}

          {/* Vacant Display Placeholders */}
          {Array.from({ length: emptySlotsCount }).map((_, idx) => (
            <div
              key={`vacant-slot-${idx}`}
              className="flex items-center justify-between p-3 bg-slate-800/20 border border-dashed border-slate-700/40 rounded-xl text-slate-500"
            >
              <span className="text-xs font-medium italic">Waiting for player...</span>
            </div>
          ))}
        </div>

        {/* Action Controls */}
        <div className="flex items-center justify-between space-x-3">
          <button
            data-testid="leave-lobby-btn"
            onClick={handleLeaveLobby}
            className="flex-1 py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold border border-slate-700 transition-all"
          >
            Leave Lobby
          </button>

          {isHost ? (
            <button
              data-testid="start-game-btn"
              onClick={handleStartGame}
              disabled={!canStart}
              className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition-all shadow-lg ${
                canStart
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white shadow-emerald-900/40'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
              }`}
            >
              Start Game
            </button>
          ) : (
            <div className="flex-1 text-center py-2.5 text-xs text-amber-300/80 font-medium italic">
              Waiting for host...
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default LudoWaitingRoomModal;
