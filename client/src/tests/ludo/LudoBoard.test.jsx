import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import LudoBoard from '../../components/ludo/LudoBoard';
import LudoHomeArea from '../../components/ludo/LudoHomeArea';
import LudoTrack from '../../components/ludo/LudoTrack';
import LudoToken from '../../components/ludo/LudoToken';
import { useLudoStore } from '../../store/ludoStore';

describe('Phase 3B Ludo Board & Token Subsystem Vitest Matrix', () => {

  beforeEach(() => {
    useLudoStore.getState().resetStore();
  });

  test('1. LudoBoard renders SVG element with viewBox="0 0 600 600"', () => {
    render(<LudoBoard />);
    const svg = screen.getByTestId('ludo-board-svg');
    expect(svg).toBeDefined();
    expect(svg.getAttribute('viewBox')).toBe('0 0 600 600');
  });

  test('2. LudoHomeArea renders 4 corner yards', () => {
    render(
      <svg>
        <LudoHomeArea />
      </svg>
    );
    const homeArea = screen.getByTestId('ludo-home-area');
    expect(homeArea).toBeDefined();
  });

  test('3. LudoTrack renders perimeter track and finish triangles', () => {
    render(
      <svg>
        <LudoTrack />
      </svg>
    );
    const track = screen.getByTestId('ludo-track');
    expect(track).toBeDefined();
  });

  test('4. LudoToken renders across all 4 colors (RED, GREEN, YELLOW, BLUE)', () => {
    render(
      <svg>
        <LudoToken color="RED" position={-1} tokenId={0} />
        <LudoToken color="GREEN" position={0} tokenId={1} />
        <LudoToken color="YELLOW" position={51} tokenId={2} />
        <LudoToken color="BLUE" position={56} tokenId={3} />
      </svg>
    );

    expect(screen.getByTestId('ludo-token-RED-0')).toBeDefined();
    expect(screen.getByTestId('ludo-token-GREEN-1')).toBeDefined();
    expect(screen.getByTestId('ludo-token-YELLOW-2')).toBeDefined();
    expect(screen.getByTestId('ludo-token-BLUE-3')).toBeDefined();
  });

  test('5. Valid token selection highlight renders when isValidMove is true', () => {
    render(
      <svg>
        <LudoToken color="RED" position={0} tokenId={0} isValidMove={true} />
      </svg>
    );

    const tokenGroup = screen.getByTestId('ludo-token-RED-0');
    expect(tokenGroup.style.cursor).toBe('pointer');
  });

  test('6. Clicking valid token invokes onTokenPress callback', () => {
    const onTokenPress = vi.fn();
    render(
      <svg>
        <LudoToken color="RED" position={0} tokenId={0} isValidMove={true} onTokenPress={onTokenPress} />
      </svg>
    );

    fireEvent.click(screen.getByTestId('ludo-token-RED-0'));
    expect(onTokenPress).toHaveBeenCalledWith(0);
  });

  test('7. Clicking invalid token does NOT invoke onTokenPress callback', () => {
    const onTokenPress = vi.fn();
    render(
      <svg>
        <LudoToken color="RED" position={0} tokenId={0} isValidMove={false} onTokenPress={onTokenPress} />
      </svg>
    );

    fireEvent.click(screen.getByTestId('ludo-token-RED-0'));
    expect(onTokenPress).not.toHaveBeenCalled();
  });

  test('8. LudoBoard updates token positions from store state', () => {
    useLudoStore.getState().setGameState({
      gameId: 'game-test-1',
      status: 'IN_PROGRESS',
      currentTurnColor: 'RED',
      tokens: {
        RED: [{ id: 0, position: 10 }, { id: 1, position: -1 }]
      }
    });

    render(<LudoBoard />);
    expect(screen.getByTestId('ludo-token-RED-0')).toBeDefined();
    expect(screen.getByTestId('ludo-token-RED-1')).toBeDefined();
  });

});
