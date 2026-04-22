import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { getChannel } from '../../services/voiceChannelAPI';
import { setCurrentChannel, setParticipants } from '../../store/slices/voiceChannelSlice';
import { joinChannelRoom, leaveChannelRoom } from '../../services/voiceChannelSocket';
import useVoiceChannel from '../../hooks/useVoiceChannel';

const VoiceChannelRoom = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { leaveChannel } = useVoiceChannel();
  const { currentChannel, participants } = useSelector((state) => state.voiceChannel);
  const [loading, setLoading] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOn, setIsVideoOn] = useState(false);
  
  useEffect(() => {
    const fetchChannel = async () => {
      try {
        const response = await getChannel(id);
        dispatch(setCurrentChannel(response.data));
        dispatch(setParticipants(response.data.participants || []));
        joinChannelRoom(id);
        setLoading(false);
      } catch (error) {
        toast.error('Failed to load channel');
        navigate('/voice-channels');
      }
    };
    
    fetchChannel();
    
    return () => {
      leaveChannelRoom(id);
    };
  }, [id, dispatch, navigate]);
  
  const handleLeave = async () => {
    await leaveChannel(id);
  };
  
  const toggleMute = () => {
    setIsMuted(!isMuted);
    toast.success(isMuted ? 'Microphone unmuted' : 'Microphone muted');
  };
  
  const toggleVideo = () => {
    setIsVideoOn(!isVideoOn);
    toast.success(isVideoOn ? 'Camera off' : 'Camera on');
  };
  
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent"></div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="backdrop-blur-xl bg-white/10 dark:bg-black/20 border border-white/20 rounded-[20px] p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">{currentChannel?.name}</h1>
              <p className="text-gray-300">
                {participants.length}/{currentChannel?.maxParticipants} participants
              </p>
            </div>
            <button
              onClick={handleLeave}
              className="px-6 py-3 bg-red-500/20 text-red-300 rounded-xl hover:bg-red-500/30 transition-colors flex items-center gap-2"
            >
              <span className="material-symbols-outlined">logout</span>
              Leave Channel
            </button>
          </div>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Area */}
          <div className="lg:col-span-2">
            <div className="backdrop-blur-xl bg-white/10 dark:bg-black/20 border border-white/20 rounded-[20px] p-8 min-h-[500px] flex flex-col items-center justify-center">
              <div className="text-center">
                <div className="w-32 h-32 rounded-full bg-gradient-to-br from-green-500 to-blue-500 flex items-center justify-center mb-6 mx-auto animate-pulse">
                  <span className="material-symbols-outlined text-6xl text-white">mic</span>
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">Microphone Active</h2>
                <p className="text-gray-300">Click to mute</p>
              </div>
              
              {/* Audio Visualizer Placeholder */}
              <div className="mt-8 flex items-end gap-2 h-20">
                {[...Array(20)].map((_, i) => (
                  <div
                    key={i}
                    className="w-2 bg-gradient-to-t from-blue-500 to-purple-500 rounded-full animate-pulse"
                    style={{
                      height: `${Math.random() * 100}%`,
                      animationDelay: `${i * 0.1}s`
                    }}
                  />
                ))}
              </div>
            </div>
            
            {/* Controls */}
            <div className="backdrop-blur-xl bg-white/10 dark:bg-black/20 border border-white/20 rounded-[20px] p-6 mt-6">
              <div className="flex items-center justify-center gap-4">
                <button
                  onClick={toggleMute}
                  className={`p-4 rounded-full transition-all duration-200 ${
                    isMuted
                      ? 'bg-red-500/20 text-red-300 hover:bg-red-500/30'
                      : 'bg-green-500/20 text-green-300 hover:bg-green-500/30'
                  }`}
                >
                  <span className="material-symbols-outlined text-3xl">
                    {isMuted ? 'mic_off' : 'mic'}
                  </span>
                </button>
                
                <button
                  onClick={toggleVideo}
                  className={`p-4 rounded-full transition-all duration-200 ${
                    isVideoOn
                      ? 'bg-blue-500/20 text-blue-300 hover:bg-blue-500/30'
                      : 'bg-gray-500/20 text-gray-300 hover:bg-gray-500/30'
                  }`}
                >
                  <span className="material-symbols-outlined text-3xl">
                    {isVideoOn ? 'videocam' : 'videocam_off'}
                  </span>
                </button>
                
                <button className="p-4 rounded-full bg-purple-500/20 text-purple-300 hover:bg-purple-500/30 transition-all duration-200">
                  <span className="material-symbols-outlined text-3xl">screen_share</span>
                </button>
                
                <button className="p-4 rounded-full bg-gray-500/20 text-gray-300 hover:bg-gray-500/30 transition-all duration-200">
                  <span className="material-symbols-outlined text-3xl">settings</span>
                </button>
              </div>
            </div>
          </div>
          
          {/* Participants Sidebar */}
          <div className="backdrop-blur-xl bg-white/10 dark:bg-black/20 border border-white/20 rounded-[20px] p-6">
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined">group</span>
              Participants ({participants.length})
            </h3>
            
            <div className="space-y-3">
              {participants.map((participant) => (
                <div
                  key={participant.user._id}
                  className="flex items-center gap-3 p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold">
                    {participant.user.name?.[0] || participant.user.handle?.[0] || '?'}
                  </div>
                  <div className="flex-1">
                    <p className="text-white font-medium">
                      {participant.user.name || participant.user.handle}
                    </p>
                    {participant.role === 'owner' && (
                      <span className="text-xs text-yellow-400">Owner</span>
                    )}
                    {participant.role === 'moderator' && (
                      <span className="text-xs text-blue-400">Moderator</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    {participant.isMuted ? (
                      <span className="material-symbols-outlined text-red-400 text-sm">mic_off</span>
                    ) : (
                      <span className="material-symbols-outlined text-green-400 text-sm">mic</span>
                    )}
                  </div>
                </div>
              ))}
              
              {participants.length === 0 && (
                <div className="text-center py-8 text-gray-400">
                  <span className="material-symbols-outlined text-4xl mb-2">person_off</span>
                  <p>No participants yet</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VoiceChannelRoom;
