import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '../../components/layouts/MainLayout';
import BusinessCard from '../../components/business/BusinessCard';
import BusinessFilters from '../../components/business/BusinessFilters';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function BusinessDiscover() {
  const navigate = useNavigate();
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'map'
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState({
    category: '',
    radius: 5,
    rating: 0,
    priceRange: '',
    openNow: false
  });
  const [userLocation, setUserLocation] = useState(null);

  // Get user location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        },
        (error) => {
          console.error('Error getting location:', error);
          toast.error('Please enable location access');
        }
      );
    }
  }, []);

  // Load businesses
  useEffect(() => {
    if (userLocation) {
      loadBusinesses();
    }
  }, [userLocation, filters]);

  const loadBusinesses = async () => {
    if (!userLocation) return;

    try {
      setLoading(true);
      const params = new URLSearchParams({
        lat: userLocation.latitude,
        lng: userLocation.longitude,
        radius: filters.radius,
        ...(filters.category && { category: filters.category }),
        ...(filters.rating && { rating: filters.rating }),
        ...(filters.priceRange && { priceRange: filters.priceRange }),
        ...(filters.openNow && { openNow: 'true' })
      });

      const response = await api.get(`/businesses/nearby?${params}`);
      
      if (response.success) {
        setBusinesses(response.data.businesses || []);
      }
    } catch (error) {
      console.error('Failed to load businesses:', error);
      toast.error('Failed to load businesses');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterUpdate = (newFilters) => {
    setFilters(newFilters);
    setFilterOpen(false);
  };

  const handleBusinessClick = (businessId) => {
    navigate(`/business/${businessId}`);
  };

  return (
    <MainLayout>
      <div className="min-h-screen bg-background-light dark:bg-background-dark py-6 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="max-w-7xl mx-auto mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span className="material-symbols-outlined text-blue-500">store</span>
                Discover Businesses
              </h1>
              <p className="text-slate-600 dark:text-slate-400 mt-1">
                Find local businesses, restaurants, and services nearby
              </p>
            </div>
            
            <div className="flex items-center gap-3">
              {/* View Mode Toggle */}
              <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl p-1 border border-slate-200/50 dark:border-white/10">
                <button
                  onClick={() => setViewMode('list')}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    viewMode === 'list'
                      ? 'bg-[#0d59f2] text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <span className="material-symbols-outlined">view_list</span>
                </button>
                <button
                  onClick={() => setViewMode('map')}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    viewMode === 'map'
                      ? 'bg-[#0d59f2] text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <span className="material-symbols-outlined">map</span>
                </button>
              </div>

              {/* Filter Button */}
              <button
                onClick={() => setFilterOpen(true)}
                className="px-4 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-semibold transition-colors flex items-center gap-2"
              >
                <span className="material-symbols-outlined">tune</span>
                Filters
              </button>

              {/* Add Business Button */}
              <button
                onClick={() => navigate('/business/create')}
                className="px-4 py-2 bg-green-500 hover:bg-green-500/90 text-white rounded-xl font-semibold transition-colors flex items-center gap-2"
              >
                <span className="material-symbols-outlined">add_business</span>
                Add Business
              </button>
            </div>
          </div>

          {/* Active Filters Display */}
          {(filters.category || filters.rating > 0 || filters.openNow) && (
            <div className="mt-4 flex flex-wrap gap-2">
              {filters.category && (
                <span className="px-3 py-1 bg-blue-500/20 text-blue-500 rounded-full text-sm font-medium flex items-center gap-1">
                  {filters.category}
                  <button
                    onClick={() => setFilters({ ...filters, category: '' })}
                    className="hover:bg-blue-500/30 rounded-full p-0.5"
                  >
                    <span className="material-symbols-outlined text-xs">close</span>
                  </button>
                </span>
              )}
              {filters.rating > 0 && (
                <span className="px-3 py-1 bg-yellow-500/20 text-yellow-500 rounded-full text-sm font-medium flex items-center gap-1">
                  {filters.rating}+ stars
                  <button
                    onClick={() => setFilters({ ...filters, rating: 0 })}
                    className="hover:bg-yellow-500/30 rounded-full p-0.5"
                  >
                    <span className="material-symbols-outlined text-xs">close</span>
                  </button>
                </span>
              )}
              {filters.openNow && (
                <span className="px-3 py-1 bg-green-500/20 text-green-500 rounded-full text-sm font-medium flex items-center gap-1">
                  Open Now
                  <button
                    onClick={() => setFilters({ ...filters, openNow: false })}
                    className="hover:bg-green-500/30 rounded-full p-0.5"
                  >
                    <span className="material-symbols-outlined text-xs">close</span>
                  </button>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="max-w-7xl mx-auto">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-blue-500/20 flex items-center justify-center">
                  <span className="material-symbols-outlined text-blue-500 text-3xl animate-spin">refresh</span>
                </div>
                <p className="text-slate-600 dark:text-slate-400">Loading businesses...</p>
              </div>
            </div>
          ) : !userLocation ? (
            <div className="text-center py-20">
              <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center">
                <span className="material-symbols-outlined text-white text-5xl">location_off</span>
              </div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
                Location Access Required
              </h2>
              <p className="text-slate-600 dark:text-slate-400 mb-6">
                Please enable location access to discover nearby businesses
              </p>
              <button
                onClick={() => window.location.reload()}
                className="px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-semibold transition-colors"
              >
                Enable Location
              </button>
            </div>
          ) : businesses.length === 0 ? (
            <div className="text-center py-20">
              <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-slate-300 to-slate-400 dark:from-slate-600 dark:to-slate-700 flex items-center justify-center">
                <span className="material-symbols-outlined text-white text-5xl">store</span>
              </div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
                No businesses found
              </h2>
              <p className="text-slate-600 dark:text-slate-400 mb-6">
                Try adjusting your filters or search radius
              </p>
              <button
                onClick={() => setFilterOpen(true)}
                className="px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-semibold transition-colors"
              >
                Adjust Filters
              </button>
            </div>
          ) : viewMode === 'list' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {businesses.map((business) => (
                <BusinessCard
                  key={business._id}
                  business={business}
                  onClick={() => handleBusinessClick(business._id)}
                />
              ))}
            </div>
          ) : (
            <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-4 border border-slate-200/50 dark:border-white/10">
              <div className="h-[600px] flex items-center justify-center text-slate-600 dark:text-slate-400">
                <div className="text-center">
                  <span className="material-symbols-outlined text-6xl mb-4">map</span>
                  <p>Map view coming soon</p>
                  <p className="text-sm mt-2">Google Maps integration in progress</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Filters Modal */}
        <BusinessFilters
          isOpen={filterOpen}
          onClose={() => setFilterOpen(false)}
          filters={filters}
          onUpdate={handleFilterUpdate}
        />
      </div>
    </MainLayout>
  );
}
