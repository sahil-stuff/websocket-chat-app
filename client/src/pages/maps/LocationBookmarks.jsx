import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '../../components/layouts/MainLayout';
import BookmarkCard from '../../components/map/v2/BookmarkCard';
import GlassModal from '../../components/ui/GlassModal';
import LeafletMapContainer from '../../components/map/v2/SimpleMapContainer';
import { createMarkerData, MarkerTypes, MarkerColors } from '../../components/map/v2/MapMarker';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function LocationBookmarks() {
  const navigate = useNavigate();
  
  const [bookmarks, setBookmarks] = useState([]);
  const [filteredBookmarks, setFilteredBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState('list'); // list or map

  const categories = [
    { value: 'all', label: 'All', icon: 'apps' },
    { value: 'home', label: 'Home', icon: 'home' },
    { value: 'work', label: 'Work', icon: 'work' },
    { value: 'favorite', label: 'Favorites', icon: 'favorite' },
    { value: 'restaurant', label: 'Restaurants', icon: 'restaurant' },
    { value: 'shopping', label: 'Shopping', icon: 'shopping_bag' },
    { value: 'other', label: 'Other', icon: 'location_on' }
  ];

  useEffect(() => {
    loadBookmarks();
  }, []);

  useEffect(() => {
    filterBookmarks();
  }, [bookmarks, selectedCategory]);

  const loadBookmarks = async () => {
    try {
      setLoading(true);
      const response = await api.get('/locations/bookmarks');
      
      if (response.success) {
        setBookmarks(response.data.bookmarks || []);
      }
    } catch (error) {
      console.error('Failed to load bookmarks:', error);
      toast.error('Failed to load bookmarks');
    } finally {
      setLoading(false);
    }
  };

  const filterBookmarks = () => {
    if (selectedCategory === 'all') {
      setFilteredBookmarks(bookmarks);
    } else {
      setFilteredBookmarks(bookmarks.filter(b => b.category === selectedCategory));
    }
  };

  const handleDeleteBookmark = async (bookmarkId) => {
    try {
      const response = await api.delete(`/locations/bookmarks/${bookmarkId}`);
      
      if (response.success) {
        toast.success('Bookmark deleted');
        loadBookmarks();
      }
    } catch (error) {
      console.error('Failed to delete bookmark:', error);
      toast.error('Failed to delete bookmark');
    }
  };

  const handleNavigateToBookmark = (bookmark) => {
    // Navigate to route planner with bookmark as destination
    navigate('/maps/route-planner', {
      state: {
        destination: bookmark.address,
        destinationCoords: bookmark.location
      }
    });
  };

  // Convert bookmarks to map markers
  const markers = filteredBookmarks.map(bookmark => 
    createMarkerData({
      lat: bookmark.location.coordinates[1],
      lng: bookmark.location.coordinates[0],
      title: bookmark.name,
      type: MarkerTypes.LOCATION,
      color: getCategoryColor(bookmark.category),
      description: bookmark.notes,
      address: bookmark.address
    })
  );

  return (
    <MainLayout>
      <div className="min-h-screen bg-background-light dark:bg-background-dark">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
                  Saved Locations
                </h1>
                <p className="text-slate-600 dark:text-slate-400">
                  Manage your favorite places
                </p>
              </div>
              
              <button
                onClick={() => setCreateModalOpen(true)}
                className="px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-semibold transition-colors flex items-center gap-2"
              >
                <span className="material-symbols-outlined">add</span>
                Add Location
              </button>
            </div>

            {/* View Toggle & Categories */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex gap-2 overflow-x-auto pb-2">
                {categories.map((category) => (
                  <button
                    key={category.value}
                    onClick={() => setSelectedCategory(category.value)}
                    className={`px-4 py-2 rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap ${
                      selectedCategory === category.value
                        ? 'bg-[#0d59f2] text-white'
                        : 'bg-white/70 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="material-symbols-outlined text-lg">{category.icon}</span>
                    <span className="text-sm font-semibold">{category.label}</span>
                  </button>
                ))}
              </div>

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
                </button>
              </div>
            </div>
          </div>

          {/* Content */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-blue-500/20 flex items-center justify-center">
                  <span className="material-symbols-outlined text-blue-500 text-3xl animate-spin">refresh</span>
                </div>
                <p className="text-slate-600 dark:text-slate-400">Loading bookmarks...</p>
              </div>
            </div>
          ) : viewMode === 'list' ? (
            // List View
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredBookmarks.length === 0 ? (
                <div className="col-span-full bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 p-12 text-center">
                  <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center">
                    <span className="material-symbols-outlined text-white text-5xl">bookmark</span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                    No Bookmarks Yet
                  </h3>
                  <p className="text-slate-600 dark:text-slate-400 mb-6">
                    Save your favorite locations for quick access
                  </p>
                  <button
                    onClick={() => setCreateModalOpen(true)}
                    className="px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-semibold transition-colors"
                  >
                    Add Your First Location
                  </button>
                </div>
              ) : (
                filteredBookmarks.map((bookmark) => (
                  <BookmarkCard
                    key={bookmark._id}
                    bookmark={bookmark}
                    onDelete={handleDeleteBookmark}
                    onNavigate={handleNavigateToBookmark}
                  />
                ))
              )}
            </div>
          ) : (
            // Map View
            <LeafletMapContainer
              markers={markers}
              className="h-[600px]"
              showUserLocation={true}
            />
          )}
        </div>

        {/* Create Bookmark Modal */}
        <GlassModal
          isOpen={createModalOpen}
          onClose={() => setCreateModalOpen(false)}
          title="Add Location"
          size="lg"
        >
          <p className="text-slate-600 dark:text-slate-400 mb-4">
            Bookmark creation form coming soon...
          </p>
          <button
            onClick={() => setCreateModalOpen(false)}
            className="w-full px-6 py-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            Close
          </button>
        </GlassModal>
      </div>
    </MainLayout>
  );
}

function getCategoryColor(category) {
  const colors = {
    home: MarkerColors.GREEN,
    work: MarkerColors.BLUE,
    favorite: MarkerColors.RED,
    restaurant: MarkerColors.YELLOW,
    shopping: MarkerColors.PURPLE,
    other: MarkerColors.PINK
  };
  return colors[category] || MarkerColors.BLUE;
}
