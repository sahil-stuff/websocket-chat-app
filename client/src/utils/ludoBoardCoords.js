/**
 * Ludo Board Coordinate Mapping & Geometry Utility
 * 
 * Maps Phase 1 engine coordinates to SVG grid (600x600 viewBox).
 * Grid dimensions: 15 x 15 cells (each cell is 40 x 40 units).
 * 
 * Phase 1 Coordinate System:
 * - -1     : POSITION_BASE (Inside player's home yard)
 * - 0      : Starting tile on perimeter track (START_TILES[color])
 * - 0..50  : Relative player progress on perimeter track (51 tiles total)
 * - 51..55 : Relative steps inside color Home Stretch (5 tiles)
 * - 56     : POSITION_HOME (Finish Tile in center)
 */

export const BOARD_SIZE = 600;
export const GRID_COUNT = 15;
export const CELL_SIZE = BOARD_SIZE / GRID_COUNT; // 40 units

export const START_TILES = {
  RED: 0,
  GREEN: 13,
  YELLOW: 26,
  BLUE: 39
};

export const COLORS = ['RED', 'GREEN', 'YELLOW', 'BLUE'];

/**
 * 52 Perimeter Track Grid Coordinates (Col 0..14, Row 0..14)
 * Clockwise progression starting at RED Start Tile (Col 1, Row 6)
 */
const TRACK_GRID_COORDS = [
  /* 0..5: RED Arm going Right */
  { col: 1, row: 6 },  // 0 (RED Start)
  { col: 2, row: 6 },  // 1
  { col: 3, row: 6 },  // 2
  { col: 4, row: 6 },  // 3
  { col: 5, row: 6 },  // 4
  { col: 6, row: 5 },  // 5

  /* 6..11: GREEN Arm going Up */
  { col: 6, row: 4 },  // 6
  { col: 6, row: 3 },  // 7
  { col: 6, row: 2 },  // 8 (Safe Star)
  { col: 6, row: 1 },  // 9
  { col: 6, row: 0 },  // 10
  { col: 7, row: 0 },  // 11

  /* 12..17: GREEN Arm going Down */
  { col: 8, row: 0 },  // 12
  { col: 8, row: 1 },  // 13 (GREEN Start)
  { col: 8, row: 2 },  // 14
  { col: 8, row: 3 },  // 15
  { col: 8, row: 4 },  // 16
  { col: 8, row: 5 },  // 17

  /* 18..23: YELLOW Arm going Right */
  { col: 9, row: 6 },  // 18
  { col: 10, row: 6 }, // 19
  { col: 11, row: 6 }, // 20 (Safe Star)
  { col: 12, row: 6 }, // 21
  { col: 13, row: 6 }, // 22
  { col: 14, row: 6 }, // 23

  /* 24..29: YELLOW Arm going Left */
  { col: 14, row: 7 }, // 24
  { col: 14, row: 8 }, // 25
  { col: 13, row: 8 }, // 26 (YELLOW Start)
  { col: 12, row: 8 }, // 27
  { col: 11, row: 8 }, // 28
  { col: 10, row: 8 }, // 29

  /* 30..35: BLUE Arm going Down */
  { col: 9, row: 8 },  // 30
  { col: 8, row: 9 },  // 31
  { col: 8, row: 10 }, // 32
  { col: 8, row: 11 }, // 33 (Safe Star)
  { col: 8, row: 12 }, // 34
  { col: 8, row: 13 }, // 35

  /* 36..41: BLUE Arm going Up */
  { col: 8, row: 14 }, // 36
  { col: 7, row: 14 }, // 37
  { col: 6, row: 14 }, // 38
  { col: 6, row: 13 }, // 39 (BLUE Start)
  { col: 6, row: 12 }, // 40
  { col: 6, row: 11 }, // 41

  /* 42..47: RED Arm going Left */
  { col: 6, row: 10 }, // 42
  { col: 6, row: 9 },  // 43
  { col: 5, row: 8 },  // 44
  { col: 4, row: 8 },  // 45
  { col: 3, row: 8 },  // 46
  { col: 2, row: 8 },  // 47 (Safe Star)

  /* 48..51: Returning to RED Start */
  { col: 1, row: 8 },  // 48
  { col: 0, row: 8 },  // 49
  { col: 0, row: 7 },  // 50
  { col: 0, row: 6 }   // 51
];

