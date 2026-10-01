import { describe, test, expect, beforeEach } from 'vitest';
import { useLudoStore } from '../../store/ludoStore';

describe('Phase 3A ludoStore Zustand Store Tests', () => {

  beforeEach(() => {
    useLudoStore.getState().resetStore();
  });

  test('1. Initial store state is clean', () => {
    const state = useLudoStore.getState();
    expect(state.gameId).toBeNull();
    expect(state.status).toBeNull();
    expect(state.players).toEqual([]);
    expect(state.currentTurnColor).toBe('RED');
    expect(state.validMoves).toEqual([]);
    expect(state.isRolling).toBe(false);
    expect(state.error).toBeNull();
  });

  test('2. setGameState updates store from server snapshot', () => {
    const mockSnapshot = {
      gameId: 'game-uuid-123',
      voiceChannelId: 'voice-1',
      maxPlayers: 4,
      status: 'IN_PROGRESS',
      players: [
        { userId: 'u1', color: 'RED', isHost: true },
        { userId: 'u2', color: 'GREEN', isHost: false }
      ],
      currentTurnColor: 'RED',
      diceState: { value: 6, hasRolled: true, canRollAgain: true },
      tokens: {
        RED: [{ id: 0, position: 0 }, { id: 1, position: -1 }]
      }
    };

    useLudoStore.getState().setGameState(mockSnapshot);
    const state = useLudoStore.getState();

    expect(state.gameId).toBe('game-uuid-123');
    expect(state.status).toBe('IN_PROGRESS');
    expect(state.players.length).toBe(2);
    expect(state.diceState.value).toBe(6);
    expect(state.tokens.RED[0].position).toBe(0);
  });

  test('3. setDiceRolled updates dice values and validMoves', () => {
    useLudoStore.getState().setDiceRolled({
      diceValue: 6,
      validMoves: [0, 1],
      turnPassed: false
    });

    const state = useLudoStore.getState();
    expect(state.diceState.value).toBe(6);
    expect(state.diceState.hasRolled).toBe(true);
    expect(state.validMoves).toEqual([0, 1]);
    expect(state.isRolling).toBe(false);
  });

  test('4. setTokenMoved updates token position during animation', () => {
    const initialSnapshot = {
      gameId: 'game-1',
      status: 'IN_PROGRESS',
      currentTurnColor: 'RED',
      tokens: {
        RED: [{ id: 0, position: 0 }, { id: 1, position: -1 }]
      }
    };
    useLudoStore.getState().setGameState(initialSnapshot);

    useLudoStore.getState().setTokenMoved({
      tokenId: 0,
      newPosition: 6
    });

    const state = useLudoStore.getState();
    expect(state.tokens.RED[0].position).toBe(6);
    expect(state.validMoves).toEqual([]);
  });

  test('5. setError sets error object and clears rolling flags', () => {
    useLudoStore.getState().setIsRolling(true);
    useLudoStore.getState().setError({ code: 'WRONG_TURN', message: 'Not your turn.' });

    const state = useLudoStore.getState();
    expect(state.isRolling).toBe(false);
    expect(state.error.code).toBe('WRONG_TURN');
  });

  test('6. resetStore restores store to initial state', () => {
    useLudoStore.getState().setGameState({ gameId: 'g1', status: 'IN_PROGRESS' });
    useLudoStore.getState().resetStore();

    const state = useLudoStore.getState();
    expect(state.gameId).toBeNull();
    expect(state.status).toBeNull();
  });

});
