/**
 * BreakoutRoomsView Component
 * 
 * Moderator view for managing breakout rooms in meetings
 * Matches Google Stitch Meetings design system
 */

import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import GlassModal from '../ui/GlassModal';
import toast from 'react-hot-toast';
import meetingsAPI from '../../services/meetingsAPI';
import socketService from '../../services/socketService';
import { getAvatarUrl } from '../../utils/avatarUtils';

const BreakoutRoomsView = ({ meetingId, participants, onClose }) => {
  const [rooms, setRooms] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [roomCount, setRoomCount] = useState(4);
  const [assignmentType, setAssignmentType] = useState('auto');
  const [timer, setTimer] = useState({ minutes: 14, seconds: 59 });
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(false);

  // Fetch existing breakout rooms on mount
  useEffect(() => {
    fetchBreakoutRooms();
  }, [meetingId]);

  // WebSocket listeners for real-time updates
  useEffect(() => {
    const socket = socketService.getSocket();
    if (!socket) return;

    const handleRoomCreated = (data) => {
      if (data.meetingId === meetingId) {
        fetchBreakoutRooms();
        toast.success('Breakout rooms created');
      }
    };

    const handleRoomJoined = (data) => {
      if (data.meetingId === meetingId) {
        fetchBreakoutRooms();
      }
    };

    const handleRoomClosed = (data) => {
      if (data.meetingId === meetingId) {
        fetchBreakoutRooms();
        toast.info('Breakout room closed');
      }
    };

    socket.on('breakout:rooms-created', handleRoomCreated);
    socket.on('breakout:participant-joined', handleRoomJoined);
    socket.on('breakout:room-closed', handleRoomClosed);

    return () => {
      socket.off('breakout:rooms-created', handleRoomCreated);
      socket.off('breakout:participant-joined', handleRoomJoined);
      socket.off('breakout:room-closed', handleRoomClosed);
    };
  }, [meetingId]);

  const fetchBreakoutRooms = async () => {
    try {
      const response = await meetingsAPI.getBreakoutRooms(meetingId);
      if (response.data?.success && response.data?.data?.rooms) {
        setRooms(response.data.data.rooms);
      }
    } catch (error) {
      console.error('Error fetching breakout rooms:', error);
    }
  };

  // Timer countdown
  useEffect(() => {
    const interval = setInterval(() => {
      setTimer(prev => {
        if (prev.seconds === 0) {
          if (prev.minutes === 0) {
            clearInterval(interval);
            toast('Breakout session time is up!', { icon: '⏰' });
            return prev;
          }
          return { minutes: prev.minutes - 1, seconds: 59 };
        }
        return { ...prev, seconds: prev.seconds - 1 };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleCreateRooms = async () => {
    if (loading) return;
    
    setLoading(true);
    try {
      const response = await meetingsAPI.createBreakoutRooms(meetingId, {
        numberOfRooms: roomCount,
        duration: 15,
        assignmentType: assignmentType === 'auto' ? 'automatic' : assignmentType,
        participants: assignmentType === 'auto' ? participants.map(p => p.id) : []
      });

      if (response.data?.success) {
        setShowCreateModal(false);
        fetchBreakoutRooms();
        toast.success(`${roomCount} breakout rooms created!`);
      }
    } catch (error) {
      console.error('Error creating breakout rooms:', error);
      toast.error(error.response?.data?.message || 'Failed to create breakout rooms');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = async (roomId) => {
    try {
      const response = await meetingsAPI.joinBreakoutRoom(meetingId, roomId);
      if (response.data?.success) {
        toast.success('Joined breakout room');
        fetchBreakoutRooms();
      }
    } catch (error) {
      console.error('Error joining room:', error);
      toast.error(error.response?.data?.message || 'Failed to join room');
    }
  };

  const handleCloseRoom = async (roomId) => {
    if (!window.confirm('Are you sure you want to close this breakout room?')) return;
    
    try {
      const response = await meetingsAPI.closeBreakoutRoom(meetingId, roomId);
      if (response.data?.success) {
        toast.success('Breakout room closed');
        fetchBreakoutRooms();
      }
    } catch (error) {
      console.error('Error closing room:', error);
      toast.error(error.response?.data?.message || 'Failed to close room');
    }
  };

  const handleCloseAllRooms = async () => {
    if (!window.confirm('Are you sure you want to close all breakout rooms?')) return;
    
    try {
      const closePromises = rooms.map(room => 
        meetingsAPI.closeBreakoutRoom(meetingId, room._id)
      );
      await Promise.all(closePromises);
      setRooms([]);
      toast.success('All breakout rooms closed');
    } catch (error) {
      console.error('Error closing rooms:', error);
      toast.error('Failed to close all rooms');
    }
  };

  const handleBroadcast = async (message) => {
    if (!message.trim()) return;
    
    try {
      const response = await meetingsAPI.broadcastToBreakoutRooms(meetingId, message);
      if (response.data?.success) {
        toast.success('Message broadcasted to all rooms');
      }
    } catch (error) {
      console.error('Error broadcasting:', error);
      toast.error('Failed to broadcast message');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0d59f2]/20 via-purple-900/40 to-indigo-950/60">
      {/* Create Rooms Modal */}
      <GlassModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create Breakout Rooms"
        size="lg"
      >
        <div className="space-y-6">
          {/* Room Count */}
          <div>
            <label className="block text-sm font-medium mb-3 text-white">Number of rooms (2-10)</label>
            <div className="flex items-center gap-4">
              <input
                type="range"
                min="2"
                max="10"
                value={roomCount}
                onChange={(e) => setRoomCount(parseInt(e.target.value))}
                className="flex-1 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-primary"
              />
              <span className="text-xl font-bold bg-primary/20 text-primary px-3 py-1 rounded-lg border border-primary/30">
                {roomCount}
              </span>
            </div>
          </div>

          {/* Assignment Logic */}
          <div>
            <label className="block text-sm font-medium mb-3 text-white">Assignment Logic</label>
            <div className="grid grid-cols-1 gap-3">
              <button
                onClick={() => setAssignmentType('auto')}
                className={`flex items-center gap-4 p-4 rounded-lg border text-left transition-all ${
                  assignmentType === 'auto'
                    ? 'border-primary bg-primary/10'
                    : 'border-slate-700 bg-transparent hover:bg-white/5'
                }`}
              >
                <span className="material-symbols-outlined text-primary">auto_awesome</span>
                <div>
                  <p className="font-semibold text-sm text-white">Assign Automatically</p>
                  <p className="text-xs text-slate-400">
                    Evenly split {participants.length} participants across {roomCount} rooms
                  </p>
                </div>
              </button>

              <button
                onClick={() => setAssignmentType('manual')}
                className={`flex items-center gap-4 p-4 rounded-lg border text-left transition-all ${
                  assignmentType === 'manual'
                    ? 'border-primary bg-primary/10'
                    : 'border-slate-700 bg-transparent hover:bg-white/5'
                }`}
              >
                <span className="material-symbols-outlined text-slate-400">person_add</span>
                <div>
                  <p className="font-semibold text-sm text-white">Assign Manually</p>
                  <p className="text-xs text-slate-400">Choose which participants go into each room</p>
                </div>
              </button>

              <button
                onClick={() => setAssignmentType('choose')}
                className={`flex items-center gap-4 p-4 rounded-lg border text-left transition-all ${
                  assignmentType === 'choose'
                    ? 'border-primary bg-primary/10'
                    : 'border-slate-700 bg-transparent hover:bg-white/5'
                }`}
              >
                <span className="material-symbols-outlined text-slate-400">touch_app</span>
                <div>
                  <p className="font-semibold text-sm text-white">Let Participants Choose</p>
                  <p className="text-xs text-slate-400">Participants can join any room they prefer</p>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex gap-3 pt-6 mt-6 border-t border-white/10">
          <button
            onClick={handleCreateRooms}
            disabled={loading}
            className="flex-1 py-3 px-4 rounded-lg bg-primary text-white font-bold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Creating...' : 'Create & Open Rooms'}
          </button>
          <button
            onClick={() => setShowCreateModal(false)}
            disabled={loading}
            className="px-6 py-3 rounded-lg border border-slate-700 font-medium hover:bg-white/5 transition-all text-white disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      </GlassModal>

      {/* Main View */}
      <div className="relative flex flex-col min-h-screen">
        {/* Top Navigation Bar */}
        <header className="backdrop-blur-[16px] bg-[rgba(15,22,35,0.7)] sticky top-0 z-40 border-b border-white/5 px-6 py-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="bg-primary/20 p-2 rounded-lg">
                <span className="material-symbols-outlined text-primary leading-none">grid_view</span>
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-white">Breakout Sessions</h1>
                <div className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <p className="text-slate-400 text-xs font-medium">
                    {participants.length} Participants • {rooms.length} Rooms Active
                  </p>
                </div>
              </div>
            </div>

            {/* Timer & Actions */}
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-3 bg-primary/10 border border-primary/20 px-4 py-2 rounded-xl">
                <span className="material-symbols-outlined text-primary text-sm">timer</span>
                <div className="flex gap-1 font-mono text-xl font-bold tracking-wider text-primary">
                  <span>{String(timer.minutes).padStart(2, '0')}</span>
                  <span className="animate-pulse">:</span>
                  <span>{String(timer.seconds).padStart(2, '0')}</span>
                </div>
              </div>

              <div className="h-8 w-[1px] bg-slate-700"></div>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    const message = prompt('Enter broadcast message:');
                    if (message) handleBroadcast(message);
                  }}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 transition-all text-sm font-bold border border-slate-700 text-white"
                >
                  <span className="material-symbols-outlined text-sm">campaign</span>
                  Broadcast
                </button>
                <button
                  onClick={handleCloseAllRooms}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white transition-all text-sm font-bold border border-rose-500/20"
                >
                  <span className="material-symbols-outlined text-sm">cancel</span>
                  Close All
                </button>
              </div>

              <button
                onClick={onClose}
                className="size-10 rounded-full bg-gradient-to-br from-primary to-purple-600 border-2 border-white/10 shadow-lg cursor-pointer flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-white text-sm">close</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-6 lg:p-10 max-w-7xl mx-auto w-full">
          {/* Quick Actions & Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <div className="flex gap-2">
              <button
                onClick={() => setActiveTab('overview')}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors ${
                  activeTab === 'overview'
                    ? 'bg-primary text-white shadow-lg shadow-primary/20'
                    : 'hover:bg-white/5 text-slate-400'
                }`}
              >
                Overview
              </button>
              <button
                onClick={() => setActiveTab('participants')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === 'participants'
                    ? 'bg-primary text-white shadow-lg shadow-primary/20'
                    : 'hover:bg-white/5 text-slate-400'
                }`}
              >
                Participants
              </button>
              <button
                onClick={() => setActiveTab('settings')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === 'settings'
                    ? 'bg-primary text-white shadow-lg shadow-primary/20'
                    : 'hover:bg-white/5 text-slate-400'
                }`}
              >
                Settings
              </button>
            </div>

            {rooms.length === 0 && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg border border-dashed border-slate-600 text-slate-400 hover:border-primary hover:text-primary transition-all text-sm font-medium"
              >
                <span className="material-symbols-outlined text-sm">add</span>
                Create Breakout Rooms
              </button>
            )}
          </div>

          {/* Room Grid */}
          {rooms.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {rooms.map((room) => (
                <div
                  key={room._id}
                  className={`backdrop-blur-[12px] bg-white/5 rounded-xl overflow-hidden border transition-all ${
                    room.helpRequested
                      ? 'border-amber-500/50 shadow-lg shadow-amber-500/10'
                      : 'border-white/10 hover:border-primary/50'
                  }`}
                >
                  <div className={`p-5 border-b border-white/5 ${room.helpRequested ? 'bg-amber-500/5' : ''}`}>
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-bold text-lg text-white hover:text-primary transition-colors">
                        {room.name}
                      </h3>
                      {room.helpRequested && (
                        <span className="bg-amber-500 text-black text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider animate-pulse">
                          Help Requested
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-slate-400">
                      <span className="material-symbols-outlined text-sm">groups</span>
                      <span className="text-sm font-medium">{room.participants?.length || 0} Participants</span>
                    </div>
                  </div>

                  <div className="p-5">
                    {/* Participant Avatars */}
                    <div className="flex -space-x-3 mb-6">
                      {room.participants?.slice(0, 4).map((participant, idx) => {
                        const user = participant.user || participant;
                        return user.avatar ? (
                          <img
                            key={idx}
                            className="size-8 rounded-full border-2 border-[#0f1623] object-cover"
                            src={getAvatarUrl(user.avatar)}
                            alt={user.name || user.handle}
                          />
                        ) : (
                          <div
                            key={idx}
                            className="size-8 rounded-full border-2 border-[#0f1623] bg-slate-700 flex items-center justify-center text-xs font-bold text-white"
                          >
                            {(user.name || user.handle)?.[0]?.toUpperCase() || 'U'}
                          </div>
                        );
                      })}
                      {room.participants?.length > 4 && (
                        <div className="size-8 rounded-full border-2 border-[#0f1623] bg-primary flex items-center justify-center text-[10px] font-bold text-white">
                          +{room.participants.length - 4}
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleJoinRoom(room._id)}
                        className="flex-1 py-2 rounded-lg bg-primary/20 text-primary border border-primary/30 text-sm font-bold hover:bg-primary hover:text-white transition-all"
                      >
                        Join
                      </button>
                      <button 
                        onClick={() => handleCloseRoom(room._id)}
                        className="p-2 rounded-lg bg-slate-800 border border-slate-700 hover:bg-red-500/20 hover:border-red-500/30 hover:text-red-500 transition-all"
                        title="Close room"
                      >
                        <span className="material-symbols-outlined text-sm text-white">close</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20">
              <div className="w-24 h-24 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-6">
                <span className="material-symbols-outlined text-5xl text-primary">grid_view</span>
              </div>
              <h3 className="text-2xl font-bold text-white mb-2">No Breakout Rooms Yet</h3>
              <p className="text-slate-400 mb-6">Create breakout rooms to split participants into smaller groups</p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="px-6 py-3 rounded-lg bg-primary text-white font-bold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20"
              >
                Create Breakout Rooms
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

BreakoutRoomsView.propTypes = {
  meetingId: PropTypes.string.isRequired,
  participants: PropTypes.array.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default BreakoutRoomsView;
