import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  fetchChannels,
  fetchBookmarkedChannels,
  fetchOnlineFriends,
  createChannel,
  joinChannel,
  leaveChannel,
  updateChannel,
  deleteChannel,
  bookmarkChannel,
  unbookmarkChannel,
  setFilters
} from '../store/slices/voiceChannelSlice';
import { joinChannelsListRoom, leaveChannelsListRoom } from '../services/voiceChannelSocket';

/**
 * Custom hook for voice channel operations
 */
export const useVoiceChannel = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  
  const {
    channels,
    bookmarkedChannels,
    onlineFriends,
    filters,
    currentChannel,
    participants,
    loading,
    error
  } = useSelector((state) => state.voiceChannel);
  
  // Fetch channels on mount
  useEffect(() => {
    dispatch(fetchChannels(filters));
    dispatch(fetchBookmarkedChannels());
    dispatch(fetchOnlineFriends());
    
    // Join channels list room for real-time updates
    joinChannelsListRoom();
    
    return () => {
      leaveChannelsListRoom();
    };
  }, [dispatch]);
  
  // Refetch when filters change
  useEffect(() => {
    dispatch(fetchChannels(filters));
  }, [filters, dispatch]);
  
  // Handle errors
  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);
  
  const handleCreateChannel = async (data) => {
    try {
      const result = await dispatch(createChannel(data)).unwrap();
      toast.success('Channel created successfully!');
      navigate(`/voice-channels/${result._id}`);
      return result;
    } catch (err) {
      toast.error(err || 'Failed to create channel');
      throw err;
    }
  };
  
  const handleJoinChannel = async (channelId) => {
    try {
      const result = await dispatch(joinChannel(channelId)).unwrap();
      toast.success('Joined channel!');
      navigate(`/voice-channels/${channelId}`);
      return result;
    } catch (err) {
      toast.error(err || 'Failed to join channel');
      throw err;
    }
  };
  
  const handleLeaveChannel = async (channelId) => {
    try {
      await dispatch(leaveChannel(channelId)).unwrap();
      toast.success('Left channel');
      navigate('/voice-channels');
    } catch (err) {
      toast.error(err || 'Failed to leave channel');
      throw err;
    }
  };
  
  const handleUpdateChannel = async (channelId, data) => {
    try {
      await dispatch(updateChannel({ channelId, data })).unwrap();
      toast.success('Channel updated!');
    } catch (err) {
      toast.error(err || 'Failed to update channel');
      throw err;
    }
  };
  
  const handleDeleteChannel = async (channelId) => {
    try {
      await dispatch(deleteChannel(channelId)).unwrap();
      toast.success('Channel deleted');
      navigate('/voice-channels');
    } catch (err) {
      toast.error(err || 'Failed to delete channel');
      throw err;
    }
  };
  
  const handleBookmarkChannel = async (channelId) => {
    try {
      await dispatch(bookmarkChannel(channelId)).unwrap();
      toast.success('Channel bookmarked!');
    } catch (err) {
      toast.error(err || 'Failed to bookmark channel');
    }
  };
  
  const handleUnbookmarkChannel = async (channelId) => {
    try {
      await dispatch(unbookmarkChannel(channelId)).unwrap();
      toast.success('Bookmark removed');
    } catch (err) {
      toast.error(err || 'Failed to remove bookmark');
    }
  };
  
  const handleSetFilters = (newFilters) => {
    dispatch(setFilters(newFilters));
  };
  
  return {
    channels,
    bookmarkedChannels,
    onlineFriends,
    filters,
    currentChannel,
    participants,
    loading,
    error,
    createChannel: handleCreateChannel,
    joinChannel: handleJoinChannel,
    leaveChannel: handleLeaveChannel,
    updateChannel: handleUpdateChannel,
    deleteChannel: handleDeleteChannel,
    bookmarkChannel: handleBookmarkChannel,
    unbookmarkChannel: handleUnbookmarkChannel,
    setFilters: handleSetFilters
  };
};

export default useVoiceChannel;
