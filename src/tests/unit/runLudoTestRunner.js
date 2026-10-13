/**
 * Pure Node Test Execution Harness for Ludo Engine Service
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

function assert(condition, message) {
  if (!condition) {
    throw new Error(`FAIL: ${message}`);
  }
}

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    failed++;
    console.error(`  ✗ ${name}: ${err.message}`);
  }
}

console.log('--- EXECUTING LUDO ENGINE UNIT TESTS ---');

test('Color offsets: RED=0, GREEN=13, YELLOW=26, BLUE=39', () => {
  assert(START_TILES.RED === 0, 'RED should be 0');
  assert(START_TILES.GREEN === 13, 'GREEN should be 13');
  assert(START_TILES.YELLOW === 26, 'YELLOW should be 26');
  assert(START_TILES.BLUE === 39, 'BLUE should be 39');
});

test('Position representation: -1=BASE, 56=HOME', () => {
  assert(POSITION_BASE === -1, 'BASE is -1');
  assert(POSITION_HOME === 56, 'HOME is 56');
  assert(getGlobalTileIndex('RED', -1) === 'BASE_RED', 'BASE global representation');
  assert(getGlobalTileIndex('RED', 0) === 0, 'RED start is 0');
  assert(getGlobalTileIndex('GREEN', 0) === 13, 'GREEN start is 13');
  assert(getGlobalTileIndex('GREEN', 39) === 0, 'GREEN 39 wraps to 0');
  assert(getGlobalTileIndex('RED', 51) === 'HOME_RED_51', 'Home stretch entry');
});

test('Cryptographic dice roll range 1 to 6', () => {
  for (let i = 0; i < 100; i++) {
    const val = generateDiceRoll();
    assert(val >= 1 && val <= 6 && Number.isInteger(val), `Roll ${val} out of range`);
  }
});

test('Game initialization for 2-4 human players', () => {
  const p2 = [{ userId: 'u1', color: 'RED' }, { userId: 'u2', color: 'GREEN' }];
  const s2 = createInitialGameState(p2);
  assert(s2.players.length === 2, '2 players');
  assert(s2.currentTurnColor === 'RED', 'RED starts');

  const p4 = [
    { userId: 'u1', color: 'RED' },
    { userId: 'u2', color: 'GREEN' },
    { userId: 'u3', color: 'YELLOW' },
    { userId: 'u4', color: 'BLUE' }
  ];
  const s4 = createInitialGameState(p4);
  assert(s4.players.length === 4, '4 players');
});

test('Invalid player counts and duplicate colors rejected', () => {
  let err1 = false;
  try { createInitialGameState([{ userId: 'u1', color: 'RED' }]); } catch (e) { err1 = true; }
  assert(err1, 'Should reject 1 player');

  let err2 = false;
  try { createInitialGameState([{ userId: 'u1', color: 'RED' }, { userId: 'u2', color: 'RED' }]); } catch (e) { err2 = true; }
  assert(err2, 'Should reject duplicate colors');
});

test('Base token requires 6 to open', () => {
  const state = createInitialGameState([{ userId: 'u1', color: 'RED' }, { userId: 'u2', color: 'GREEN' }]);
  assert(getValidTokenMoves(state, 'RED', 3).length === 0, 'Cannot open on 3');
  assert(getValidTokenMoves(state, 'RED', 6).length === 4, 'Can open all on 6');
});

test('Turn rotation after non-6, non-capture move', () => {
  const state = createInitialGameState([{ userId: 'u1', color: 'RED' }, { userId: 'u2', color: 'GREEN' }]);
  state.tokens.RED[0].position = 0;
  state.diceState = { value: 2, hasRolled: true, canRollAgain: false };
  moveToken(state, 'u1', 0);
  assert(state.currentTurnColor === 'GREEN', 'Turn passed to GREEN');
});

test('Rolling 6 grants extra roll', () => {
  const state = createInitialGameState([{ userId: 'u1', color: 'RED' }, { userId: 'u2', color: 'GREEN' }]);
  state.diceState = { value: 6, hasRolled: true, canRollAgain: true };
  moveToken(state, 'u1', 0);
  assert(state.currentTurnColor === 'RED', 'Turn stays RED on 6');
});

test('Capturing opponent token grants extra roll & resets opponent to base', () => {
  const state = createInitialGameState([{ userId: 'u1', color: 'RED' }, { userId: 'u2', color: 'GREEN' }]);
  state.tokens.RED[0].position = 1;
  state.tokens.GREEN[0].position = 42; // Global tile 3 for GREEN
  state.diceState = { value: 2, hasRolled: true, canRollAgain: false };
  const res = moveToken(state, 'u1', 0);
  assert(res.capturedToken !== null, 'Captured opponent');
  assert(state.tokens.GREEN[0].position === POSITION_BASE, 'Opponent reset to base');
  assert(res.extraRollGranted === true, 'Extra roll granted on capture');
  assert(state.currentTurnColor === 'RED', 'Turn stays RED');
});

test('Safe star tiles prevent opponent capture', () => {
  SAFE_TILES.forEach(tileIndex => {
    const state = createInitialGameState([{ userId: 'u1', color: 'RED' }, { userId: 'u2', color: 'GREEN' }]);
    const greenRel = (tileIndex - 13 + 52) % 52;
    state.tokens.GREEN[0].position = greenRel;
    const redRel = (tileIndex - 1 + 52) % 52;
    state.tokens.RED[0].position = redRel;
    state.diceState = { value: 1, hasRolled: true, canRollAgain: false };
    const res = moveToken(state, 'u1', 0);
    assert(res.capturedToken === null, `No capture on safe tile ${tileIndex}`);
    assert(state.tokens.GREEN[0].position === greenRel, 'Opponent uncaptured');
  });
});

test('Landing on own token does not capture own token', () => {
  const state = createInitialGameState([{ userId: 'u1', color: 'RED' }, { userId: 'u2', color: 'GREEN' }]);
  state.tokens.RED[0].position = 5;
  state.tokens.RED[1].position = 2;
  state.diceState = { value: 3, hasRolled: true, canRollAgain: false };
  const res = moveToken(state, 'u1', 1);
  assert(res.capturedToken === null, 'Did not capture own token');
  assert(state.tokens.RED[1].position === 5, 'RED token 1 moved to 5');
});

test('Overshooting position 56 is rejected', () => {
  const state = createInitialGameState([{ userId: 'u1', color: 'RED' }, { userId: 'u2', color: 'GREEN' }]);
  state.tokens.RED[0].position = 54;
  state.diceState = { value: 5, hasRolled: true, canRollAgain: false };
  let err = false;
  try { moveToken(state, 'u1', 0); } catch (e) { err = true; }
  assert(err, 'Overshoot 56 rejected');
});

test('Win condition detected when 4 tokens reach 56', () => {
  const state = createInitialGameState([{ userId: 'u1', color: 'RED' }, { userId: 'u2', color: 'GREEN' }]);
  state.tokens.RED[0].position = 56;
  state.tokens.RED[1].position = 56;
  state.tokens.RED[2].position = 56;
  state.tokens.RED[3].position = 55;
  state.diceState = { value: 1, hasRolled: true, canRollAgain: false };
  const res = moveToken(state, 'u1', 3);
  assert(res.isWinner === true, 'Player u1 is winner');
  assert(state.status === 'COMPLETED', 'Game status COMPLETED');
});

test('Disconnect and reconnect behavior is idempotent and timestamped', () => {
  const state = createInitialGameState([{ userId: 'u1', color: 'RED' }, { userId: 'u2', color: 'GREEN' }]);
  handlePlayerDisconnect(state, 'u1');
  assert(state.players[0].isConnected === false, 'u1 marked disconnected');
  assert(state.players[0].disconnectedAt !== null, 'Timestamp recorded');

  handlePlayerReconnect(state, 'u1');
  assert(state.players[0].isConnected === true, 'u1 restored');
  assert(state.players[0].disconnectedAt === null, 'Timestamp cleared');
});

console.log(`--- TEST RESULTS: ${passed} PASSED, ${failed} FAILED ---`);
