import React from 'react';
import { useLudoStore } from '../../store/ludoStore';
import LudoDice from './LudoDice';

const COLOR_CONFIG = {
  RED: { bg: 'bg-red-500/10', border: 'border-red-500/40', text: 'text-red-400', badge: 'bg-red-500' },
  GREEN: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/40', text: 'text-emerald-400', badge: 'bg-emerald-500' },
  YELLOW: { bg: 'bg-amber-500/10', border: 'border-amber-500/40', text: 'text-amber-400', badge: 'bg-amber-500' },
  BLUE: { bg: 'bg-blue-500/10', border: 'border-blue-500/40', text: 'text-blue-400', badge: 'bg-blue-500' }
};

export const LudoPlayerPanel = ({ currentUserId }) => {
  const players = useLudoStore((state) => state.players) || [];
  const currentTurnColor = useLudoStore((state) => state.currentTurnColor);
  const status = useLudoStore((state) => state.status);

  if (players.length === 0) return null;

  return (
    <div className="w-full max-w-2xl mx-auto p-4 bg-slate-900/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-xl" data-testid="ludo-player-panel">
      {/* 2 to 4 Players Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
        {players.map((player) => {
          const config = COLOR_CONFIG[player.color] || COLOR_CONFIG.RED;
          const isTurn = status === 'IN_PROGRESS' && currentTurnColor === player.color;
          const isYou = player.userId === currentUserId;

          return (
            <div
              key={`panel-player-${player.userId}`}
              data-testid={`player-card-${player.color.toLowerCase()}`}
              className={`p-3 rounded-xl border transition-all flex flex-col justify-between ${config.bg} ${
                isTurn ? `${config.border} ring-2 ring-amber-400/80 shadow-lg scale-105` : 'border-slate-800 opacity-80'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <span className={`w-3 h-3 rounded-full ${config.badge}`} />
                  <span className={`text-xs font-bold ${config.text}`}>
                    {player.color}
                  </span>
                </div>
                {player.isHost && (
                  <span className="px-1.5 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded text-[9px] font-bold uppercase" data-testid="host-badge">
                    Host
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-200 truncate">
                  {isYou ? 'You' : `Player (${player.color})`}
                </span>
                <span
                  className={`w-2 h-2 rounded-full ${player.isConnected !== false ? 'bg-emerald-400' : 'bg-red-500'}`}
                  title={player.isConnected !== false ? 'Connected' : 'Disconnected'}
                  data-testid="connection-indicator"
                />
              </div>

              {isTurn && (
                <div className="mt-2 text-[10px] font-bold text-amber-300 uppercase tracking-wider text-center" data-testid="active-turn-indicator">
                  Active Turn
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Embedded Dice Controls */}
      {status === 'IN_PROGRESS' && (
        <div className="pt-2 border-t border-slate-800 flex justify-center">
          <LudoDice currentUserId={currentUserId} />
        </div>
      )}
    </div>
  );
};

export default LudoPlayerPanel;
