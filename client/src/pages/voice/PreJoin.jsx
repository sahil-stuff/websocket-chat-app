/**
 * Pre-Join Page
 * 
 * Wrapper page for PreJoinScreen component
 * Handles navigation and channel data fetching
 */

import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import PreJoinScreen from '../../components/voice/PreJoinScreen';
import { voiceChannelAPI } from '../../services/api';
import toast from 'react-hot-toast';

const PreJoin = () => {
  const { channelId } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const [channel, setChannel] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchChannel();
  }, [channelId]);

  const fetchChannel = async () => {
    try {
      setLoading(true);
      const response = await voiceChannelAPI.getById(channelId);
      
      if (response.success) {
        const channelData = response.data?.channel || response.channel;
        setChannel(channelData);
      } else {
        toast.error('Channel not found');
        navigate('/channels');
      }
    } catch (error) {
      console.error('Error fetching channel:', error);
      toast.error('Failed to load channel');
      navigate('/channels');
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async (config) => {
    try {
      // Join the channel via API
      const response = await voiceChannelAPI.join(channelId);
      
      if (response.success) {
        // Navigate to voice room with configuration
        navigate(`/voice/${channelId}`, {
          state: {
            preJoinConfig: config
          }
        });
      } else {
        toast.error(response.message || 'Failed to join channel');
      }
    } catch (error) {
      console.error('Error joining channel:', error);
      toast.error(error.response?.data?.message || 'Failed to join channel');
      throw error;
    }
  };

  const handleCancel = () => {
    navigate('/channels');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white text-lg font-semibold">Loading channel...</p>
        </div>
      </div>
    );
  }

  if (!channel) {
    return null;
  }

  return (
    <PreJoinScreen
      channel={channel}
      onJoin={handleJoin}
      onCancel={handleCancel}
    />
  );
};

export default PreJoin;
