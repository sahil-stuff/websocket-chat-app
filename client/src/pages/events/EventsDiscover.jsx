import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '../../components/layouts/MainLayout';
import EventCard from '../../components/events/EventCard';
import EventFilters from '../../components/events/EventFilters';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function EventsDiscover() {
  const navigate = useNavigate();
  
  const [events, setEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('list'); // list or map
  const [filters, setFilters] = useState({
    category: 'all',
    date: 'all',
    distance: 25,
    search: ''
  });

  useEffect(() => {
    loadEvents();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [events, filters]);

  const loadEvents = async () => {
    try {
      setLoading(true);
      
      // Get user location
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const { latitude, longitude } = position.coords;
            
            const response = await api.get('/events/nearby', {
              params: {
                lat: latitude,
                lng: longitude,
                radius: filters.distance * 1000 // Convert km to meters
              }
            });
            
            if (response.success) {
              setEvents(response.data.events || []);
            }
          },
          (error) => {
            console.error('Location error:', error);
            toast.error('Please enable location access');
            loadEventsWithoutLocation();
          }
        );
      } else {
        loadEventsWithoutLocation();
      }
    } catch (error) {
      console.error('Failed to load events:', error);
      toast.error('Failed to load events');
    } finally {
      setLoading(false);
    }
  };

  const loadEventsWithoutLocation = async () => {
    try {
      const response = await api.get('/events');
      
      if (response.success) {
        setEvents(response.data.events || []);
      }
    } catch (error) {
      console.error('Failed to load events:', error);
    }
  };

  const applyFilters = () => {
    let filtered = [...events];

    // Category filter
    if (filters.category !== 'all') {
      filtered = filtered.filter(event => event.category === filters.category);
    }

    // Date filter
    const now = new Date();
    if (filters.date === 'today') {
      filtered = filtered.filter(event => {
        const eventDate = new Date(event.startDate);
        return eventDate.toDateString() === now.toDateString();
      });
    } else if (filters.date === 'week') {
      const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      filtered = filtered.filter(event => {
        const eventDate = new Date(event.startDate);
        return eventDate >= now && eventDate <= weekFromNow;
      });
    } else if (filters.date === 'month') {
      const monthFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      filtered = filtered.filter(event => {
        const eventDate = new Date(event.startDate);
        return eventDate >= now && eventDate <= monthFromNow;
      });
    }

    // Distance filter
    if (filters.distance < 50) {
      filtered = filtered.filter(event => 
        !event.distance || event.distance <= filters.distance * 1000
      );
    }

    // Search filter
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(event =>
        event.title?.toLowerCase().includes(searchLower) ||
        event.description?.toLowerCase().includes(searchLower) ||
        event.location?.name?.toLowerCase().includes(searchLower)
      );
    }

    setFilteredEvents(filtered);
  };

  const handleFilterChange = (newFilters) => {
    setFilters({ ...filters, ...newFilters });
  };

  return (
    <MainLayout>
      <div className="min-h-screen bg-background-light dark:bg-background-dark">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-1 sm:mb-2">
                  Discover Events
                </h1>
                <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base">
                  Find exciting events happening near you
                </p>
              </div>
              
              <button
                onClick={() => navigate('/events/create')}
                className="px-4 sm:px-6 py-2.5 sm:py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-semibold transition-colors flex items-center justify-center gap-2 self-start sm:self-auto min-h-[44px]"
              >
                <span className="material-symbols-outlined">add</span>
                Create Event
              </button>
            </div>

            {/* View Toggle */}
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex gap-2 bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 p-1">
                <button
                  onClick={() => setViewMode('list')}
                  className={`px-4 py-2 rounded-lg transition-colors flex items-center gap-2 ${
                    viewMode === 'list'
                      ? 'bg-[#0d59f2] text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="material-symbols-outlined text-lg">view_list</span>
                  List
                </button>
                <button
                  onClick={() => setViewMode('map')}
                  className={`px-4 py-2 rounded-lg transition-colors flex items-center gap-2 ${
                    viewMode === 'map'
                      ? 'bg-[#0d59f2] text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="material-symbols-outlined text-lg">map</span>
                  Map
                </button>
              </div>

              <div className="flex-1 text-sm text-slate-600 dark:text-slate-400">
                {filteredEvents.length} events found
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Filters Sidebar */}
            <div className="lg:col-span-1">
              <EventFilters
                filters={filters}
                onFilterChange={handleFilterChange}
              />
            </div>

            {/* Events Content */}
            <div className="lg:col-span-3">
              {viewMode === 'list' ? (
                // List View
                <div className="space-y-4">
                  {loading ? (
                    <div className="flex items-center justify-center py-12">
                      <div className="text-center">
                        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-blue-500/20 flex items-center justify-center">
                          <span className="material-symbols-outlined text-blue-500 text-3xl animate-spin">refresh</span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-400">Loading events...</p>
                      </div>
                    </div>
                  ) : filteredEvents.length === 0 ? (
                    <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 p-12 text-center">
                      <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center">
                        <span className="material-symbols-outlined text-white text-5xl">event</span>
                      </div>
                      <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                        No Events Found
                      </h3>
                      <p className="text-slate-600 dark:text-slate-400 mb-6">
                        Try adjusting your filters or create your own event
                      </p>
                      <button
                        onClick={() => navigate('/events/create')}
                        className="px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-semibold transition-colors"
                      >
                        Create Event
                      </button>
                    </div>
                  ) : (
                    filteredEvents.map((event) => (
                      <EventCard
                        key={event._id}
                        event={event}
                        onClick={() => navigate(`/events/${event._id}`)}
                      />
                    ))
                  )}
                </div>
              ) : (
                // Map View
                <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 p-12 text-center">
                  <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center">
                    <span className="material-symbols-outlined text-white text-5xl">map</span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                    Map View Coming Soon
                  </h3>
                  <p className="text-slate-600 dark:text-slate-400 mb-6">
                    Google Maps integration will be added in the next phase
                  </p>
                  <button
                    onClick={() => setViewMode('list')}
                    className="px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-semibold transition-colors"
                  >
                    Switch to List View
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
