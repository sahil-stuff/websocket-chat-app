/**
 * MeetingJoin Page
 * 
 * Wrapper for WaitingRoom component
 * Pre-join lobby before entering a meeting
 */

import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import WaitingRoom from '../../components/meetings/WaitingRoom';
import meetingsAPI from '../../services/meetingsAPI';
import toast from 'react-hot-toast';

const MeetingJoin = () => {
  const { channelId } = useParams();
  const navigate = useNavigate();
  const [meetingInfo, setMeetingInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMeetingInfo();
  }, [channelId]);

  const fetchMeetingInfo = async () => {
    try {
      const response = await meetingsAPI.getMeeting(channelId);
      if (response.data?.success && response.data?.data?.channel) {
        setMeetingInfo(response.data.data.channel);
      }
    } catch (error) {
      console.error('Error fetching meeting info:', error);
      toast.error('Failed to load meeting information');
      navigate('/meetings/discover');
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = (settings) => {
    // Don't pass the MediaStream through navigation state - it can't be cloned
    // The Meeting component will get its own stream
    const { stream, ...settingsWithoutStream } = settings;
    navigate(`/meetings/${channelId}`, { state: { joinSettings: settingsWithoutStream } });
  };

  const handleCancel = () => {
    navigate('/meetings/discover');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0d59f2]/20 via-purple-900/40 to-indigo-950/60 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-white/20 border-t-[#4913ec]"></div>
          <p className="text-white/70 mt-4">Loading meeting...</p>
        </div>
      </div>
    );
  }

  return (
    <WaitingRoom
      roomInfo={meetingInfo}
      onJoin={handleJoin}
      onCancel={handleCancel}
    />
  );
};

export default MeetingJoin;
