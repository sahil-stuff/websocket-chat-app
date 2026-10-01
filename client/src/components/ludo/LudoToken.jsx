import React from 'react';
import { getTokenSVGCoordinates } from '../../utils/ludoBoardCoords';

/**
 * Presentational SVG Ludo Token Sub-Component
 * Renders individual token circles at exact SVG coordinates.
 */

const TOKEN_COLORS = {
  RED: { fill: '#EF4444', stroke: '#991B1B', text: '#FFFFFF' },
  GREEN: { fill: '#10B981', stroke: '#065F46', text: '#FFFFFF' },
  YELLOW: { fill: '#F59E0B', stroke: '#92400E', text: '#FFFFFF' },
  BLUE: { fill: '#3B82F6', stroke: '#1E40AF', text: '#FFFFFF' }
};

export const LudoToken = React.memo(({
  color = 'RED',
  position = -1,
  tokenId = 0,
  isValidMove = false,
  onTokenPress
}) => {
  const coords = getTokenSVGCoordinates(color, position, tokenId);
  const colorStyle = TOKEN_COLORS[color] || TOKEN_COLORS.RED;

  const handleClick = (e) => {
    e.stopPropagation();
    if (isValidMove && typeof onTokenPress === 'function') {
      onTokenPress(tokenId);
    }
  };

  return (
    <g
      data-testid={`ludo-token-${color}-${tokenId}`}
      onClick={handleClick}
      style={{ cursor: isValidMove ? 'pointer' : 'default' }}
    >
      {/* Selection Halo / Pulse Ring for Valid Moves */}
      {isValidMove && (
        <circle
          cx={coords.x}
          cy={coords.y}
          r={20}
          fill="none"
          stroke="#FBBF24"
          strokeWidth={4}
          opacity={0.8}
        >
          <animate
            attributeName="r"
            values="16;22;16"
            dur="1.2s"
            repeatCount="indefinite"
          />
          <animate
            attributeName="opacity"
            values="0.9;0.3;0.9"
            dur="1.2s"
            repeatCount="indefinite"
          />
        </circle>
      )}

      {/* Main Token Body */}
      <circle
        cx={coords.x}
        cy={coords.y}
        r={14}
        fill={colorStyle.fill}
        stroke={colorStyle.stroke}
        strokeWidth={3}
        style={{
          transition: 'all 0.3s ease-out'
        }}
      />

      {/* Inner Highlight Ring */}
      <circle
        cx={coords.x}
        cy={coords.y}
        r={9}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={1.5}
        opacity={0.7}
      />

      {/* Token ID Label */}
      <text
        x={coords.x}
        y={coords.y + 4}
        fill={colorStyle.text}
        fontSize="11"
        fontWeight="bold"
        textAnchor="middle"
        pointerEvents="none"
      >
        {tokenId + 1}
      </text>
    </g>
  );
});

LudoToken.displayName = 'LudoToken';
export default LudoToken;
