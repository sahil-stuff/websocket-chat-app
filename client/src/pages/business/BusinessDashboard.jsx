import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import MainLayout from '../../components/layouts/MainLayout';
import AnalyticsChart from '../../components/business/AnalyticsChart';
import PromotionCard from '../../components/business/PromotionCard';
import ReviewCard from '../../components/business/ReviewCard';
import GlassModal from '../../components/ui/GlassModal';
import CreateMeetingModal from '../../components/meetings/CreateMeetingModal';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function BusinessDashboard() {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  
  const [business, setBusiness] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [stories, setStories] = useState([]);
  const [events, setEvents] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [createPromotionOpen, setCreatePromotionOpen] = useState(false);
  const [createStoryOpen, setCreateStoryOpen] = useState(false);
  const [createMeetingOpen, setCreateMeetingOpen] = useState(false);
  const [storyFile, setStoryFile] = useState(null);
  const [storyCaption, setStoryCaption] = useState('');

  useEffect(() => {
    loadBusinessData();
  }, []);

  const loadBusinessData = async () => {
    try {
      setLoading(true);
      
      // Load business owned by current user
      const businessResponse = await api.get('/businesses/my-business');
      
      if (businessResponse.success && businessResponse.data?.business) {
        const businessData = businessResponse.data.business;
        setBusiness(businessData);
        
        // Load secondary resources in parallel for fast rendering
        const [
          analyticsRes,
          reviewsRes,
          promotionsRes,
          storiesRes,
          eventsRes,
          meetingsRes
        ] = await Promise.allSettled([
          api.get(`/businesses/${businessData._id}/analytics`),
          api.get(`/businesses/${businessData._id}/reviews`),
          api.get(`/businesses/${businessData._id}/promotions`),
          api.get(`/businesses/${businessData._id}/stories`),
          api.get(`/businesses/${businessData._id}/events`),
          api.get(`/businesses/${businessData._id}/meetings`),
        ]);

        if (analyticsRes.status === 'fulfilled' && analyticsRes.value?.success) {
          setAnalytics(analyticsRes.value.data?.analytics || analyticsRes.value.analytics);
        }
        if (reviewsRes.status === 'fulfilled' && reviewsRes.value?.success) {
          setReviews(reviewsRes.value.data?.reviews || reviewsRes.value.reviews || []);
        }
        if (promotionsRes.status === 'fulfilled' && promotionsRes.value?.success) {
          setPromotions(promotionsRes.value.data?.promotions || promotionsRes.value.promotions || []);
        }
        if (storiesRes.status === 'fulfilled' && storiesRes.value?.success) {
          setStories(storiesRes.value.data?.stories || storiesRes.value.stories || []);
        }
        if (eventsRes.status === 'fulfilled' && eventsRes.value?.success) {
          setEvents(eventsRes.value.data?.events || eventsRes.value.events || []);
        }
        if (meetingsRes.status === 'fulfilled' && meetingsRes.value?.success) {
          setMeetings(meetingsRes.value.data?.meetings || meetingsRes.value.meetings || []);
        }
      }
    } catch (error) {
      console.error('Failed to load business data:', error);
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePromotion = async (promotionData) => {
    try {
      const response = await api.post(`/businesses/${business._id}/promotions`, promotionData);
      
      if (response.success) {
        toast.success('Promotion created successfully!');
        setCreatePromotionOpen(false);
        loadBusinessData();
      }
    } catch (error) {
      console.error('Failed to create promotion:', error);
      toast.error('Failed to create promotion');
    }
  };

  const handleCreateStory = async (e) => {
    e.preventDefault();
    if (!storyFile) return toast.error('Please select an image or video');
    
    try {
      const formData = new FormData();
      formData.append('media', storyFile);
      formData.append('caption', storyCaption);
      formData.append('type', storyFile.type.startsWith('video/') ? 'video' : 'image');
      
      const response = await api.post(`/businesses/${business._id}/stories`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      if (response.success) {
        toast.success('Story created successfully!');
        setCreateStoryOpen(false);
        setStoryFile(null);
        setStoryCaption('');
        loadBusinessData();
      }
    } catch (error) {
      console.error('Failed to create story:', error);
      toast.error('Failed to create story');
    }
  };

  const toggleMapVisibility = async () => {
    try {
      const response = await api.put(`/businesses/${business._id}`, {
        mapVisibility: business.mapVisibility === false ? true : false
      });
      if (response.success) {
        setBusiness(prev => ({ ...prev, mapVisibility: prev.mapVisibility === false ? true : false }));
        toast.success(`Business is now ${business.mapVisibility === false ? 'visible' : 'hidden'} on the map`);
      }
    } catch (error) {
      console.error('Failed to update visibility:', error);
      toast.error('Failed to update visibility');
    }
  };

  const handleCreateMeeting = async (meetingData) => {
    try {
      const response = await api.post(`/businesses/${business._id}/meetings`, meetingData);
      const newMeeting = response.data?.meeting;
      
      if (!newMeeting || !newMeeting._id) {
        toast.error('Meeting created but data is invalid');
        return;
      }
      
      toast.success('Meeting created successfully!');
      setCreateMeetingOpen(false);
      loadBusinessData();
    } catch (error) {
      console.error('Error creating meeting:', error);
      toast.error('Failed to create meeting');
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-pulse space-y-8">
          {/* Header Skeleton */}
          <div className="flex justify-between items-center backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-slate-700/50"></div>
              <div className="space-y-2">
                <div className="h-6 w-48 bg-slate-700/50 rounded-lg"></div>
                <div className="h-4 w-32 bg-slate-700/30 rounded"></div>
              </div>
            </div>
            <div className="h-10 w-32 bg-blue-600/30 rounded-xl"></div>
          </div>

          {/* Stat Cards Skeleton Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6 space-y-3">
                <div className="flex justify-between items-center">
                  <div className="h-4 w-24 bg-slate-700/40 rounded"></div>
                  <div className="w-8 h-8 rounded-xl bg-slate-700/50"></div>
                </div>
                <div className="h-8 w-32 bg-slate-700/60 rounded-lg"></div>
                <div className="h-3 w-20 bg-slate-700/30 rounded"></div>
              </div>
            ))}
          </div>

          {/* Chart & Activity Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6 h-80 flex flex-col justify-between">
              <div className="h-6 w-40 bg-slate-700/50 rounded-lg"></div>
              <div className="h-48 w-full bg-slate-700/20 rounded-xl"></div>
            </div>
            <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6 h-80 space-y-4">
              <div className="h-6 w-32 bg-slate-700/50 rounded-lg"></div>
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 w-full bg-slate-700/30 rounded-xl"></div>
              ))}
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (!business) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center max-w-md">
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center">
              <span className="material-symbols-outlined text-white text-5xl">store</span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
              No Business Found
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              You don't have a business registered yet. Create one to start managing your presence.
            </p>
            <button
              onClick={() => navigate('/business/create')}
              className="px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-semibold transition-colors"
            >
              Create Business
            </button>
          </div>
        </div>
      </MainLayout>
    );
  }

  const stats = [
    {
      label: 'Total Views',
      value: analytics?.totalViews || 0,
      icon: 'visibility',
      color: 'blue',
      change: '+12%'
    },
    {
      label: 'Check-ins',
      value: analytics?.totalCheckIns || 0,
      icon: 'location_on',
      color: 'green',
      change: '+8%'
    },
    {
      label: 'Reviews',
      value: reviews.length,
      icon: 'rate_review',
      color: 'purple',
      change: '+5%'
    },
    {
      label: 'Avg Rating',
      value: business.rating?.toFixed(1) || '0.0',
      icon: 'star',
      color: 'yellow',
      change: '+0.2'
    }
  ];

  return (
    <MainLayout>
      <div className="min-h-screen bg-background-light dark:bg-background-dark">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
                  Business Dashboard
                </h1>
                <p className="text-slate-600 dark:text-slate-400">
                  Manage your business presence and track performance
                </p>
              </div>
              <button
                onClick={() => navigate(`/business/${business._id}`)}
                className="px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-semibold transition-colors flex items-center gap-2"
              >
                <span className="material-symbols-outlined">visibility</span>
                View Public Page
              </button>
            </div>

            {/* Business Info Card */}
            <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 p-6">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-xl bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center">
                  <span className="material-symbols-outlined text-white text-4xl">store</span>
                </div>
                <div className="flex-1">
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">
                    {business.name}
                  </h2>
                  <p className="text-slate-600 dark:text-slate-400">
                    {business.category} • {business.address?.city}
                  </p>
                </div>
                <button
                  onClick={toggleMapVisibility}
                  className={`px-4 py-2 rounded-lg font-semibold flex items-center gap-2 transition-colors ${
                    business.mapVisibility !== false
                      ? 'bg-green-500/10 text-green-600 hover:bg-green-500/20'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                  title={business.mapVisibility !== false ? "Visible on map" : "Hidden from map"}
                >
                  <span className="material-symbols-outlined text-lg">
                    {business.mapVisibility !== false ? 'visibility' : 'visibility_off'}
                  </span>
                  {business.mapVisibility !== false ? 'Map Visible' : 'Map Hidden'}
                </button>
                <button
                  onClick={() => navigate('/business/edit')}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-lg">edit</span>
                  Edit
                </button>
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            {stats.map((stat, index) => (
              <div
                key={index}
                className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 p-6"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-12 h-12 rounded-xl bg-${stat.color}-500/20 flex items-center justify-center`}>
                    <span className={`material-symbols-outlined text-${stat.color}-500 text-2xl`}>
                      {stat.icon}
                    </span>
                  </div>
                  <span className="text-green-600 dark:text-green-400 text-sm font-semibold">
                    {stat.change}
                  </span>
                </div>
                <p className="text-3xl font-bold text-slate-900 dark:text-white mb-1">
                  {stat.value}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 mb-6">
            <div className="flex border-b border-slate-200/50 dark:border-white/10">
              <button
                onClick={() => setActiveTab('overview')}
                className={`flex-1 px-6 py-4 font-semibold transition-colors ${
                  activeTab === 'overview'
                    ? 'text-[#0d59f2] border-b-2 border-[#0d59f2]'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Overview
              </button>
              <button
                onClick={() => setActiveTab('reviews')}
                className={`flex-1 px-6 py-4 font-semibold transition-colors ${
                  activeTab === 'reviews'
                    ? 'text-[#0d59f2] border-b-2 border-[#0d59f2]'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Reviews ({reviews.length})
              </button>
              <button
                onClick={() => setActiveTab('promotions')}
                className={`flex-1 px-6 py-4 font-semibold transition-colors ${
                  activeTab === 'promotions'
                    ? 'text-[#0d59f2] border-b-2 border-[#0d59f2]'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Promotions ({promotions.length})
              </button>
              <button
                onClick={() => setActiveTab('stories')}
                className={`flex-1 px-6 py-4 font-semibold transition-colors ${
                  activeTab === 'stories'
                    ? 'text-[#0d59f2] border-b-2 border-[#0d59f2]'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Stories ({stories.length})
              </button>
              <button
                onClick={() => setActiveTab('events')}
                className={`flex-1 px-6 py-4 font-semibold transition-colors ${
                  activeTab === 'events'
                    ? 'text-[#0d59f2] border-b-2 border-[#0d59f2]'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Events ({events.length})
              </button>
              <button
                onClick={() => setActiveTab('meetings')}
                className={`flex-1 px-6 py-4 font-semibold transition-colors ${
                  activeTab === 'meetings'
                    ? 'text-[#0d59f2] border-b-2 border-[#0d59f2]'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Meetings ({meetings.length})
              </button>
            </div>

            <div className="p-6">
              {/* Overview Tab */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <AnalyticsChart data={analytics} />
                  
                  {/* Recent Activity */}
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
                      Recent Activity
                    </h3>
                    <div className="space-y-3">
                      {analytics?.recentActivity?.slice(0, 5).map((activity, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg"
                        >
                          <span className="material-symbols-outlined text-slate-400">
                            {activity.type === 'view' ? 'visibility' : 
                             activity.type === 'checkin' ? 'location_on' : 'rate_review'}
                          </span>
                          <div className="flex-1">
                            <p className="text-sm text-slate-700 dark:text-slate-300">
                              {activity.description}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {new Date(activity.timestamp).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      )) || (
                        <p className="text-center text-slate-500 dark:text-slate-400 py-8">
                          No recent activity
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Reviews Tab */}
              {activeTab === 'reviews' && (
                <div className="space-y-4">
                  {reviews.length === 0 ? (
                    <div className="text-center py-12">
                      <span className="material-symbols-outlined text-slate-400 text-6xl mb-4">rate_review</span>
                      <p className="text-slate-600 dark:text-slate-400">No reviews yet</p>
                    </div>
                  ) : (
                    reviews.map((review) => (
                      <ReviewCard key={review._id} review={review} />
                    ))
                  )}
                </div>
              )}

              {/* Promotions Tab */}
              {activeTab === 'promotions' && (
                <div>
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                      Active Promotions
                    </h3>
                    <button
                      onClick={() => setCreatePromotionOpen(true)}
                      className="px-4 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-lg font-semibold transition-colors flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined">add</span>
                      Create Promotion
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {promotions.length === 0 ? (
                      <div className="col-span-full text-center py-12">
                        <span className="material-symbols-outlined text-slate-400 text-6xl mb-4">local_offer</span>
                        <p className="text-slate-600 dark:text-slate-400 mb-4">No promotions yet</p>
                        <button
                          onClick={() => setCreatePromotionOpen(true)}
                          className="px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-semibold transition-colors"
                        >
                          Create Your First Promotion
                        </button>
                      </div>
                    ) : (
                      promotions.map((promotion) => (
                        <PromotionCard key={promotion._id} promotion={promotion} />
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Stories Tab */}
              {activeTab === 'stories' && (
                <div>
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                      Active Stories
                    </h3>
                    <button
                      onClick={() => setCreateStoryOpen(true)}
                      className="px-4 py-2 bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white rounded-lg font-semibold transition-colors flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined">add</span>
                      Add Story
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {stories.length === 0 ? (
                      <div className="col-span-full text-center py-12">
                        <span className="material-symbols-outlined text-slate-400 text-6xl mb-4">amp_stories</span>
                        <p className="text-slate-600 dark:text-slate-400 mb-4">No active stories</p>
                      </div>
                    ) : (
                      stories.map((story) => (
                        <div key={story._id} className="relative aspect-[9/16] rounded-xl overflow-hidden bg-slate-900">
                          {story.type === 'video' ? (
                            <video src={story.mediaUrl} className="w-full h-full object-cover" />
                          ) : (
                            <img src={story.mediaUrl} alt="Story" className="w-full h-full object-cover" />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                          <div className="absolute bottom-0 left-0 right-0 p-4">
                            <p className="text-white text-sm line-clamp-2">{story.caption}</p>
                            <p className="text-white/70 text-xs mt-1">
                              {Math.max(0, Math.round((new Date(story.expiresAt) - new Date()) / (1000 * 60 * 60)))}h left
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Events Tab */}
              {activeTab === 'events' && (
                <div>
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                      Business Events
                    </h3>
                    <button
                      onClick={() => navigate(`/events/create?businessId=${business._id}`)}
                      className="px-4 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-lg font-semibold transition-colors flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined">add</span>
                      Create Event
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {events.length === 0 ? (
                      <div className="col-span-full text-center py-12">
                        <span className="material-symbols-outlined text-slate-400 text-6xl mb-4">event</span>
                        <p className="text-slate-600 dark:text-slate-400 mb-4">No events scheduled</p>
                        <button
                          onClick={() => navigate(`/events/create?businessId=${business._id}`)}
                          className="px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-semibold transition-colors"
                        >
                          Schedule Your First Event
                        </button>
                      </div>
                    ) : (
                      events.map((event) => (
                        <div key={event._id} className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700 flex gap-4">
                          {event.coverImage ? (
                            <img src={event.coverImage} alt={event.title} className="w-24 h-24 object-cover rounded-lg" />
                          ) : (
                            <div className="w-24 h-24 bg-slate-200 dark:bg-slate-700 rounded-lg flex items-center justify-center">
                              <span className="material-symbols-outlined text-slate-400 text-3xl">event</span>
                            </div>
                          )}
                          <div className="flex-1">
                            <h4 className="font-semibold text-slate-900 dark:text-white mb-1 line-clamp-1">{event.title}</h4>
                            <p className="text-xs text-[#0d59f2] mb-1 font-medium">{new Date(event.startDate).toLocaleDateString()}</p>
                            <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{event.description}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Meetings Tab */}
              {activeTab === 'meetings' && (
                <div>
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                      Business Meetings & Webinars
                    </h3>
                    <button
                      onClick={() => setCreateMeetingOpen(true)}
                      className="px-4 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-lg font-semibold transition-colors flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined">video_call</span>
                      Create Meeting
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {meetings.length === 0 ? (
                      <div className="col-span-full text-center py-12">
                        <span className="material-symbols-outlined text-slate-400 text-6xl mb-4">video_camera_front</span>
                        <p className="text-slate-600 dark:text-slate-400 mb-4">No meetings scheduled</p>
                        <button
                          onClick={() => setCreateMeetingOpen(true)}
                          className="px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-semibold transition-colors"
                        >
                          Schedule a Meeting
                        </button>
                      </div>
                    ) : (
                      meetings.map((meeting) => (
                        <div key={meeting._id} className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col gap-3">
                          <div className="flex justify-between items-start">
                            <h4 className="font-semibold text-slate-900 dark:text-white line-clamp-1">{meeting.name}</h4>
                            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                              meeting.status === 'live' ? 'bg-green-100 text-green-700' : 
                              meeting.status === 'scheduled' ? 'bg-blue-100 text-blue-700' : 'bg-slate-200 text-slate-700'
                            }`}>
                              {meeting.status}
                            </span>
                          </div>
                          {meeting.description && (
                            <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2">{meeting.description}</p>
                          )}
                          <div className="flex justify-between items-center mt-auto pt-3 border-t border-slate-200 dark:border-slate-700">
                            <div className="flex items-center gap-1 text-xs text-slate-500">
                              <span className="material-symbols-outlined text-[14px]">group</span>
                              {meeting.memberCount} / {meeting.maxParticipants}
                            </div>
                            <button
                              onClick={() => navigate(`/meetings/${meeting._id}`)}
                              className="text-[#0d59f2] font-semibold text-sm hover:underline"
                            >
                              Join Meeting
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Create Meeting Modal */}
      <CreateMeetingModal
        isOpen={createMeetingOpen}
        onClose={() => setCreateMeetingOpen(false)}
        onCreate={handleCreateMeeting}
      />

      {/* Create Promotion Modal */}
      <GlassModal
        isOpen={createPromotionOpen}
        onClose={() => setCreatePromotionOpen(false)}
        title="Create Promotion"
        size="lg"
      >
        <p className="text-slate-600 dark:text-slate-400 mb-4">
          Promotion creation form coming soon...
        </p>
        <button
          onClick={() => setCreatePromotionOpen(false)}
          className="w-full px-6 py-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
        >
          Close
        </button>
      </GlassModal>

      {/* Create Story Modal */}
      <GlassModal
        isOpen={createStoryOpen}
        onClose={() => setCreateStoryOpen(false)}
        title="Add Business Story"
        size="md"
      >
        <form onSubmit={handleCreateStory} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Photo or Video (max 24h)
            </label>
            <input 
              type="file" 
              accept="image/*,video/*"
              onChange={(e) => setStoryFile(e.target.files[0])}
              className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Caption
            </label>
            <textarea 
              value={storyCaption}
              onChange={(e) => setStoryCaption(e.target.value)}
              className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white"
              rows={3}
              placeholder="Add a caption..."
            ></textarea>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={() => setCreateStoryOpen(false)}
              className="px-6 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white rounded-xl font-semibold transition-colors"
            >
              Share Story
            </button>
          </div>
        </form>
      </GlassModal>
    </MainLayout>
  );
}
