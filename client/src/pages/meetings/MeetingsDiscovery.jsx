/**
 * MeetingsDiscovery Component
 * 
 * Enhanced discovery page for meetings, webinars, classes, and events
 * Redesigned to match Google Stitch Meetings design specifications
 * 
 * Design: screens/meetings/browse_meetings/code.html
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import meetingsAPI from '../../services/meetingsAPI';
import socketService from '../../services/socketService';
import CreateMeetingModal from '../../components/meetings/CreateMeetingModal';
import MeetingCodeModal from '../../components/meetings/MeetingCodeModal';
import MeetingCard from '../../components/meetings/MeetingCard';
import ConfirmModal from '../../components/common/ConfirmModal';
import { getAvatarUrl } from '../../utils/avatarUtils';
import toast from 'react-hot-toast';

const MeetingsDiscovery = () => {
  const navigate = useNavigate();
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Sessions');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState(null);
  const [alertModal, setAlertModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  const categories = ['All Sessions', 'Design & UX', 'Engineering', 'Marketing', 'Product Strategy'];

  useEffect(() => {
    fetchMeetings();
    
    // WebSocket listeners for real-time updates
    const socket = socketService.getSocket();
    if (!socket) return;

    const handleMeetingCreated = (data) => {
      console.log('[MeetingsDiscovery] New meeting created:', data.meeting);
      setMeetings(prev => [data.meeting, ...prev]);
      toast('New meeting available!', { icon: '🎉', duration: 3000 });
    };

    const handleMeetingEnded = (data) => {
      console.log('[MeetingsDiscovery] Meeting ended:', data.meetingId);
      setMeetings(prev => prev.filter(m => m._id !== data.meetingId));
    };

    socket.on('meeting:created', handleMeetingCreated);
    socket.on('meeting:ended', handleMeetingEnded);

    return () => {
      socket.off('meeting:created', handleMeetingCreated);
      socket.off('meeting:ended', handleMeetingEnded);
    };
  }, []);

  const fetchMeetings = async () => {
    try {
      setLoading(true);
      const response = await meetingsAPI.getMeetings();
      
      if (response.data?.meetings) {
        setMeetings(response.data.meetings);
      } else {
        setMeetings([]);
      }
    } catch (error) {
      console.error('[MeetingsDiscovery] Error fetching meetings:', error);
      setAlertModal({
        isOpen: true,
        title: 'Error',
        message: 'Failed to load meetings. Please try again.',
        confirmText: 'OK',
        confirmButtonClass: 'bg-red-500 hover:bg-red-600',
        onConfirm: () => setAlertModal({ ...alertModal, isOpen: false })
      });
      setMeetings([]);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinMeeting = async (meeting) => {
    // If private meeting, show code modal
    if (!meeting.isPublic) {
      setSelectedMeeting(meeting);
      setShowCodeModal(true);
      return;
    }
    
    // Public meeting - join directly
    navigate(`/meetings/${meeting._id}/join`);
  };

  const handleCodeSubmit = async (code) => {
    try {
      // Verify code by attempting to join
      const response = await meetingsAPI.joinMeeting(selectedMeeting._id, { code });
      
      if (response.success || response.data?.success || response.data?.meeting || response.meeting) {
        setShowCodeModal(false);
        navigate(`/meetings/${selectedMeeting._id}/join`);
      }
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Invalid meeting code');
    }
  };

  const handleMeetingCreated = async (meetingData) => {
    try {
      const response = await meetingsAPI.createMeeting(meetingData);
      const newMeeting = response.data?.meeting;
      
      if (!newMeeting || !newMeeting._id) {
        toast.error('Meeting created but data is invalid');
        return;
      }
      
      toast.success('Meeting created! Joining now...');
      setShowCreateModal(false);
      navigate(`/meetings/${newMeeting._id}`);
    } catch (error) {
      console.error('[MeetingsDiscovery] Error creating meeting:', error);
      toast.error(error.response?.data?.message || 'Failed to create meeting');
    }
  };

  const filteredMeetings = meetings.filter(meeting =>
    meeting.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    meeting.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getMeetingStatus = (meeting) => {
    if (meeting.isActive && meeting.memberCount > 0) {
      return { type: 'live', label: 'Live Now', color: 'bg-red-500/90' };
    } else if (meeting.isActive) {
      return { type: 'upcoming', label: 'Upcoming • 2:00 PM', color: 'bg-yellow-500/90' };
    } else if (meeting.recordings && meeting.recordings.length > 0) {
      return { type: 'webinar', label: 'Webinar', color: 'bg-purple-500/90' };
    }
    return { type: 'upcoming', label: 'Upcoming', color: 'bg-yellow-500/90' };
  };

  return (
    <div className="bg-background-light dark:bg-background-dark font-display text-slate-900 dark:text-slate-100 min-h-screen relative overflow-x-hidden">
      {/* Subtle Background Glows */}
      <div className="fixed top-[-10%] left-[-10%] w-[40%] h-[40%] pointer-events-none" style={{
        background: 'radial-gradient(circle at 50% 50%, rgba(53, 118, 248, 0.15) 0%, transparent 70%)'
      }}></div>
      <div className="fixed bottom-[-10%] right-[-10%] w-[40%] h-[40%] pointer-events-none" style={{
        background: 'radial-gradient(circle at 50% 50%, rgba(53, 118, 248, 0.15) 0%, transparent 70%)'
      }}></div>

      <div className="relative flex min-h-screen w-full flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-background-dark/80 backdrop-blur-md px-6 lg:px-20 py-4">
          <div className="max-w-[1400px] mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-6">
              <button
                onClick={() => navigate('/meetings')}
                className="flex items-center justify-center size-10 rounded-full hover:bg-white/10 transition-colors text-slate-400 hover:text-white"
              >
                <span className="material-symbols-outlined">arrow_back</span>
              </button>
              <div className="flex items-center gap-3">
                <div className="size-8 bg-primary rounded-lg flex items-center justify-center">
                  <span className="material-symbols-outlined text-white text-xl">layers</span>
                </div>
                <h1 className="text-xl font-bold tracking-tight hidden sm:block">Discover Meetings</h1>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <nav className="hidden md:flex items-center gap-6 mr-4">
                <a className="text-sm font-medium text-slate-400 hover:text-white transition-colors" href="#">Recordings</a>
                <a className="text-sm font-medium text-slate-400 hover:text-white transition-colors" href="#">Schedule</a>
              </nav>
              <button
                onClick={() => setShowCreateModal(true)}
                className="bg-gradient-to-r from-primary to-[#1d4ed8] flex items-center gap-2 px-5 py-2.5 rounded-lg text-white text-sm font-bold shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all"
              >
                <span className="material-symbols-outlined text-[20px]">add</span>
                <span>Create Meeting</span>
              </button>
              <div className="size-10 rounded-full border-2 border-primary/30 p-0.5">
                <img
                  alt="User profile"
                  className="size-full rounded-full object-cover"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuD2pFtHBhDq68r9qqiS_eHuDRckFi_0zoEWSjXRvdTlPM7Rv9tg8foIK6RaBmtyyoOBzpkyVw7c1lHKGa7_cORqYOI4_0FfejeIhLytz1HOSyUcwK0gT8vezaL49OPVzEl8uy1BhLvOSiaXc5V58a4175HMfDKzNYJxoMg1eEipkD0alHFOowh7u_LLKUHmaAymRquW814ZccrCCd24bSdZ2l0sh9MjTQus2fPr0fg1WyGOVVw0VLgyQYCalLM6Z9OQF-8Xzg3D5cey"
                />
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 px-6 lg:px-20 py-8 max-w-[1400px] mx-auto w-full">
          {/* Search & Controls Bar */}
          <section className="mb-10 flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400">
                <span className="material-symbols-outlined">search</span>
              </div>
              <input
                className="w-full h-14 pl-12 pr-4 backdrop-blur-md bg-white/5 dark:bg-white/5 border border-white/10 rounded-xl text-white placeholder:text-slate-500 focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all outline-none"
                placeholder="Search by title, host, or keyword..."
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <button className="flex items-center justify-center gap-2 px-6 h-14 backdrop-blur-md bg-white/5 dark:bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-colors">
              <span className="material-symbols-outlined text-slate-400">tune</span>
              <span className="font-medium">Filters</span>
              <span className="bg-primary/20 text-primary text-xs px-2 py-0.5 rounded-full font-bold ml-1">3</span>
            </button>
          </section>

          {/* Quick Category Tabs */}
          <div className="flex gap-3 mb-8 overflow-x-auto pb-2 no-scrollbar">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`whitespace-nowrap px-5 py-2 rounded-full text-sm font-medium transition-colors ${
                  selectedCategory === category
                    ? 'bg-primary text-white'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {/* Meetings Grid */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 animate-pulse">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="backdrop-blur-md bg-white/5 border border-white/10 rounded-xl p-5 h-64 flex flex-col justify-between">
                  <div className="flex justify-between items-start">
                    <div className="h-6 w-3/4 bg-slate-700/50 rounded-lg"></div>
                    <div className="h-5 w-16 bg-slate-700/40 rounded-full"></div>
                  </div>
                  <div className="space-y-2">
                    <div className="h-4 w-full bg-slate-700/30 rounded"></div>
                    <div className="h-4 w-2/3 bg-slate-700/30 rounded"></div>
                  </div>
                  <div className="flex items-center gap-3 pt-4 border-t border-white/5">
                    <div className="w-9 h-9 rounded-full bg-slate-700/50"></div>
                    <div className="h-4 w-24 bg-slate-700/40 rounded"></div>
                  </div>
                  <div className="h-10 w-full bg-primary/20 rounded-lg"></div>
                </div>
              ))}
            </div>
          ) : filteredMeetings.length === 0 ? (
            <div className="backdrop-blur-md bg-white/5 dark:bg-white/5 border border-white/10 rounded-xl p-12 text-center">
              <div className="text-6xl mb-4">📅</div>
              <p className="text-white/70 text-lg">No meetings found</p>
              <p className="text-white/50 mt-2">Try adjusting your filters or create a new meeting!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredMeetings.map((meeting) => {
                const status = getMeetingStatus(meeting);
                
                return (
                  <div
                    key={meeting._id}
                    className="backdrop-blur-md bg-white/5 dark:bg-white/5 border border-white/10 rounded-xl overflow-hidden flex flex-col hover:border-primary/50 transition-all group cursor-pointer"
                  >
                    <div className="relative aspect-video">
                      <img
                        alt={meeting.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuDkWgkm1XqcRaTYVPwUe3gI7i3U0HdJxGgMSHYVbi4Khf8hS3Grfxs2lJE-OgszgkUnkueYubqNSYoZpeMBsfShOkFkkORgvO_5Bd5ZjAqjt_jHk1-QbO7TXQX34TlGoSC8If2O7OlkbGMNEs54WQZz-s655ElK5SKW16IwEj7ap91jiZZx2Z1kngiBYL1FPg-utJlVApiMFLGlBT2XdtMdAuTXXhqOR7p9cbEIvnxDtQgq9Z142_8YlQBrilaZM_k6NzZZY4uKxCTM"
                      />
                      <div className={`absolute top-3 right-3 ${status.color} text-white text-[10px] font-bold px-2 py-1 rounded-md flex items-center gap-1 uppercase tracking-wider backdrop-blur-sm`}>
                        {status.type === 'live' && <span className="size-1.5 rounded-full bg-white animate-pulse"></span>}
                        {status.label}
                      </div>
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <div className="flex items-center gap-2 mb-3">
                        {meeting.creator?.avatar ? (
                          <img
                            alt={meeting.creator.name}
                            className="size-6 rounded-full"
                            src={getAvatarUrl(meeting.creator.avatar)}
                          />
                        ) : (
                          <div className="size-6 rounded-full bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center text-xs font-bold text-white">
                            {meeting.creator?.name?.[0]?.toUpperCase() || 'U'}
                          </div>
                        )}
                        <span className="text-xs text-slate-400">
                          Hosted by {meeting.creator?.name || meeting.creator?.handle || 'Unknown'}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold mb-2 group-hover:text-primary transition-colors">
                        {meeting.name}
                      </h3>
                      <p className="text-sm text-slate-400 line-clamp-2 mb-4">
                        {meeting.description || 'No description provided'}
                      </p>
                      <div className="mt-auto pt-4 border-t border-white/5 flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-slate-400">
                          <span className="material-symbols-outlined text-sm">groups</span>
                          <span className="text-xs font-medium">{meeting.memberCount || 0} joined</span>
                        </div>
                        <button
                          onClick={() => handleJoinMeeting(meeting)}
                          className="text-primary text-xs font-bold flex items-center gap-1"
                        >
                          {!meeting.isPublic && <span className="material-symbols-outlined text-xs">lock</span>}
                          JOIN <span className="material-symbols-outlined text-sm">arrow_forward</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>

        {/* Fixed Bottom Floating Navigation (Mobile Only) */}
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 md:hidden backdrop-blur-md bg-white/5 dark:bg-white/5 border border-white/10 rounded-full px-6 py-3 flex gap-8 shadow-2xl z-50">
          <button className="text-primary"><span className="material-symbols-outlined">explore</span></button>
          <button className="text-slate-400"><span className="material-symbols-outlined">event</span></button>
          <button className="text-slate-400"><span className="material-symbols-outlined">videocam</span></button>
          <button className="text-slate-400"><span className="material-symbols-outlined">settings</span></button>
        </div>
      </div>

      {/* Create Meeting Modal */}
      <CreateMeetingModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreate={handleMeetingCreated}
      />

      {/* Meeting Code Modal */}
      <MeetingCodeModal
        isOpen={showCodeModal}
        onClose={() => {
          setShowCodeModal(false);
          setSelectedMeeting(null);
        }}
        onSubmit={handleCodeSubmit}
        meetingName={selectedMeeting?.name || ''}
      />
    </div>
  );
};

export default MeetingsDiscovery;
