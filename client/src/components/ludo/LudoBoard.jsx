import React from 'react';
import { useLudoStore } from '../../store/ludoStore';
import { BOARD_SIZE, COLORS } from '../../utils/ludoBoardCoords';
import LudoHomeArea from './LudoHomeArea';
import LudoTrack from './LudoTrack';
import LudoToken from './LudoToken';

/**
 * Main SVG Ludo Board Component
 * Renders standard browser inline SVG canvas (600x600 viewBox), home yards, track, and tokens.
 */
export const LudoBoard = React.memo(({ onTokenPress: externalOnTokenPress }) => {
  const tokens = useLudoStore((state) => state.tokens);
  const currentTurnColor = useLudoStore((state) => state.currentTurnColor);
  const validMoves = useLudoStore((state) => state.validMoves);
  const gameId = useLudoStore((state) => state.gameId);

  const handleTokenPress = (tokenId) => {
    if (typeof externalOnTokenPress === 'function') {
      externalOnTokenPress(tokenId);
    }
  };

  return (
    <div className="w-full max-w-[600px] aspect-square mx-auto p-2 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 shadow-2xl">
      <svg
        data-testid="ludo-board-svg"
        viewBox={`0 0 ${BOARD_SIZE} ${BOARD_SIZE}`}
        className="w-full h-full rounded-xl bg-white select-none"
      >
        {/* 1. Corner Home Yards */}
        <LudoHomeArea />

        {/* 2. Perimeter Track & Finish Area */}
        <LudoTrack />

        {/* 3. Player Tokens */}
        {COLORS.map((color) => {
          const playerTokens = tokens[color] || [
            { id: 0, position: -1 },
            { id: 1, position: -1 },
            { id: 2, position: -1 },
            { id: 3, position: -1 }
          ];

          const isCurrentTurnColor = color === currentTurnColor;

          return playerTokens.map((token) => {
            const isValidMove = isCurrentTurnColor && validMoves.includes(token.id);

            return (
              <LudoToken
                key={`token-${color}-${token.id}`}
                color={color}
                position={token.position}
                tokenId={token.id}
                isValidMove={isValidMove}
                onTokenPress={handleTokenPress}
              />
            );
          });
        })}
      </svg>
    </div>
  );
});

LudoBoard.displayName = 'LudoBoard';
export default LudoBoard;
