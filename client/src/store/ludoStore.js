import { create } from 'zustand';

/**
 * Zustand Store for Authoritative Ludo Client Game State
 */
const initialGameState = {
  gameId: null,
  voiceChannelId: null,
  maxPlayers: 4,
  status: null, // 'WAITING' | 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED'
  players: [],
  currentTurnColor: 'RED',
  consecutiveSixesCount: 0,
  diceState: {
    value: null,
    hasRolled: false,
    canRollAgain: false
  },
  tokens: {
    RED: [
      { id: 0, position: -1 },
      { id: 1, position: -1 },
      { id: 2, position: -1 },
      { id: 3, position: -1 }
    ]
  },
  winner: null,
  history: [],

  // Client Presentation State
  validMoves: [],
  isRolling: false,
  animatingTokenId: null,
  error: null
};

export const useLudoStore = create((set, get) => ({
  ...initialGameState,

  /**
   * Set authoritative game state snapshot from server (ludo:state-sync / ludo:created)
   * 
   * @param {Object} gameState - Authoritative server game state
   */
  setGameState: (gameState) => {
    if (!gameState) return;

    set({
      gameId: gameState.gameId !== undefined ? gameState.gameId : get().gameId,
      voiceChannelId: gameState.voiceChannelId !== undefined ? gameState.voiceChannelId : get().voiceChannelId,
      maxPlayers: typeof gameState.maxPlayers === 'number' ? gameState.maxPlayers : 4,
      status: gameState.status !== undefined ? gameState.status : null,
      players: Array.isArray(gameState.players) ? gameState.players : [],
      currentTurnColor: gameState.currentTurnColor || 'RED',
      consecutiveSixesCount: typeof gameState.consecutiveSixesCount === 'number' ? gameState.consecutiveSixesCount : 0,
      diceState: gameState.diceState || { value: null, hasRolled: false, canRollAgain: false },
      tokens: gameState.tokens || {
        RED: [
          { id: 0, position: -1 },
          { id: 1, position: -1 },
          { id: 2, position: -1 },
          { id: 3, position: -1 }
        ]
      },
      winner: gameState.winner !== undefined ? gameState.winner : null,
      history: Array.isArray(gameState.history) ? gameState.history : [],
      error: null
    });
  },

  /**
   * Update state on ludo:dice-rolled event
   * 
   * @param {Object} rollData 
   */
  setDiceRolled: ({ diceValue, validMoves = [], turnPassed = false }) => {
    set((state) => ({
      diceState: {
        ...state.diceState,
        value: diceValue,
        hasRolled: true,
        canRollAgain: diceValue === 6 && !turnPassed
      },
      validMoves: validMoves || [],
      isRolling: false,
      error: null
    }));
  },

  /**
   * Update token position during move animation
   * 
   * @param {Object} moveData 
   */
  setTokenMoved: ({ tokenId, newPosition, isWinner = false }) => {
    const { currentTurnColor, tokens } = get();
    if (!currentTurnColor || !tokens[currentTurnColor]) return;

    const updatedTokensForColor = tokens[currentTurnColor].map(token => {
      if (token.id === tokenId) {
        return { ...token, position: newPosition };
      }
      return token;
    });

    set({
      tokens: {
        ...tokens,
        [currentTurnColor]: updatedTokensForColor
      },
      validMoves: [],
      animatingTokenId: null,
      error: null
    });
  },

  /**
   * Set dice rolling visual flag
   */
  setIsRolling: (isRolling) => set({ isRolling }),

  /**
   * Set animating token ID
   */
  setAnimatingTokenId: (animatingTokenId) => set({ animatingTokenId }),

  /**
   * Set error state from server payload
   */
  setError: (error) => set({ error, isRolling: false, animatingTokenId: null }),

  /**
   * Reset store to initial state
   */
  resetStore: () => set({
    gameId: null,
    voiceChannelId: null,
    maxPlayers: 4,
    status: null,
    players: [],
    currentTurnColor: 'RED',
    consecutiveSixesCount: 0,
    diceState: { value: null, hasRolled: false, canRollAgain: false },
    tokens: {
      RED: [
        { id: 0, position: -1 },
        { id: 1, position: -1 },
        { id: 2, position: -1 },
        { id: 3, position: -1 }
      ]
    },
    winner: null,
    history: [],
    validMoves: [],
    isRolling: false,
    animatingTokenId: null,
    error: null
  })
}));

export default useLudoStore;
