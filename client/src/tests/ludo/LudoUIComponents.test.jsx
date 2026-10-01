import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import LudoWaitingRoomModal from '../../components/ludo/LudoWaitingRoomModal';
import LudoDice from '../../components/ludo/LudoDice';
import LudoPlayerPanel from '../../components/ludo/LudoPlayerPanel';
import LudoVictoryModal from '../../components/ludo/LudoVictoryModal';
import { useLudoStore } from '../../store/ludoStore';
import ludoSocketService from '../../services/ludoSocketService';

vi.mock('../../services/ludoSocketService', () => ({
  default: {
    startGame: vi.fn(),
    rollDice: vi.fn(),
    leaveGame: vi.fn()
  }
}));

describe('Phase 3C Ludo UI Primitives Vitest Matrix', () => {

  beforeEach(() => {
    useLudoStore.getState().resetStore();
    vi.clearAllMocks();
  });

  // A. WAITING ROOM MODAL TESTS
  describe('A. LudoWaitingRoomModal Tests', () => {

    test('1. Renders when status is WAITING', () => {
      useLudoStore.getState().setGameState({
        gameId: 'game-101',
        status: 'WAITING',
        players: [{ userId: 'u1', color: 'RED', isHost: true }]
      });

      render(<LudoWaitingRoomModal currentUserId="u1" />);
      expect(screen.getByTestId('ludo-waiting-modal')).toBeDefined();
    });

    test('2. Renders 2, 3, or 4 actual players accurately', () => {
      useLudoStore.getState().setGameState({
        gameId: 'game-102',
        status: 'WAITING',
        players: [
          { userId: 'u1', color: 'RED', isHost: true },
          { userId: 'u2', color: 'GREEN', isHost: false },
          { userId: 'u3', color: 'YELLOW', isHost: false }
        ]
      });

      render(<LudoWaitingRoomModal currentUserId="u1" />);
      expect(screen.getByTestId('player-slot-0')).toBeDefined();
      expect(screen.getByTestId('player-slot-1')).toBeDefined();
      expect(screen.getByTestId('player-slot-2')).toBeDefined();
      expect(screen.queryByTestId('player-slot-3')).toBeNull();
    });

    test('3. Host start enabled with >=2 players', () => {
      useLudoStore.getState().setGameState({
        gameId: 'game-103',
        status: 'WAITING',
        players: [
          { userId: 'u1', color: 'RED', isHost: true },
          { userId: 'u2', color: 'GREEN', isHost: false }
        ]
      });

      render(<LudoWaitingRoomModal currentUserId="u1" />);
      const startBtn = screen.getByTestId('start-game-btn');
      expect(startBtn.disabled).toBe(false);

      fireEvent.click(startBtn);
      expect(ludoSocketService.startGame).toHaveBeenCalledWith({ gameId: 'game-103' });
    });

    test('4. Host with <2 players cannot start', () => {
      useLudoStore.getState().setGameState({
        gameId: 'game-104',
        status: 'WAITING',
        players: [{ userId: 'u1', color: 'RED', isHost: true }]
      });

      render(<LudoWaitingRoomModal currentUserId="u1" />);
      const startBtn = screen.getByTestId('start-game-btn');
      expect(startBtn.disabled).toBe(true);
    });

    test('5. Non-host does not see start button', () => {
      useLudoStore.getState().setGameState({
        gameId: 'game-105',
        status: 'WAITING',
        players: [
          { userId: 'u1', color: 'RED', isHost: true },
          { userId: 'u2', color: 'GREEN', isHost: false }
        ]
      });

      render(<LudoWaitingRoomModal currentUserId="u2" />);
      expect(screen.queryByTestId('start-game-btn')).toBeNull();
      expect(screen.getByText('Waiting for host...')).toBeDefined();
    });

  });

  // B. DICE TESTS
  describe('B. LudoDice Tests', () => {

    test('1. Eligible player triggers roll', () => {
      useLudoStore.getState().setGameState({
        gameId: 'game-201',
        status: 'IN_PROGRESS',
        currentTurnColor: 'RED',
        diceState: { value: null, hasRolled: false, canRollAgain: false },
        players: [{ userId: 'u1', color: 'RED' }]
      });

      render(<LudoDice currentUserId="u1" />);
      const rollBtn = screen.getByTestId('roll-dice-btn');
      expect(rollBtn.disabled).toBe(false);

      fireEvent.click(rollBtn);
      expect(ludoSocketService.rollDice).toHaveBeenCalledWith({ gameId: 'game-201' });
    });

    test('2. Ineligible player / wrong turn cannot roll', () => {
      useLudoStore.getState().setGameState({
        gameId: 'game-202',
        status: 'IN_PROGRESS',
        currentTurnColor: 'RED',
        diceState: { value: null, hasRolled: false, canRollAgain: false },
        players: [
          { userId: 'u1', color: 'RED' },
          { userId: 'u2', color: 'GREEN' }
        ]
      });

      render(<LudoDice currentUserId="u2" />); // Player 2 is GREEN, turn is RED
      const rollBtn = screen.getByTestId('roll-dice-btn');
      expect(rollBtn.disabled).toBe(true);

      fireEvent.click(rollBtn);
      expect(ludoSocketService.rollDice).not.toHaveBeenCalled();
    });

    test('3. Already rolled state respects canRollAgain', () => {
      useLudoStore.getState().setGameState({
        gameId: 'game-203',
        status: 'IN_PROGRESS',
        currentTurnColor: 'RED',
        diceState: { value: 6, hasRolled: true, canRollAgain: true },
        players: [{ userId: 'u1', color: 'RED' }]
      });

      render(<LudoDice currentUserId="u1" />);
      const rollBtn = screen.getByTestId('roll-dice-btn');
      expect(rollBtn.disabled).toBe(false); // Can roll again on 6!
    });

  });

  // C. PLAYER PANEL TESTS
  describe('C. LudoPlayerPanel Tests', () => {

    test('1. Correctly renders 2, 3, or 4 players', () => {
      useLudoStore.getState().setGameState({
        gameId: 'game-301',
        status: 'IN_PROGRESS',
        currentTurnColor: 'RED',
        players: [
          { userId: 'u1', color: 'RED', isHost: true },
          { userId: 'u2', color: 'GREEN', isHost: false }
        ]
      });

      render(<LudoPlayerPanel currentUserId="u1" />);
      expect(screen.getByTestId('player-card-red')).toBeDefined();
      expect(screen.getByTestId('player-card-green')).toBeDefined();
      expect(screen.queryByTestId('player-card-yellow')).toBeNull();
    });

    test('2. Highlights active turn player and shows host flags', () => {
      useLudoStore.getState().setGameState({
        gameId: 'game-302',
        status: 'IN_PROGRESS',
        currentTurnColor: 'RED',
        players: [
          { userId: 'u1', color: 'RED', isHost: true },
          { userId: 'u2', color: 'GREEN', isHost: false }
        ]
      });

      render(<LudoPlayerPanel currentUserId="u1" />);
      expect(screen.getByTestId('active-turn-indicator')).toBeDefined();
      expect(screen.getByTestId('host-badge')).toBeDefined();
    });

  });

  // D. VICTORY MODAL TESTS
  describe('D. LudoVictoryModal Tests', () => {

    test('1. COMPLETED state renders winner details', () => {
      useLudoStore.getState().setGameState({
        gameId: 'game-401',
        status: 'COMPLETED',
        winner: { userId: 'u1', color: 'RED' },
        players: [{ userId: 'u1', color: 'RED' }]
      });

      render(<LudoVictoryModal currentUserId="u2" />);
      expect(screen.getByTestId('ludo-victory-modal')).toBeDefined();
      expect(screen.getByTestId('winner-user-id').textContent).toBe('u1');
      expect(screen.getByTestId('winner-color').textContent).toBe('RED');
    });

    test('2. Leave action triggers socket leaveGame', () => {
      useLudoStore.getState().setGameState({
        gameId: 'game-402',
        status: 'COMPLETED',
        winner: { userId: 'u1', color: 'RED' },
        players: [{ userId: 'u1', color: 'RED' }]
      });

      render(<LudoVictoryModal currentUserId="u2" />);
      const leaveBtn = screen.getByTestId('leave-game-btn');
      fireEvent.click(leaveBtn);

      expect(ludoSocketService.leaveGame).toHaveBeenCalledWith({ gameId: 'game-402' });
    });

    test('3. Non-COMPLETED state does not render victory UI', () => {
      useLudoStore.getState().setGameState({
        gameId: 'game-403',
        status: 'IN_PROGRESS',
        winner: null,
        players: [{ userId: 'u1', color: 'RED' }]
      });

      render(<LudoVictoryModal currentUserId="u1" />);
      expect(screen.queryByTestId('ludo-victory-modal')).toBeNull();
    });

  });

});
