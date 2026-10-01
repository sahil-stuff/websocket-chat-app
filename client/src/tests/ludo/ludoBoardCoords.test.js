import { describe, test, expect } from 'vitest';
import { getTokenSVGCoordinates, START_TILES, BOARD_SIZE, CELL_SIZE } from '../../utils/ludoBoardCoords';

describe('Phase 3A ludoBoardCoords Coordinate Mapping Tests', () => {

  test('1. Board constants are properly defined', () => {
    expect(BOARD_SIZE).toBe(600);
    expect(CELL_SIZE).toBe(40);
    expect(START_TILES.RED).toBe(0);
    expect(START_TILES.GREEN).toBe(13);
    expect(START_TILES.YELLOW).toBe(26);
    expect(START_TILES.BLUE).toBe(39);
  });

  test('2. Position Base (-1) calculates valid yard coordinates for all colors', () => {
    const redBaseCoord = getTokenSVGCoordinates('RED', -1, 0);
    expect(redBaseCoord.x).toBeGreaterThan(0);
    expect(redBaseCoord.y).toBeGreaterThan(0);
    expect(redBaseCoord.x).toBeLessThan(300); // Red is Bottom-Left or Top-Left
    expect(redBaseCoord.y).toBeGreaterThan(300);

    const greenBaseCoord = getTokenSVGCoordinates('GREEN', -1, 0);
    expect(greenBaseCoord.x).toBeLessThan(300); // Green Top-Left
    expect(greenBaseCoord.y).toBeLessThan(300);

    const yellowBaseCoord = getTokenSVGCoordinates('YELLOW', -1, 0);
    expect(yellowBaseCoord.x).toBeGreaterThan(300); // Yellow Top-Right
    expect(yellowBaseCoord.y).toBeLessThan(300);

    const blueBaseCoord = getTokenSVGCoordinates('BLUE', -1, 0);
    expect(blueBaseCoord.x).toBeGreaterThan(300); // Blue Bottom-Right
    expect(blueBaseCoord.y).toBeGreaterThan(300);
  });

  test('3. Start tile positions (relative 0) map to color starting cells', () => {
    const redStart = getTokenSVGCoordinates('RED', 0);
    expect(redStart.x).toBe((1 + 0.5) * CELL_SIZE);
    expect(redStart.y).toBe((6 + 0.5) * CELL_SIZE);

    const greenStart = getTokenSVGCoordinates('GREEN', 0);
    expect(greenStart.x).toBe((8 + 0.5) * CELL_SIZE);
    expect(greenStart.y).toBe((1 + 0.5) * CELL_SIZE);
  });

  test('4. Home Stretch positions (51..55) map to color stretch paths', () => {
    const redStretch1 = getTokenSVGCoordinates('RED', 51);
    expect(redStretch1.x).toBe((1 + 0.5) * CELL_SIZE);
    expect(redStretch1.y).toBe((7 + 0.5) * CELL_SIZE);

    const greenStretch1 = getTokenSVGCoordinates('GREEN', 51);
    expect(greenStretch1.x).toBe((7 + 0.5) * CELL_SIZE);
    expect(greenStretch1.y).toBe((1 + 0.5) * CELL_SIZE);
  });

  test('5. Finish position (56) maps to central finish triangle', () => {
    const redFinish = getTokenSVGCoordinates('RED', 56);
    expect(redFinish.x).toBe((6 + 0.5) * CELL_SIZE);
    expect(redFinish.y).toBe((7 + 0.5) * CELL_SIZE);
  });

});
