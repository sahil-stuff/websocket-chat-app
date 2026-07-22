import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import MainLayout from '../../components/layouts/MainLayout';
import PromotionCard from '../../components/business/PromotionCard';
import ReviewCard from '../../components/business/ReviewCard';
import ReviewForm from '../../components/business/ReviewForm';
import api from '../../services/api';
import toast from 'react-hot-toast';
import GlassModal from '../../components/ui/GlassModal';

export default function BusinessDetail() {
  const { businessId } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  
  const [business, setBusiness] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [stories, setStories] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('about'); // about, reviews, promotions

  useEffect(() => {
    loadBusinessDetails();
    loadReviews();
    loadPromotions();
    loadStories();
    loadEvents();
  }, [businessId]);

  const loadBusinessDetails = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/businesses/${businessId}`);
      
      if (response.success) {
        setBusiness(response.data.business);
      }
    } catch (error) {
      console.error('Failed to load business:', error);
      toast.error('Failed to load business details');
    } finally {
      setLoading(false);
    }
  };

  const loadReviews = async () => {
    try {
      const response = await api.get(`/businesses/${businessId}/reviews`);
      
      if (response.success) {
        setReviews(response.data.reviews || []);
      }
    } catch (error) {
      console.error('Failed to load reviews:', error);
    }
  };

  const loadPromotions = async () => {
    try {
      const response = await api.get(`/businesses/${businessId}/promotions`);
      
      if (response.success) {
        setPromotions(response.data.promotions || []);
      }
    } catch (error) {
      console.error('Failed to load promotions:', error);
    }
  };

  const loadStories = async () => {
    try {
      const response = await api.get(`/businesses/${businessId}/stories`);
      if (response.success) {
        setStories(response.data.stories || []);
      }
    } catch (error) {
      console.error('Failed to load stories:', error);
    }
  };

  const loadEvents = async () => {
    try {
      const response = await api.get(`/businesses/${businessId}/events`);
      if (response.success) {
        setEvents(response.data.events || []);
      }
    } catch (error) {
      console.error('Failed to load events:', error);
    }
  };

  const handleCheckIn = async () => {
    try {
      const response = await api.post(`/businesses/${businessId}/checkin`);
      
      if (response.success) {
        toast.success('Checked in successfully!', { icon: '📍' });
        loadBusinessDetails();
      }
    } catch (error) {
      console.error('Failed to check in:', error);
      toast.error('Failed to check in');
    }
  };

  const handleReviewSubmit = async (reviewData) => {
    try {
      const response = await api.post(`/businesses/${businessId}/reviews`, reviewData);
      
      if (response.success) {
        toast.success('Review submitted successfully!');
        setReviewFormOpen(false);
        loadReviews();
        loadBusinessDetails();
      }
    } catch (error) {
      console.error('Failed to submit review:', error);
      toast.error(error.response?.data?.message || 'Failed to submit review');
    }
  };

  const renderStars = (rating) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;

    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(
          <span key={i} className="material-symbols-outlined text-yellow-500">
            star
          </span>
        );
      } else if (i === fullStars && hasHalfStar) {
        stars.push(
          <span key={i} className="material-symbols-outlined text-yellow-500">
            star_half
          </span>
        );
      } else {
        stars.push(
          <span key={i} className="material-symbols-outlined text-slate-300 dark:text-slate-600">
            star
          </span>
        );
      }
    }
    return stars;
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-blue-500/20 flex items-center justify-center">
              <span className="material-symbols-outlined text-blue-500 text-3xl animate-spin">refresh</span>
            </div>
            <p className="text-slate-600 dark:text-slate-400">Loading business...</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (!business) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center">
              <span className="material-symbols-outlined text-white text-5xl">error</span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
              Business Not Found
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              The business you're looking for doesn't exist
            </p>
            <button
              onClick={() => navigate('/business')}
              className="px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-semibold transition-colors"
            >
              Back to Discovery
            </button>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="min-h-screen bg-background-light dark:bg-background-dark">
        {/* Hero Section with Photos */}
        <div className="relative h-96 bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-800">
          {business.photos && business.photos.length > 0 ? (
            <img
              src={business.photos[0]}
              alt={business.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="material-symbols-outlined text-slate-400 text-9xl">store</span>
            </div>
          )}
          
          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
          
          {/* Back Button */}
          <button
            onClick={() => navigate('/business')}
            className="absolute top-6 left-6 p-3 bg-white/90 dark:bg-black/90 backdrop-blur-sm rounded-full hover:bg-white dark:hover:bg-black transition-colors"
          >
            <span className="material-symbols-outlined text-slate-900 dark:text-white">arrow_back</span>
          </button>

          {/* Business Info Overlay */}
          <div className="absolute bottom-0 left-0 right-0 p-8">
            <div className="max-w-7xl mx-auto">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <h1 className="text-4xl font-bold text-white">{business.name}</h1>
                    <span className="px-3 py-1 bg-blue-500 text-white rounded-full text-sm font-semibold">
                      {business.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-white/90">
                    <div className="flex items-center gap-1">
                      {renderStars(business.rating || 0)}
                      <span className="ml-2 font-semibold">{business.rating?.toFixed(1) || '0.0'}</span>
                      <span className="text-white/70">({business.reviewCount || 0} reviews)</span>
                    </div>
                    {business.distance && (
                      <div className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-sm">location_on</span>
                        {business.distance < 1000 
                          ? `${Math.round(business.distance)}m away`
                          : `${(business.distance / 1000).toFixed(1)}km away`
                        }
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          
          {/* Stories Carousel */}
          {stories.length > 0 && (
            <div className="mb-8 overflow-x-auto pb-4 hide-scrollbar">
              <div className="flex gap-4">
                {stories.map(story => (
                  <div key={story._id} className="relative flex-none w-32 h-56 rounded-xl overflow-hidden shadow-md group cursor-pointer border border-slate-200/20">
                    {story.type === 'video' ? (
                      <video src={story.mediaUrl} className="w-full h-full object-cover" />
                    ) : (
                      <img src={story.mediaUrl} alt="Story" className="w-full h-full object-cover" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent"></div>
                    <div className="absolute bottom-2 left-2 right-2">
                      <p className="text-white text-xs font-medium line-clamp-2">{story.caption}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <button
              onClick={handleCheckIn}
              className="px-6 py-4 bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 hover:shadow-lg transition-all flex items-center justify-center gap-2 font-semibold text-slate-900 dark:text-white"
            >
              <span className="material-symbols-outlined">location_on</span>
              Check In
            </button>
            <button
              onClick={() => setReviewFormOpen(true)}
              className="px-6 py-4 bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 hover:shadow-lg transition-all flex items-center justify-center gap-2 font-semibold text-slate-900 dark:text-white"
            >
              <span className="material-symbols-outlined">rate_review</span>
              Write Review
            </button>
            <button
              className="px-6 py-4 bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 hover:shadow-lg transition-all flex items-center justify-center gap-2 font-semibold text-slate-900 dark:text-white"
            >
              <span className="material-symbols-outlined">directions</span>
              Directions
            </button>
            <button
              className="px-6 py-4 bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 hover:shadow-lg transition-all flex items-center justify-center gap-2 font-semibold text-slate-900 dark:text-white"
            >
              <span className="material-symbols-outlined">share</span>
              Share
            </button>
          </div>

          {/* Tabs */}
          <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 mb-6">
            <div className="flex border-b border-slate-200/50 dark:border-white/10">
              <button
                onClick={() => setActiveTab('about')}
                className={`flex-1 px-6 py-4 font-semibold transition-colors ${
                  activeTab === 'about'
                    ? 'text-[#0d59f2] border-b-2 border-[#0d59f2]'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                About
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
                onClick={() => setActiveTab('events')}
                className={`flex-1 px-6 py-4 font-semibold transition-colors ${
                  activeTab === 'events'
                    ? 'text-[#0d59f2] border-b-2 border-[#0d59f2]'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Events ({events.length})
              </button>
            </div>

            <div className="p-6">
              {/* About Tab */}
              {activeTab === 'about' && (
                <div className="space-y-6">
                  {business.description && (
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">Description</h3>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{business.description}</p>
                    </div>
                  )}

                  {business.address && (
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">Address</h3>
                      <p className="text-slate-700 dark:text-slate-300">
                        {business.address.street}<br />
                        {business.address.city}, {business.address.state} {business.address.postalCode}<br />
                        {business.address.country}
                      </p>
                    </div>
                  )}

                  {business.phone && (
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">Contact</h3>
                      <p className="text-slate-700 dark:text-slate-300">Phone: {business.phone}</p>
                      {business.email && <p className="text-slate-700 dark:text-slate-300">Email: {business.email}</p>}
                      {business.website && (
                        <a
                          href={business.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#0d59f2] hover:underline"
                        >
                          Visit Website
                        </a>
                      )}
                    </div>
                  )}

                  {business.hours && business.hours.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">Hours</h3>
                      <div className="space-y-1">
                        {business.hours.map((hour, index) => (
                          <div key={index} className="flex justify-between text-slate-700 dark:text-slate-300">
                            <span className="capitalize">{hour.day}</span>
                            <span>{hour.open} - {hour.close}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Reviews Tab */}
              {activeTab === 'reviews' && (
                <div className="space-y-4">
                  {reviews.length === 0 ? (
                    <div className="text-center py-12">
                      <span className="material-symbols-outlined text-slate-400 text-6xl mb-4">rate_review</span>
                      <p className="text-slate-600 dark:text-slate-400 mb-4">No reviews yet</p>
                      <button
                        onClick={() => setReviewFormOpen(true)}
                        className="px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-semibold transition-colors"
                      >
                        Be the first to review
                      </button>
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
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {promotions.length === 0 ? (
                    <div className="col-span-full text-center py-12">
                      <span className="material-symbols-outlined text-slate-400 text-6xl mb-4">local_offer</span>
                      <p className="text-slate-600 dark:text-slate-400">No active promotions</p>
                    </div>
                  ) : (
                    promotions.map((promotion) => (
                      <PromotionCard key={promotion._id} promotion={promotion} />
                    ))
                  )}
                </div>
              )}

              {/* Events Tab */}
              {activeTab === 'events' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {events.length === 0 ? (
                    <div className="col-span-full text-center py-12">
                      <span className="material-symbols-outlined text-slate-400 text-6xl mb-4">event</span>
                      <p className="text-slate-600 dark:text-slate-400">No events scheduled</p>
                    </div>
                  ) : (
                    events.map((event) => (
                      <div key={event._id} onClick={() => navigate(`/events/${event._id}`)} className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700 flex gap-4 cursor-pointer hover:shadow-md transition-shadow">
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
              )}
            </div>
          </div>
        </div>

        {/* Review Form Modal */}
        <GlassModal
          isOpen={reviewFormOpen}
          onClose={() => setReviewFormOpen(false)}
          title="Write a Review"
          size="lg"
        >
          <ReviewForm
            onSubmit={handleReviewSubmit}
            onCancel={() => setReviewFormOpen(false)}
          />
        </GlassModal>
      </div>
    </MainLayout>
  );
}
