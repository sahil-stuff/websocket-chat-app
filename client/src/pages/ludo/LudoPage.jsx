import React from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import LudoGameContainer from '../../components/ludo/LudoGameContainer';

export const LudoPage = () => {
  const params = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const gameId = params.gameId || searchParams.get('join') || searchParams.get('gameId');
  const voiceChannelId = searchParams.get('channel') || searchParams.get('voiceChannelId');

  const handleLeave = () => {
    navigate('/');
  };

  return (
    <div className="w-full min-h-screen bg-slate-950 text-white" data-testid="ludo-page">
      <LudoGameContainer
        gameId={gameId}
        voiceChannelId={voiceChannelId}
        onLeave={handleLeave}
      />
    </div>
  );
};

export default LudoPage;