/**
 * 4 Home Stretch Paths (51..55)
 */
const HOME_STRETCH_COORDS = {
  RED: [
    { col: 1, row: 7 },
    { col: 2, row: 7 },
    { col: 3, row: 7 },
    { col: 4, row: 7 },
    { col: 5, row: 7 }
  ],
  GREEN: [
    { col: 7, row: 1 },
    { col: 7, row: 2 },
    { col: 7, row: 3 },
    { col: 7, row: 4 },
    { col: 7, row: 5 }
  ],
  YELLOW: [
    { col: 13, row: 7 },
    { col: 12, row: 7 },
    { col: 11, row: 7 },
    { col: 10, row: 7 },
    { col: 9, row: 7 }
  ],
  BLUE: [
    { col: 7, row: 13 },
    { col: 7, row: 12 },
    { col: 7, row: 11 },
    { col: 7, row: 10 },
    { col: 7, row: 9 }
  ]
};

/**
 * Finish Tiles (56) in Center Triangle
 */
const FINISH_COORDS = {
  RED: { col: 6, row: 7 },
  GREEN: { col: 7, row: 6 },
  YELLOW: { col: 8, row: 7 },
  BLUE: { col: 7, row: 8 }
};

/**
 * Player Base Circle Locations (Position -1) for tokens 0..3
 */
const BASE_TOKEN_COORDS = {
  RED: [
    { col: 1.5, row: 10.5 },
    { col: 3.5, row: 10.5 },
    { col: 1.5, row: 12.5 },
    { col: 3.5, row: 12.5 }
  ],
  GREEN: [
    { col: 1.5, row: 1.5 },
    { col: 3.5, row: 1.5 },
    { col: 1.5, row: 3.5 },
    { col: 3.5, row: 3.5 }
  ],
  YELLOW: [
    { col: 10.5, row: 1.5 },
    { col: 12.5, row: 1.5 },
    { col: 10.5, row: 3.5 },
    { col: 12.5, row: 3.5 }
  ],
  BLUE: [
    { col: 10.5, row: 10.5 },
    { col: 12.5, row: 10.5 },
    { col: 10.5, row: 12.5 },
    { col: 12.5, row: 12.5 }
  ]
};

/**
 * Convert relative position (-1, 0..56) to SVG pixel center coordinates { x, y }
 * 
 * @param {string} color - 'RED' | 'GREEN' | 'YELLOW' | 'BLUE'
 * @param {number} relativePos - Relative progress (-1 to 56)
 * @param {number} tokenId - Token ID (0..3)
 * @returns {{ x: number, y: number }} SVG Center Coordinates
 */
export function getTokenSVGCoordinates(color, relativePos, tokenId = 0) {
  // 1. Position Base (-1)
  if (relativePos === -1) {
    const baseCoord = BASE_TOKEN_COORDS[color]?.[tokenId] || BASE_TOKEN_COORDS[color][0];
    return {
      x: (baseCoord.col + 0.5) * CELL_SIZE,
      y: (baseCoord.row + 0.5) * CELL_SIZE
    };
  }

  // 2. Position Finish (56)
  if (relativePos >= 56) {
    const finishCoord = FINISH_COORDS[color];
    return {
      x: (finishCoord.col + 0.5) * CELL_SIZE,
      y: (finishCoord.row + 0.5) * CELL_SIZE
    };
  }

  // 3. Home Stretch (51..55)
  if (relativePos >= 51) {
    const stretchIndex = relativePos - 51;
    const stretchCoord = HOME_STRETCH_COORDS[color][stretchIndex];
    return {
      x: (stretchCoord.col + 0.5) * CELL_SIZE,
      y: (stretchCoord.row + 0.5) * CELL_SIZE
    };
  }

  // 4. Main Track (0..50)
  const startTile = START_TILES[color] || 0;
  const globalTileIndex = (startTile + relativePos) % 52;
  const trackCoord = TRACK_GRID_COORDS[globalTileIndex];

  return {
    x: (trackCoord.col + 0.5) * CELL_SIZE,
    y: (trackCoord.row + 0.5) * CELL_SIZE
  };
}

export default {
  BOARD_SIZE,
  GRID_COUNT,
  CELL_SIZE,
  START_TILES,
  COLORS,
  getTokenSVGCoordinates
};
