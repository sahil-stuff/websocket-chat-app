import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import MainLayout from '../../components/layouts/MainLayout';
import AnalyticsChart from '../../components/business/AnalyticsChart';
import PromotionCard from '../../components/business/PromotionCard';
import ReviewCard from '../../components/business/ReviewCard';
import GlassModal from '../../components/ui/GlassModal';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function BusinessDashboard() {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  
  const [business, setBusiness] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [createPromotionOpen, setCreatePromotionOpen] = useState(false);

  useEffect(() => {
    loadBusinessData();
  }, []);

  const loadBusinessData = async () => {
    try {
      setLoading(true);
      
      // Load business owned by current user
      const businessResponse = await api.get('/businesses/my-business');
      
      if (businessResponse.success && businessResponse.data.business) {
        const businessData = businessResponse.data.business;
        setBusiness(businessData);
        
        // Load analytics
        const analyticsResponse = await api.get(`/businesses/${businessData._id}/analytics`);
        if (analyticsResponse.success) {
          setAnalytics(analyticsResponse.data.analytics);
        }
        
        // Load reviews
        const reviewsResponse = await api.get(`/businesses/${businessData._id}/reviews`);
        if (reviewsResponse.success) {
          setReviews(reviewsResponse.data.reviews || []);
        }
        
        // Load promotions
        const promotionsResponse = await api.get(`/businesses/${businessData._id}/promotions`);
        if (promotionsResponse.success) {
          setPromotions(promotionsResponse.data.promotions || []);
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

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-blue-500/20 flex items-center justify-center">
              <span className="material-symbols-outlined text-blue-500 text-3xl animate-spin">refresh</span>
            </div>
            <p className="text-slate-600 dark:text-slate-400">Loading dashboard...</p>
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
            </div>
          </div>
        </div>
      </div>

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
    </MainLayout>
  );
}
