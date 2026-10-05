import React, { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useLudoStore } from '../../store/ludoStore';
import ludoSocketService from '../../services/ludoSocketService';
import LudoBoard from './LudoBoard';
import LudoPlayerPanel from './LudoPlayerPanel';
import LudoWaitingRoomModal from './LudoWaitingRoomModal';
import LudoVictoryModal from './LudoVictoryModal';

export const LudoGameContainer = ({ gameId: propGameId, voiceChannelId = null, onLeave }) => {
  const user = useSelector((state) => state.auth?.user);
  const currentUserId = user?._id || user?.id || 'current-user-id';

  const gameId = useLudoStore((state) => state.gameId);
  const status = useLudoStore((state) => state.status);
  const error = useLudoStore((state) => state.error);

  useEffect(() => {
    // 1. Initialize Socket.IO Ludo event listeners
    ludoSocketService.initializeLudoSocket();

    const currentStoreGameId = useLudoStore.getState().gameId;
    const currentStoreStatus = useLudoStore.getState().status;

    if (propGameId) {
      if (currentStoreGameId === propGameId && currentStoreStatus === 'IN_PROGRESS') {
        // C. RECONNECT TO EXISTING GAME SESSION
        ludoSocketService.reconnectGame({ gameId: propGameId });
      } else if (currentStoreGameId !== propGameId || !currentStoreStatus) {
        // B. FIRST-TIME JOIN TO A SPECIFIED GAME ID
        ludoSocketService.joinGame({ gameId: propGameId });
      }
    } else if (!currentStoreGameId || currentStoreStatus === 'COMPLETED' || currentStoreStatus === 'ABANDONED') {
      // A. NEW GAME CREATE (No active game in store)
      ludoSocketService.createGame({ voiceChannelId, maxPlayers: 4 });
    }

    // 2. Lifecycle Cleanup: Unmount MUST NOT call leaveGame()
    return () => {
      // Unmount preserves game state in store & socket session without leaving active player slot on server
    };
  }, [propGameId, voiceChannelId]);

  const handleTokenPress = (tokenId) => {
    const activeGameId = gameId || propGameId;
    if (activeGameId && tokenId !== undefined) {
      ludoSocketService.moveToken({ gameId: activeGameId, tokenId });
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto min-h-screen p-4 flex flex-col items-center justify-start space-y-6" data-testid="ludo-game-container">
      {/* Top Banner / Error Notice */}
      {error && (
        <div className="w-full p-3 bg-red-500/20 border border-red-500/40 rounded-xl text-red-300 text-xs font-semibold text-center" data-testid="ludo-error-banner">
          {error.message || 'Ludo Error occurred.'}
        </div>
      )}

      {/* Main Game Interface */}
      {status === 'WAITING' && (
        <LudoWaitingRoomModal currentUserId={currentUserId} />
      )}

      {(status === 'IN_PROGRESS' || status === 'COMPLETED' || (!status && !error)) && (
        <>
          <div className="w-full flex justify-center">
            <LudoBoard onTokenPress={handleTokenPress} />
          </div>

          <div className="w-full">
            <LudoPlayerPanel currentUserId={currentUserId} />
          </div>
        </>
      )}

      {status === 'COMPLETED' && (
        <LudoVictoryModal currentUserId={currentUserId} />
      )}
    </div>
  );
};

export default LudoGameContainer;
