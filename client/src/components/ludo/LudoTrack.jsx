import React from 'react';
import { CELL_SIZE } from '../../utils/ludoBoardCoords';

/**
 * SVG Ludo Track Sub-Component
 * Renders 52 perimeter tiles, 4 home stretches, safe star tiles, and central finish triangles.
 */

const HOME_COLORS = {
  RED: '#EF4444',
  GREEN: '#10B981',
  YELLOW: '#F59E0B',
  BLUE: '#3B82F6'
};

// 52 Perimeter Cell Grid Coordinates
const TRACK_CELLS = [
  { col: 1, row: 6, isStart: true, color: 'RED' },
  { col: 2, row: 6 }, { col: 3, row: 6 }, { col: 4, row: 6 }, { col: 5, row: 6 },
  { col: 6, row: 5 }, { col: 6, row: 4 }, { col: 6, row: 3 },
  { col: 6, row: 2, isSafe: true },
  { col: 6, row: 1 }, { col: 6, row: 0 }, { col: 7, row: 0 },
  { col: 8, row: 0 },
  { col: 8, row: 1, isStart: true, color: 'GREEN' },
  { col: 8, row: 2 }, { col: 8, row: 3 }, { col: 8, row: 4 }, { col: 8, row: 5 },
  { col: 9, row: 6 }, { col: 10, row: 6 },
  { col: 11, row: 6, isSafe: true },
  { col: 12, row: 6 }, { col: 13, row: 6 }, { col: 14, row: 6 },
  { col: 14, row: 7 }, { col: 14, row: 8 },
  { col: 13, row: 8, isStart: true, color: 'YELLOW' },
  { col: 12, row: 8 }, { col: 11, row: 8 }, { col: 10, row: 8 }, { col: 9, row: 8 },
  { col: 8, row: 9 }, { col: 8, row: 10 }, { col: 8, row: 11 },
  { col: 8, row: 12, isSafe: true },
  { col: 8, row: 13 }, { col: 8, row: 14 }, { col: 7, row: 14 },
  { col: 6, row: 14 },
  { col: 6, row: 13, isStart: true, color: 'BLUE' },
  { col: 6, row: 12 }, { col: 6, row: 11 }, { col: 6, row: 10 }, { col: 6, row: 9 },
  { col: 5, row: 8 }, { col: 4, row: 8 }, { col: 3, row: 8 },
  { col: 2, row: 8, isSafe: true },
  { col: 1, row: 8 }, { col: 0, row: 8 }, { col: 0, row: 7 }, { col: 0, row: 6 }
];

const HOME_STRETCHES = {
  RED: [{ col: 1, row: 7 }, { col: 2, row: 7 }, { col: 3, row: 7 }, { col: 4, row: 7 }, { col: 5, row: 7 }],
  GREEN: [{ col: 7, row: 1 }, { col: 7, row: 2 }, { col: 7, row: 3 }, { col: 7, row: 4 }, { col: 7, row: 5 }],
  YELLOW: [{ col: 13, row: 7 }, { col: 12, row: 7 }, { col: 11, row: 7 }, { col: 10, row: 7 }, { col: 9, row: 7 }],
  BLUE: [{ col: 7, row: 13 }, { col: 7, row: 12 }, { col: 7, row: 11 }, { col: 7, row: 10 }, { col: 7, row: 9 }]
};

export const LudoTrack = React.memo(() => {
  return (
    <g data-testid="ludo-track">
      {/* 1. Outer Perimeter Track Grid Cells */}
      {TRACK_CELLS.map((cell, idx) => {
        const x = cell.col * CELL_SIZE;
        const y = cell.row * CELL_SIZE;
        let fill = '#FFFFFF';
        if (cell.isStart && cell.color) {
          fill = HOME_COLORS[cell.color];
        }

        return (
          <g key={`track-cell-${idx}`}>
            <rect
              x={x}
              y={y}
              width={CELL_SIZE}
              height={CELL_SIZE}
              fill={fill}
              stroke="#D1D5DB"
              strokeWidth={1}
            />
            {cell.isSafe && !cell.isStart && (
              <polygon
                points={`${x + 20},${y + 6} ${x + 24},${y + 16} ${x + 34},${y + 16} ${x + 26},${y + 22} ${x + 29},${y + 32} ${x + 20},${y + 26} ${x + 11},${y + 32} ${x + 14},${y + 22} ${x + 6},${y + 16} ${x + 16},${y + 16}`}
                fill="#FBBF24"
              />
            )}
          </g>
        );
      })}

      {/* 2. Color Home Stretches */}
      {Object.entries(HOME_STRETCHES).map(([color, stretch]) =>
        stretch.map((cell, idx) => (
          <rect
            key={`stretch-${color}-${idx}`}
            x={cell.col * CELL_SIZE}
            y={cell.row * CELL_SIZE}
            width={CELL_SIZE}
            height={CELL_SIZE}
            fill={HOME_COLORS[color]}
            stroke="#D1D5DB"
            strokeWidth={1}
            opacity={0.85}
          />
        ))
      )}

      {/* 3. Center Finish Triangles (Cols 6-8, Rows 6-8) */}
      <polygon
        points={`${6 * CELL_SIZE},${6 * CELL_SIZE} ${7.5 * CELL_SIZE},${7.5 * CELL_SIZE} ${6 * CELL_SIZE},${9 * CELL_SIZE}`}
        fill={HOME_COLORS.RED}
      />
      <polygon
        points={`${6 * CELL_SIZE},${6 * CELL_SIZE} ${7.5 * CELL_SIZE},${7.5 * CELL_SIZE} ${9 * CELL_SIZE},${6 * CELL_SIZE}`}
        fill={HOME_COLORS.GREEN}
      />
      <polygon
        points={`${9 * CELL_SIZE},${6 * CELL_SIZE} ${7.5 * CELL_SIZE},${7.5 * CELL_SIZE} ${9 * CELL_SIZE},${9 * CELL_SIZE}`}
        fill={HOME_COLORS.YELLOW}
      />
      <polygon
        points={`${6 * CELL_SIZE},${9 * CELL_SIZE} ${7.5 * CELL_SIZE},${7.5 * CELL_SIZE} ${9 * CELL_SIZE},${9 * CELL_SIZE}`}
        fill={HOME_COLORS.BLUE}
      />
    </g>
  );
});

LudoTrack.displayName = 'LudoTrack';
export default LudoTrack;
