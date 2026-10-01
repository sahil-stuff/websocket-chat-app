import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { LudoGameContainer } from '../../components/ludo/LudoGameContainer';
import { useLudoStore } from '../../store/ludoStore';
import ludoSocketService from '../../services/ludoSocketService';

vi.mock('../../services/ludoSocketService', () => ({
  default: {
    initializeLudoSocket: vi.fn(),
    createGame: vi.fn(),
    joinGame: vi.fn(),
    startGame: vi.fn(),
    rollDice: vi.fn(),
    moveToken: vi.fn(),
    reconnectGame: vi.fn(),
    leaveGame: vi.fn()
  }
}));

const createMockStore = (user = { _id: 'u1', handle: 'testuser' }) => {
  return configureStore({
    reducer: {
      auth: () => ({ isAuthenticated: true, user })
    }
  });
};

describe('Phase 3D Ludo Application Integration Test Matrix', () => {

  beforeEach(() => {
    useLudoStore.getState().resetStore();
    vi.clearAllMocks();
  });

  test('1. Container mounts and initializes socket connection', () => {
    const store = createMockStore();
    render(
      <Provider store={store}>
        <LudoGameContainer />
      </Provider>
    );

    expect(screen.getByTestId('ludo-game-container')).toBeDefined();
    expect(ludoSocketService.initializeLudoSocket).toHaveBeenCalled();
  });

  test('2. Creates standalone game when no gameId or channel is provided', () => {
    const store = createMockStore();
    render(
      <Provider store={store}>
        <LudoGameContainer />
      </Provider>
    );

    expect(ludoSocketService.createGame).toHaveBeenCalledWith({ voiceChannelId: null, maxPlayers: 4 });
  });

  test('3. Creates voice-bound game when voiceChannelId is provided', () => {
    const store = createMockStore();
    render(
      <Provider store={store}>
        <LudoGameContainer voiceChannelId="channel-abc" />
      </Provider>
    );

    expect(ludoSocketService.createGame).toHaveBeenCalledWith({ voiceChannelId: 'channel-abc', maxPlayers: 4 });
  });

  test('4. Renders waiting room modal when status is WAITING', () => {
    useLudoStore.getState().setGameState({
      gameId: 'game-401',
      status: 'WAITING',
      players: [
        { userId: 'u1', color: 'RED', isHost: true },
        { userId: 'u2', color: 'GREEN', isHost: false }
      ]
    });

    const store = createMockStore();
    render(
      <Provider store={store}>
        <LudoGameContainer />
      </Provider>
    );

    expect(screen.getByTestId('ludo-waiting-modal')).toBeDefined();
    expect(screen.getByTestId('start-game-btn')).toBeDefined();
  });

  test('5. Host can start game with 2+ players', () => {
    useLudoStore.getState().setGameState({
      gameId: 'game-402',
      status: 'WAITING',
      players: [
        { userId: 'u1', color: 'RED', isHost: true },
        { userId: 'u2', color: 'GREEN', isHost: false }
      ]
    });

    const store = createMockStore();
    render(
      <Provider store={store}>
        <LudoGameContainer />
      </Provider>
    );

    fireEvent.click(screen.getByTestId('start-game-btn'));
    expect(ludoSocketService.startGame).toHaveBeenCalledWith({ gameId: 'game-402' });
  });

  test('6. Non-host cannot start game', () => {
    useLudoStore.getState().setGameState({
      gameId: 'game-403',
      status: 'WAITING',
      players: [
        { userId: 'u1', color: 'RED', isHost: true },
        { userId: 'u2', color: 'GREEN', isHost: false }
      ]
    });

    const store = createMockStore({ _id: 'u2', handle: 'player2' });
    render(
      <Provider store={store}>
        <LudoGameContainer />
      </Provider>
    );

    expect(screen.queryByTestId('start-game-btn')).toBeNull();
  });

  test('7. Active turn player can roll dice in IN_PROGRESS state', () => {
    useLudoStore.getState().setGameState({
      gameId: 'game-404',
      status: 'IN_PROGRESS',
      currentTurnColor: 'RED',
      diceState: { value: null, hasRolled: false, canRollAgain: false },
      players: [{ userId: 'u1', color: 'RED' }]
    });

    const store = createMockStore();
    render(
      <Provider store={store}>
        <LudoGameContainer />
      </Provider>
    );

    const rollBtn = screen.getByTestId('roll-dice-btn');
    expect(rollBtn.disabled).toBe(false);

    fireEvent.click(rollBtn);
    expect(ludoSocketService.rollDice).toHaveBeenCalledWith({ gameId: 'game-404' });
  });

  test('8. Valid token click triggers moveToken emission', () => {
    useLudoStore.getState().setGameState({
      gameId: 'game-405',
      status: 'IN_PROGRESS',
      currentTurnColor: 'RED',
      diceState: { value: 6, hasRolled: true, canRollAgain: false },
      players: [{ userId: 'u1', color: 'RED' }],
      tokens: {
        RED: [{ id: 0, position: 0 }, { id: 1, position: -1 }]
      }
    });

    useLudoStore.getState().setDiceRolled({ diceValue: 6, validMoves: [0, 1] });

    const store = createMockStore();
    render(
      <Provider store={store}>
        <LudoGameContainer />
      </Provider>
    );

    fireEvent.click(screen.getByTestId('ludo-token-RED-0'));
    expect(ludoSocketService.moveToken).toHaveBeenCalledWith({ gameId: 'game-405', tokenId: 0 });
  });

  test('9. Unmount preserves game state without calling leaveGame()', () => {
    useLudoStore.getState().setGameState({
      gameId: 'game-406',
      status: 'IN_PROGRESS',
      players: [{ userId: 'u1', color: 'RED' }]
    });

    const store = createMockStore();
    const { unmount } = render(
      <Provider store={store}>
        <LudoGameContainer />
      </Provider>
    );

    unmount();
    expect(ludoSocketService.leaveGame).not.toHaveBeenCalled();
  });

  test('10. Explicit Leave Lobby calls leaveGame()', () => {
    useLudoStore.getState().setGameState({
      gameId: 'game-407',
      status: 'WAITING',
      players: [{ userId: 'u1', color: 'RED', isHost: true }]
    });

    const store = createMockStore();
    render(
      <Provider store={store}>
        <LudoGameContainer />
      </Provider>
    );

    fireEvent.click(screen.getByTestId('leave-lobby-btn'));
    expect(ludoSocketService.leaveGame).toHaveBeenCalledWith({ gameId: 'game-407' });
  });

  test('11. COMPLETED state renders victory modal', () => {
    useLudoStore.getState().setGameState({
      gameId: 'game-408',
      status: 'COMPLETED',
      winner: { userId: 'u1', color: 'RED' },
      players: [{ userId: 'u1', color: 'RED' }]
    });

    const store = createMockStore();
    render(
      <Provider store={store}>
        <LudoGameContainer />
      </Provider>
    );

    expect(screen.getByTestId('ludo-victory-modal')).toBeDefined();
  });

});
