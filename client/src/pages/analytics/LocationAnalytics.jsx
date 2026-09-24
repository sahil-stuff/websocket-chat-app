import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../services/api';
import ActivityChart from '../../components/analytics/ActivityChart';

export default function LocationAnalytics() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState(null);
  const [dateRange, setDateRange] = useState('month'); // week, month, year
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetchAnalytics();
  }, [dateRange]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/location/analytics?range=${dateRange}`);
      if (response.data?.success || response.success) {
        setAnalytics(response.data?.data || response.data || response);
      }
    } catch (error) {
      console.error('Error fetching analytics:', error);
      toast.error('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const response = await api.get('/location/analytics/export', {
        params: { range: dateRange },
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `analytics-${dateRange}-${Date.now()}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success('Analytics report exported');
    } catch (error) {
      console.error('Error exporting analytics:', error);
      toast.error('Failed to export report');
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white p-8">
        <div className="max-w-7xl mx-auto animate-pulse space-y-8">
          <div className="h-8 w-64 bg-slate-700/50 rounded-lg"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6 h-28 flex flex-col justify-between">
                <div className="h-4 w-24 bg-slate-700/40 rounded"></div>
                <div className="h-8 w-32 bg-slate-700/60 rounded-lg"></div>
              </div>
            ))}
          </div>
          <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6 h-80 flex flex-col justify-between">
            <div className="h-6 w-48 bg-slate-700/50 rounded-lg"></div>
            <div className="h-56 w-full bg-slate-700/20 rounded-xl"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <span className="material-symbols-outlined text-slate-400 text-6xl mb-4 block">trending_up</span>
          <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
            No Analytics Data
          </h3>
          <p className="text-slate-600 dark:text-slate-400">
            Start using location features to see your analytics
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="max-w-7xl mx-auto px-4 py-8">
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
                Location Analytics
              </h1>
              <p className="text-slate-600 dark:text-slate-400">
                Insights about your location activity and social connections
              </p>
            </div>
            <button
              onClick={handleExport}
              disabled={exporting}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <span className="material-symbols-outlined">download</span>
              {exporting ? 'Exporting...' : 'Export Report'}
            </button>
          </div>
        </div>

        {/* Date Range Filter */}
        <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 p-4 mb-6">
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
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                <span className="material-symbols-outlined text-blue-600 dark:text-blue-400">location_on</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400">Distance Traveled</p>
            </div>
            <p className="text-3xl font-bold text-slate-900 dark:text-white">
              {analytics.distanceTraveled ? `${(analytics.distanceTraveled / 1000).toFixed(1)} km` : '0 km'}
            </p>
            <p className="text-sm text-green-600 dark:text-green-400 mt-1">
              +{analytics.distanceChange || 0}% from last period
            </p>
          </div>

          <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center">
                <span className="material-symbols-outlined text-purple-600 dark:text-purple-400">favorite</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400">Total Matches</p>
            </div>
            <p className="text-3xl font-bold text-slate-900 dark:text-white">
              {analytics.totalMatches || 0}
            </p>
            <p className="text-sm text-green-600 dark:text-green-400 mt-1">
              {analytics.matchRate || 0}% match rate
            </p>
          </div>

          <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                <span className="material-symbols-outlined text-green-600 dark:text-green-400">group</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400">Discovery Views</p>
            </div>
            <p className="text-3xl font-bold text-slate-900 dark:text-white">
              {analytics.discoveryViews || 0}
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {analytics.profileViews || 0} profile views
            </p>
          </div>

          <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-orange-100 dark:bg-orange-900/30 rounded-full flex items-center justify-center">
                <span className="material-symbols-outlined text-orange-600 dark:text-orange-400">event</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400">Events Attended</p>
            </div>
            <p className="text-3xl font-bold text-slate-900 dark:text-white">
              {analytics.eventsAttended || 0}
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {analytics.eventsCreated || 0} events created
            </p>
          </div>
        </div>

        {/* Activity Chart */}
        <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 p-6 mb-6">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-4">
            Activity Over Time
          </h2>
          <ActivityChart data={analytics.activityData || []} />
        </div>

        {/* Most Visited Locations */}
        <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 p-6 mb-6">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-4">
            Most Visited Locations
          </h2>
          {analytics.mostVisited && analytics.mostVisited.length > 0 ? (
            <div className="space-y-3">
              {analytics.mostVisited.map((location, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                      <span className="text-sm font-bold text-blue-600 dark:text-blue-400">
                        {index + 1}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white">
                        {location.name}
                      </p>
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        {location.address}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {location.visits} visits
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      {location.totalTime} hours
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-slate-600 dark:text-slate-400 py-8">
              No location data available yet
            </p>
          )}
        </div>

        {/* Match Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 p-6">
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-4">
              Match Statistics
            </h2>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400">Total Likes Sent</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {analytics.likesSent || 0}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400">Likes Received</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {analytics.likesReceived || 0}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400">Match Rate</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {analytics.matchRate || 0}%
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400">Response Rate</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {analytics.responseRate || 0}%
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 p-6">
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-4">
              Social Activity
            </h2>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400">Business Check-ins</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {analytics.checkIns || 0}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400">Reviews Written</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {analytics.reviewsWritten || 0}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400">Events RSVPed</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {analytics.eventsRsvped || 0}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400">Geofence Triggers</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {analytics.geofenceTriggers || 0}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
