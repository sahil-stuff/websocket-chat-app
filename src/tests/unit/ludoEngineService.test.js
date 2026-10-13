/**
 * Exhaustive Unit Tests for Ludo Engine Service (Phase 1 Closure Verification)
 * 
 * Verifies: State Model, Color Offsets, Turn Rotations, Invalid Action Protections,
 * Movement Edge Cases, Capture Rules, Disconnect/Reconnect Idempotency, State Safety, and Win Conditions.
 */

const {
  COLORS,
  START_TILES,
  SAFE_TILES,
  POSITION_BASE,
  POSITION_HOME,
  generateDiceRoll,
  createInitialGameState,
  getGlobalTileIndex,
  getValidTokenMoves,
  rollDice,
  moveToken,
  handlePlayerDisconnect,
  handlePlayerReconnect
} = require('../../services/ludoEngineService');

describe('Ludo Engine Service — Phase 1 Complete Closure Verification', () => {

  // ==========================================
  // 1. STATE MODEL VERIFICATION & COLOR OFFSETS
  // ==========================================
  describe('1. State Model & Color Offsets', () => {
    test('color offsets match exact geometry: RED=0, GREEN=13, YELLOW=26, BLUE=39', () => {
      expect(START_TILES.RED).toBe(0);
      expect(START_TILES.GREEN).toBe(13);
      expect(START_TILES.YELLOW).toBe(26);
      expect(START_TILES.BLUE).toBe(39);
    });

    test('position representation semantics: -1 = BASE, 0..50 = TRACK, 51..55 = HOME STRETCH, 56 = HOME FINISH', () => {
      expect(POSITION_BASE).toBe(-1);
      expect(POSITION_HOME).toBe(56);
      expect(getGlobalTileIndex('RED', -1)).toBe('BASE_RED');
      expect(getGlobalTileIndex('RED', 0)).toBe(0);
      expect(getGlobalTileIndex('RED', 50)).toBe(50);
      expect(getGlobalTileIndex('RED', 51)).toBe('HOME_RED_51');
      expect(getGlobalTileIndex('RED', 56)).toBe('HOME_RED_56');
    });

    test('global tile index wraps correctly across 52 perimeter tiles', () => {
      expect(getGlobalTileIndex('GREEN', 0)).toBe(13);
      expect(getGlobalTileIndex('GREEN', 38)).toBe(51); // 13 + 38 = 51
      expect(getGlobalTileIndex('GREEN', 39)).toBe(0);  // 13 + 39 = 52 -> wraps to 0
      expect(getGlobalTileIndex('BLUE', 20)).toBe((39 + 20) % 52); // 59 % 52 = 7
    });
  });

  // ==========================================
  // 2. TURN STATE VERIFICATION
  // ==========================================
  describe('2. Turn State & Rotation', () => {
    test('normal turn rotation passes to next player after a non-6, non-capture move', () => {
      const state = createInitialGameState([
        { userId: 'u1', color: 'RED' },
        { userId: 'u2', color: 'GREEN' }
      ]);
      expect(state.currentTurnColor).toBe('RED');

      // Place token on track
      state.tokens.RED[0].position = 0;

      // Mock roll of 2 (non-6)
      state.diceState = { value: 2, hasRolled: true, canRollAgain: false };
      moveToken(state, 'u1', 0);

      expect(state.currentTurnColor).toBe('GREEN');
      expect(state.diceState.hasRolled).toBe(false);
    });

    test('rolling 6 grants another roll for the same active player', () => {
      const state = createInitialGameState([
        { userId: 'u1', color: 'RED' },
        { userId: 'u2', color: 'GREEN' }
      ]);

      state.diceState = { value: 6, hasRolled: true, canRollAgain: true };
      moveToken(state, 'u1', 0); // Token 0 moves from base to 0

      expect(state.currentTurnColor).toBe('RED'); // Still RED's turn
      expect(state.diceState.hasRolled).toBe(false);
      expect(state.diceState.canRollAgain).toBe(true);
    });

    test('capturing an opponent token grants another roll', () => {
      const state = createInitialGameState([
        { userId: 'u1', color: 'RED' },
        { userId: 'u2', color: 'GREEN' }
      ]);

      state.tokens.RED[0].position = 1;
      state.tokens.GREEN[0].position = 42; // Global tile 3 for GREEN: (13 + 42) % 52 = 3

      // Non-6 roll (value = 2) that results in a capture
      state.diceState = { value: 2, hasRolled: true, canRollAgain: false };
      const moveRes = moveToken(state, 'u1', 0);

      expect(moveRes.capturedToken).toEqual({ color: 'GREEN', tokenId: 0 });
      expect(moveRes.extraRollGranted).toBe(true);
      expect(state.currentTurnColor).toBe('RED'); // Extra roll granted!
    });

    test('three consecutive sixes penalty passes turn immediately to next player', () => {
      const state = createInitialGameState([
        { userId: 'u1', color: 'RED' },
        { userId: 'u2', color: 'GREEN' }
      ]);

      state.consecutiveSixesCount = 2;
      // Force rollDice to return 6
      const origCrypto = require('crypto').randomInt;
      require('crypto').randomInt = () => 6;

      const rollRes = rollDice(state, 'u1');

      require('crypto').randomInt = origCrypto; // restore

      expect(rollRes.turnPassedDueToSixesPenalty).toBe(true);
      expect(state.currentTurnColor).toBe('GREEN');
      expect(state.consecutiveSixesCount).toBe(0);
    });

    test('game completion locks state and prevents further actions', () => {
      const state = createInitialGameState([
        { userId: 'u1', color: 'RED' },
        { userId: 'u2', color: 'GREEN' }
      ]);

      state.status = 'COMPLETED';
      state.winner = 'u1';

      expect(() => rollDice(state, 'u1')).toThrow('Game is not in progress.');
      expect(() => moveToken(state, 'u1', 0)).toThrow('Game is not in progress.');
    });
  });

  // ==========================================
  // 3. INVALID ACTION PROTECTIONS
  // ==========================================
  describe('3. Invalid Action Protections', () => {
    test('wrong player attempting to roll is rejected', () => {
      const state = createInitialGameState([
        { userId: 'u1', color: 'RED' },
        { userId: 'u2', color: 'GREEN' }
      ]);
      expect(() => rollDice(state, 'u2')).toThrow('It is not your turn to roll.');
    });

    test('wrong player attempting to move is rejected', () => {
      const state = createInitialGameState([
        { userId: 'u1', color: 'RED' },
        { userId: 'u2', color: 'GREEN' }
      ]);
      state.diceState = { value: 6, hasRolled: true, canRollAgain: true };
      expect(() => moveToken(state, 'u2', 0)).toThrow('It is not your turn to move.');
    });

    test('rolling when roll is already pending is rejected', () => {
      const state = createInitialGameState([
        { userId: 'u1', color: 'RED' },
        { userId: 'u2', color: 'GREEN' }
      ]);
      state.diceState = { value: 4, hasRolled: true, canRollAgain: false };
      expect(() => rollDice(state, 'u1')).toThrow('Dice has already been rolled for this turn.');
    });

    test('moving a token without rolling dice first is rejected', () => {
      const state = createInitialGameState([
        { userId: 'u1', color: 'RED' },
        { userId: 'u2', color: 'GREEN' }
      ]);
      expect(() => moveToken(state, 'u1', 0)).toThrow('You must roll the dice before moving a token.');
    });

    test('opening a base token without a 6 is rejected', () => {
      const state = createInitialGameState([
        { userId: 'u1', color: 'RED' },
        { userId: 'u2', color: 'GREEN' }
      ]);
      state.diceState = { value: 3, hasRolled: true, canRollAgain: false };
      expect(() => moveToken(state, 'u1', 0)).toThrow('Token 0 is not valid to move with dice value 3.');
    });

    test('invalid token ID is rejected', () => {
      const state = createInitialGameState([
        { userId: 'u1', color: 'RED' },
        { userId: 'u2', color: 'GREEN' }
      ]);
      state.diceState = { value: 6, hasRolled: true, canRollAgain: true };
      expect(() => moveToken(state, 'u1', 99)).toThrow('Token 99 is not valid to move with dice value 6.');
    });

    test('overshooting position 56 is rejected', () => {
      const state = createInitialGameState([
        { userId: 'u1', color: 'RED' },
        { userId: 'u2', color: 'GREEN' }
      ]);
      state.tokens.RED[0].position = 54;
      state.diceState = { value: 5, hasRolled: true, canRollAgain: false }; // 54 + 5 = 59 > 56
      expect(() => moveToken(state, 'u1', 0)).toThrow('Token 0 is not valid to move with dice value 5.');
    });

    test('invalid player counts (< 2 or > 4) and duplicate colors are rejected', () => {
      expect(() => createInitialGameState([{ userId: 'u1', color: 'RED' }]))
        .toThrow('Ludo requires 2 to 4 human players.');
      expect(() => createInitialGameState([
        { userId: 'u1', color: 'RED' },
        { userId: 'u2', color: 'RED' }
      ])).toThrow('Each player must have a unique color.');
      expect(() => createInitialGameState([
        { userId: 'u1', color: 'PURPLE' },
        { userId: 'u2', color: 'GREEN' }
      ])).toThrow('Invalid color PURPLE');
    });
  });

  // ==========================================
  // 4. MOVEMENT EDGE CASES & CAPTURES
  // ==========================================
  describe('4. Movement Edge Cases', () => {
    test('perimeter track wrapping from 51 to 0 works seamlessly', () => {
      const state = createInitialGameState([
        { userId: 'u1', color: 'RED' },
        { userId: 'u2', color: 'GREEN' }
      ]);
      // GREEN start tile is 13. At relative position 38, global tile is (13 + 38) = 51.
      expect(getGlobalTileIndex('GREEN', 38)).toBe(51);
      // Next relative position 39 maps to global tile (13 + 39) % 52 = 0.
      expect(getGlobalTileIndex('GREEN', 39)).toBe(0);
    });

    test('entering home stretch at position 51 disables main track global index', () => {
      expect(getGlobalTileIndex('RED', 51)).toBe('HOME_RED_51');
      expect(getGlobalTileIndex('RED', 55)).toBe('HOME_RED_55');
    });

    test('exact position 56 reaches home finish and checks win condition', () => {
      const state = createInitialGameState([
        { userId: 'u1', color: 'RED' },
        { userId: 'u2', color: 'GREEN' }
      ]);

      state.tokens.RED[0].position = 55;
      state.tokens.RED[1].position = 56;
      state.tokens.RED[2].position = 56;
      state.tokens.RED[3].position = 56;

      state.diceState = { value: 1, hasRolled: true, canRollAgain: false };
      const moveRes = moveToken(state, 'u1', 0);

      expect(moveRes.newPosition).toBe(56);
      expect(moveRes.isWinner).toBe(true);
      expect(state.status).toBe('COMPLETED');
      expect(state.winner).toBe('u1');
    });

    test('safe star tiles (0, 8, 13, 21, 26, 34, 39, 47) prevent opponent capture', () => {
      SAFE_TILES.forEach(safeTileIndex => {
        const state = createInitialGameState([
          { userId: 'u1', color: 'RED' },
          { userId: 'u2', color: 'GREEN' }
        ]);

        // Place GREEN token on safe tile
        // GREEN start is 13. Global safe tile = safeTileIndex.
        // Relative GREEN pos = (safeTileIndex - 13 + 52) % 52.
        const greenRelative = (safeTileIndex - 13 + 52) % 52;
        state.tokens.GREEN[0].position = greenRelative;

        // Place RED token 1 step before safe tile
        const redRelative = (safeTileIndex - 1 + 52) % 52;
        state.tokens.RED[0].position = redRelative;

        state.diceState = { value: 1, hasRolled: true, canRollAgain: false };
        const res = moveToken(state, 'u1', 0);

        expect(state.tokens.RED[0].position).toBe(redRelative + 1);
        expect(res.capturedToken).toBeNull(); // Immune on safe tile!
        expect(state.tokens.GREEN[0].position).toBe(greenRelative); // GREEN unmoved
      });
    });

    test('landing on own token does NOT capture own token', () => {
      const state = createInitialGameState([
        { userId: 'u1', color: 'RED' },
        { userId: 'u2', color: 'GREEN' }
      ]);

      state.tokens.RED[0].position = 5;
      state.tokens.RED[1].position = 2; // RED token 1 will move to pos 5

      state.diceState = { value: 3, hasRolled: true, canRollAgain: false };
      const res = moveToken(state, 'u1', 1);

      expect(state.tokens.RED[1].position).toBe(5);
      expect(state.tokens.RED[0].position).toBe(5); // Both RED tokens at pos 5
      expect(res.capturedToken).toBeNull();
    });
  });

  // ==========================================
  // 5. STATE SAFETY & ISOLATION
  // ==========================================
  describe('5. State Safety & Isolation', () => {
    test('token movements strictly isolate player data structures', () => {
      const state = createInitialGameState([
        { userId: 'u1', color: 'RED' },
        { userId: 'u2', color: 'GREEN' }
      ]);

      const initialGreenState = JSON.stringify(state.tokens.GREEN);

      state.tokens.RED[0].position = 0;
      state.diceState = { value: 4, hasRolled: true, canRollAgain: false };
      moveToken(state, 'u1', 0);

      // GREEN tokens must remain 100% untouched
      expect(JSON.stringify(state.tokens.GREEN)).toBe(initialGreenState);
    });
  });

  // ==========================================
  // 6. DISCONNECT & RECONNECT IDEMPOTENCY
  // ==========================================
  describe('6. Disconnect / Reconnect Behavior', () => {
    test('disconnect marks only target player with disconnectedAt timestamp', () => {
      const state = createInitialGameState([
        { userId: 'u1', color: 'RED' },
        { userId: 'u2', color: 'GREEN' }
      ]);

      handlePlayerDisconnect(state, 'u1');

      expect(state.players[0].isConnected).toBe(false);
      expect(state.players[0].disconnectedAt).toBeInstanceOf(Date);
      expect(state.players[1].isConnected).toBe(true);
      expect(state.players[1].disconnectedAt).toBeNull();
    });

    test('reconnect restores target player state idempotently', () => {
      const state = createInitialGameState([
        { userId: 'u1', color: 'RED' },
        { userId: 'u2', color: 'GREEN' }
      ]);

      handlePlayerDisconnect(state, 'u1');
      handlePlayerReconnect(state, 'u1');

      expect(state.players[0].isConnected).toBe(true);
      expect(state.players[0].disconnectedAt).toBeNull();

      // Repeated reconnect is idempotent
      handlePlayerReconnect(state, 'u1');
      expect(state.players[0].isConnected).toBe(true);
    });

    test('disconnect does not corrupt turn sequence or game status', () => {
      const state = createInitialGameState([
        { userId: 'u1', color: 'RED' },
        { userId: 'u2', color: 'GREEN' }
      ]);

      const initialTurn = state.currentTurnColor;
      handlePlayerDisconnect(state, 'u1');

      expect(state.currentTurnColor).toBe(initialTurn);
      expect(state.status).toBe('IN_PROGRESS');
    });
  });

});
