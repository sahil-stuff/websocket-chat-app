import React from 'react';
import { CELL_SIZE } from '../../utils/ludoBoardCoords';

/**
 * SVG Ludo Home Area Sub-Component
 * Renders the 4 corner yards (Red, Green, Yellow, Blue) and base circles.
 */

const HOME_COLORS = {
  RED: '#EF4444',
  GREEN: '#10B981',
  YELLOW: '#F59E0B',
  BLUE: '#3B82F6'
};

const BASE_CIRCLE_CENTERS = {
  GREEN: [
    { cx: (1.5 + 0.5) * CELL_SIZE, cy: (1.5 + 0.5) * CELL_SIZE },
    { cx: (3.5 + 0.5) * CELL_SIZE, cy: (1.5 + 0.5) * CELL_SIZE },
    { cx: (1.5 + 0.5) * CELL_SIZE, cy: (3.5 + 0.5) * CELL_SIZE },
    { cx: (3.5 + 0.5) * CELL_SIZE, cy: (3.5 + 0.5) * CELL_SIZE }
  ],
  YELLOW: [
    { cx: (10.5 + 0.5) * CELL_SIZE, cy: (1.5 + 0.5) * CELL_SIZE },
    { cx: (12.5 + 0.5) * CELL_SIZE, cy: (1.5 + 0.5) * CELL_SIZE },
    { cx: (10.5 + 0.5) * CELL_SIZE, cy: (3.5 + 0.5) * CELL_SIZE },
    { cx: (12.5 + 0.5) * CELL_SIZE, cy: (3.5 + 0.5) * CELL_SIZE }
  ],
  RED: [
    { cx: (1.5 + 0.5) * CELL_SIZE, cy: (10.5 + 0.5) * CELL_SIZE },
    { cx: (3.5 + 0.5) * CELL_SIZE, cy: (10.5 + 0.5) * CELL_SIZE },
    { cx: (1.5 + 0.5) * CELL_SIZE, cy: (12.5 + 0.5) * CELL_SIZE },
    { cx: (3.5 + 0.5) * CELL_SIZE, cy: (12.5 + 0.5) * CELL_SIZE }
  ],
  BLUE: [
    { cx: (10.5 + 0.5) * CELL_SIZE, cy: (10.5 + 0.5) * CELL_SIZE },
    { cx: (12.5 + 0.5) * CELL_SIZE, cy: (10.5 + 0.5) * CELL_SIZE },
    { cx: (10.5 + 0.5) * CELL_SIZE, cy: (12.5 + 0.5) * CELL_SIZE },
    { cx: (12.5 + 0.5) * CELL_SIZE, cy: (12.5 + 0.5) * CELL_SIZE }
  ]
};

export const LudoHomeArea = React.memo(() => {
  return (
    <g data-testid="ludo-home-area">
      {/* 1. GREEN YARD (Top-Left 6x6) */}
      <rect x={0} y={0} width={6 * CELL_SIZE} height={6 * CELL_SIZE} fill={HOME_COLORS.GREEN} rx={8} />
      <rect x={CELL_SIZE} y={CELL_SIZE} width={4 * CELL_SIZE} height={4 * CELL_SIZE} fill="#FFFFFF" rx={6} />
      {BASE_CIRCLE_CENTERS.GREEN.map((circle, idx) => (
        <circle key={`green-base-${idx}`} cx={circle.cx} cy={circle.cy} r={16} fill={HOME_COLORS.GREEN} opacity={0.3} stroke={HOME_COLORS.GREEN} strokeWidth={2} />
      ))}

      {/* 2. YELLOW YARD (Top-Right 6x6) */}
      <rect x={9 * CELL_SIZE} y={0} width={6 * CELL_SIZE} height={6 * CELL_SIZE} fill={HOME_COLORS.YELLOW} rx={8} />
      <rect x={10 * CELL_SIZE} y={CELL_SIZE} width={4 * CELL_SIZE} height={4 * CELL_SIZE} fill="#FFFFFF" rx={6} />
      {BASE_CIRCLE_CENTERS.YELLOW.map((circle, idx) => (
        <circle key={`yellow-base-${idx}`} cx={circle.cx} cy={circle.cy} r={16} fill={HOME_COLORS.YELLOW} opacity={0.3} stroke={HOME_COLORS.YELLOW} strokeWidth={2} />
      ))}

      {/* 3. RED YARD (Bottom-Left 6x6) */}
      <rect x={0} y={9 * CELL_SIZE} width={6 * CELL_SIZE} height={6 * CELL_SIZE} fill={HOME_COLORS.RED} rx={8} />
      <rect x={CELL_SIZE} y={10 * CELL_SIZE} width={4 * CELL_SIZE} height={4 * CELL_SIZE} fill="#FFFFFF" rx={6} />
      {BASE_CIRCLE_CENTERS.RED.map((circle, idx) => (
        <circle key={`red-base-${idx}`} cx={circle.cx} cy={circle.cy} r={16} fill={HOME_COLORS.RED} opacity={0.3} stroke={HOME_COLORS.RED} strokeWidth={2} />
      ))}

      {/* 4. BLUE YARD (Bottom-Right 6x6) */}
      <rect x={9 * CELL_SIZE} y={9 * CELL_SIZE} width={6 * CELL_SIZE} height={6 * CELL_SIZE} fill={HOME_COLORS.BLUE} rx={8} />
      <rect x={10 * CELL_SIZE} y={10 * CELL_SIZE} width={4 * CELL_SIZE} height={4 * CELL_SIZE} fill="#FFFFFF" rx={6} />
      {BASE_CIRCLE_CENTERS.BLUE.map((circle, idx) => (
        <circle key={`blue-base-${idx}`} cx={circle.cx} cy={circle.cy} r={16} fill={HOME_COLORS.BLUE} opacity={0.3} stroke={HOME_COLORS.BLUE} strokeWidth={2} />
      ))}
    </g>
  );
});

LudoHomeArea.displayName = 'LudoHomeArea';
export default LudoHomeArea;
