import React from 'react';
import { useLudoStore } from '../../store/ludoStore';
import ludoSocketService from '../../services/ludoSocketService';

/**
 * Render 2D SVG Dots for Dice Faces 1..6
 */
const renderDiceDots = (value) => {
  const dots = [];
  const cx = { L: 20, C: 40, R: 60 };
  const cy = { T: 20, M: 40, B: 60 };

  if (value === 1) {
    dots.push({ x: cx.C, y: cy.M });
  } else if (value === 2) {
    dots.push({ x: cx.L, y: cy.T }, { x: cx.R, y: cy.B });
  } else if (value === 3) {
    dots.push({ x: cx.L, y: cy.T }, { x: cx.C, y: cy.M }, { x: cx.R, y: cy.B });
  } else if (value === 4) {
    dots.push({ x: cx.L, y: cy.T }, { x: cx.R, y: cy.T }, { x: cx.L, y: cy.B }, { x: cx.R, y: cy.B });
  } else if (value === 5) {
    dots.push({ x: cx.L, y: cy.T }, { x: cx.R, y: cy.T }, { x: cx.C, y: cy.M }, { x: cx.L, y: cy.B }, { x: cx.R, y: cy.B });
  } else if (value === 6) {
    dots.push({ x: cx.L, y: cy.T }, { x: cx.R, y: cy.T }, { x: cx.L, y: cy.M }, { x: cx.R, y: cy.M }, { x: cx.L, y: cy.B }, { x: cx.R, y: cy.B });
  }

  return dots.map((dot, idx) => (
    <circle key={`dice-dot-${idx}`} cx={dot.x} cy={dot.y} r={6} fill="#1E293B" />
  ));
};

export const LudoDice = ({ currentUserId }) => {
  const gameId = useLudoStore((state) => state.gameId);
  const status = useLudoStore((state) => state.status);
  const currentTurnColor = useLudoStore((state) => state.currentTurnColor);
  const diceState = useLudoStore((state) => state.diceState) || {};
  const isRolling = useLudoStore((state) => state.isRolling);
  const players = useLudoStore((state) => state.players) || [];

  const myPlayer = players.find((p) => p.userId === currentUserId) || players[0];
  const isMyTurn = myPlayer && currentTurnColor === myPlayer.color;
  const isEligible = status === 'IN_PROGRESS' && isMyTurn && (!diceState.hasRolled || diceState.canRollAgain);

  const handleRollClick = () => {
    if (isEligible && !isRolling && gameId) {
      ludoSocketService.rollDice({ gameId });
    }
  };

  return (
    <div className="flex flex-col items-center justify-center p-2" data-testid="ludo-dice-container">
      <button
        data-testid="roll-dice-btn"
        onClick={handleRollClick}
        disabled={!isEligible || isRolling}
        className={`relative w-20 h-20 rounded-2xl bg-white border-4 border-slate-300 shadow-xl transition-all flex items-center justify-center ${
          isRolling ? 'animate-spin cursor-wait' : ''
        } ${
          isEligible && !isRolling
            ? 'hover:scale-105 active:scale-95 cursor-pointer ring-4 ring-amber-400/60 shadow-amber-400/20'
            : 'opacity-70 cursor-not-allowed border-slate-400'
        }`}
      >
        <svg viewBox="0 0 80 80" className="w-full h-full p-2">
          <rect x={2} y={2} width={76} height={76} rx={12} fill="#F8FAFC" stroke="#E2E8F0" strokeWidth={2} />
          {diceState.value ? renderDiceDots(diceState.value) : (
            <text x={40} y={48} fontSize={24} fontWeight="bold" fill="#94A3B8" textAnchor="middle">?</text>
          )}
        </svg>
      </button>

      {/* Turn & Status Message */}
      <div className="mt-2 text-center">
        {isEligible ? (
          <span className="text-xs font-extrabold text-amber-400 animate-pulse uppercase tracking-wider block">
            {diceState.canRollAgain ? 'Roll Again! (Six!)' : 'Your Turn - Roll!'}
          </span>
        ) : isMyTurn && diceState.hasRolled ? (
          <span className="text-xs font-semibold text-slate-400 block">Move a token</span>
        ) : (
          <span className="text-xs font-medium text-slate-500 block">Waiting for turn...</span>
        )}
      </div>
    </div>
  );
};

export default LudoDice;
