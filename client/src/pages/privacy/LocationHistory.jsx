import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../services/api';
import HistoryTimeline from '../../components/privacy/HistoryTimeline';
import LeafletMapContainer from '../../components/map/v2/SimpleMapContainer';
import MapMarker from '../../components/map/v2/MapMarker';

export default function LocationHistory() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState([]);
  const [viewMode, setViewMode] = useState('timeline'); // timeline or map
  const [dateRange, setDateRange] = useState('week'); // week, month, year, all
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetchLocationHistory();
  }, [dateRange]);

  const fetchLocationHistory = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/location/history?range=${dateRange}`);
      if (response.data?.success || response.success) {
        setHistory(response.data?.data || response.data || []);
      }
    } catch (error) {
      console.error('Error fetching location history:', error);
      toast.error('Failed to load location history');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEntry = async (entryId) => {
    if (!confirm('Are you sure you want to delete this location entry?')) return;

    try {
      const response = await api.delete(`/location/history/${entryId}`);
      if (response.data?.success || response.success) {
        toast.success('Location entry deleted');
        fetchLocationHistory();
      }
    } catch (error) {
      console.error('Error deleting entry:', error);
      toast.error('Failed to delete entry');
    }
  };

  const handleDeleteAll = async () => {
    if (!confirm('Are you sure you want to delete ALL location history? This cannot be undone.')) return;

    setDeleting(true);
    try {
      const response = await api.delete('/location/history');
      if (response.data?.success || response.success) {
        toast.success('All location history deleted');
        setHistory([]);
      }
    } catch (error) {
      console.error('Error deleting history:', error);
      toast.error('Failed to delete history');
    } finally {
      setDeleting(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const response = await api.get('/location/export', {
        responseType: 'blob'
      });
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `location-history-${Date.now()}.json`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success('Location history exported');
    } catch (error) {
      console.error('Error exporting history:', error);
      toast.error('Failed to export history');
    } finally {
      setExporting(false);
    }
  };

  const getMapCenter = () => {
    if (history.length === 0) return { lat: 0, lng: 0 };
    const firstLocation = history[0];
    return {
      lat: firstLocation.latitude,
      lng: firstLocation.longitude
    };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate(-1)}
            className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white mb-4"
          >
            ← Back
          </button>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
                Location History
              </h1>
              <p className="text-slate-600 dark:text-slate-400">
                View and manage your location history
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleExport}
                disabled={exporting || history.length === 0}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <span className="material-symbols-outlined">download</span>
                {exporting ? 'Exporting...' : 'Export'}
              </button>
              <button
                onClick={handleDeleteAll}
                disabled={deleting || history.length === 0}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <span className="material-symbols-outlined">delete</span>
                {deleting ? 'Deleting...' : 'Delete All'}
              </button>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <button
                onClick={() => setDateRange('week')}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  dateRange === 'week'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-600'
                }`}
              >
                This Week
              </button>
              <button
                onClick={() => setDateRange('month')}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  dateRange === 'month'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-600'
                }`}
              >
                This Month
              </button>
              <button
                onClick={() => setDateRange('year')}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  dateRange === 'year'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-600'
                }`}
              >
                This Year
              </button>
              <button
                onClick={() => setDateRange('all')}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  dateRange === 'all'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-600'
                }`}
              >
                All Time
              </button>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setViewMode('timeline')}
                className={`p-2 rounded-lg transition-colors ${
                  viewMode === 'timeline'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-600'
                }`}
              >
                <span className="material-symbols-outlined">calendar_month</span>
              </button>
              <button
                onClick={() => setViewMode('map')}
                className={`p-2 rounded-lg transition-colors ${
                  viewMode === 'map'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-600'
                }`}
              >
                <span className="material-symbols-outlined">map</span>
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        {history.length === 0 ? (
          <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 p-12 text-center">
            <span className="material-symbols-outlined text-slate-400 text-6xl mb-4 block">location_on</span>
            <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
              No Location History
            </h3>
            <p className="text-slate-600 dark:text-slate-400">
              Your location history will appear here once you start using location features
            </p>
          </div>
        ) : viewMode === 'timeline' ? (
          <HistoryTimeline
            history={history}
            onDeleteEntry={handleDeleteEntry}
          />
        ) : (
          <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 overflow-hidden">
            <LeafletMapContainer
              center={getMapCenter()}
              zoom={12}
              height="600px"
            >
              {history.map((entry, index) => (
                <MapMarker
                  key={entry._id || index}
                  position={{
                    lat: entry.latitude,
                    lng: entry.longitude
                  }}
                  type="user"
                  title={new Date(entry.timestamp).toLocaleString()}
                  onClick={() => {
                    // Show info window with entry details
                  }}
                />
              ))}
            </LeafletMapContainer>
          </div>
        )}

        {/* Statistics */}
        {history.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
            <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 p-6">
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-1">Total Entries</p>
              <p className="text-3xl font-bold text-slate-900 dark:text-white">
                {history.length}
              </p>
            </div>
            <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 p-6">
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-1">Date Range</p>
              <p className="text-3xl font-bold text-slate-900 dark:text-white capitalize">
                {dateRange}
              </p>
            </div>
            <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 p-6">
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-1">Oldest Entry</p>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                {new Date(history[history.length - 1]?.timestamp).toLocaleDateString()}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
