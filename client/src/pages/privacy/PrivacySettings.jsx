import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../services/api';
import LocationPermissions from '../../components/privacy/LocationPermissions';

export default function PrivacySettings() {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    visibility: 'friends', // everyone, friends, specific, nobody
    useApproximateLocation: false,
    blurRadius: 1000, // meters
    temporarySharing: false,
    sharingDuration: 3600, // seconds
    incognitoMode: false,
    autoDeleteHistory: true,
    historyRetentionDays: 90,
    allowDiscovery: true,
    showDistance: true,
    showLastSeen: true
  });

  useEffect(() => {
    fetchPrivacySettings();
  }, []);

  const fetchPrivacySettings = async () => {
    try {
      const response = await api.get('/location/privacy-settings');
      if (response.data?.success || response.success) {
        setSettings(response.data?.data || response.data || response);
      }
    } catch (error) {
      console.error('Error fetching privacy settings:', error);
      toast.error('Failed to load privacy settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await api.put('/location/privacy-settings', settings);
      if (response.data?.success || response.success) {
        toast.success('Privacy settings updated');
      }
    } catch (error) {
      console.error('Error saving privacy settings:', error);
      toast.error('Failed to save privacy settings');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = (key) => {
    setSettings(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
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
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate(-1)}
            className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white mb-4"
          >
            ← Back
          </button>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
            Privacy Settings
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            Control who can see your location and how your data is used
          </p>
        </div>

        {/* Location Visibility */}
        <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 p-6 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <span className="material-symbols-outlined text-blue-600">visibility</span>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
              Location Visibility
            </h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Who can see your location?
              </label>
              <select
                value={settings.visibility}
                onChange={(e) => handleChange('visibility', e.target.value)}
                className="w-full px-4 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="everyone">Everyone</option>
                <option value="friends">Friends Only</option>
                <option value="specific">Specific Users</option>
                <option value="nobody">Nobody</option>
              </select>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-900 dark:text-white">Show Distance</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Display distance to other users
                </p>
              </div>
              <button
                onClick={() => handleToggle('showDistance')}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  settings.showDistance ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    settings.showDistance ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-900 dark:text-white">Show Last Seen</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Display when you were last active
                </p>
              </div>
              <button
                onClick={() => handleToggle('showLastSeen')}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  settings.showLastSeen ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    settings.showLastSeen ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Approximate Location */}
        <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 p-6 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <span className="material-symbols-outlined text-purple-600">location_on</span>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
              Approximate Location
            </h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-900 dark:text-white">Use Approximate Location</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Show general area instead of exact location
                </p>
              </div>
              <button
                onClick={() => handleToggle('useApproximateLocation')}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  settings.useApproximateLocation ? 'bg-purple-600' : 'bg-slate-300 dark:bg-slate-600'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    settings.useApproximateLocation ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {settings.useApproximateLocation && (
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Blur Radius: {(settings.blurRadius / 1000).toFixed(1)} km
                </label>
                <input
                  type="range"
                  min="100"
                  max="5000"
                  step="100"
                  value={settings.blurRadius}
                  onChange={(e) => handleChange('blurRadius', parseInt(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mt-1">
                  <span>100m</span>
                  <span>5km</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Temporary Sharing */}
        <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 p-6 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <span className="material-symbols-outlined text-green-600">schedule</span>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
              Temporary Sharing
            </h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-900 dark:text-white">Enable Temporary Sharing</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Automatically stop sharing after a set time
                </p>
              </div>
              <button
                onClick={() => handleToggle('temporarySharing')}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  settings.temporarySharing ? 'bg-green-600' : 'bg-slate-300 dark:bg-slate-600'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    settings.temporarySharing ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {settings.temporarySharing && (
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Duration
                </label>
                <select
                  value={settings.sharingDuration}
                  onChange={(e) => handleChange('sharingDuration', parseInt(e.target.value))}
                  className="w-full px-4 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
                  <option value="3600">1 hour</option>
                  <option value="14400">4 hours</option>
                  <option value="28800">8 hours</option>
                  <option value="86400">24 hours</option>
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Incognito Mode */}
        <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 p-6 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <span className="material-symbols-outlined text-orange-600">visibility_off</span>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
              Incognito Mode
            </h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-900 dark:text-white">Enable Incognito Mode</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Browse without appearing in discovery or maps
                </p>
              </div>
              <button
                onClick={() => handleToggle('incognitoMode')}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  settings.incognitoMode ? 'bg-orange-600' : 'bg-slate-300 dark:bg-slate-600'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    settings.incognitoMode ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-900 dark:text-white">Allow Discovery</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Appear in discovery feed for matching
                </p>
              </div>
              <button
                onClick={() => handleToggle('allowDiscovery')}
                disabled={settings.incognitoMode}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  settings.allowDiscovery && !settings.incognitoMode ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'
                } ${settings.incognitoMode ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    settings.allowDiscovery && !settings.incognitoMode ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Location History */}
        <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 p-6 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <span className="material-symbols-outlined text-red-600">delete</span>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
              Location History
            </h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-900 dark:text-white">Auto-Delete History</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Automatically delete old location data
                </p>
              </div>
              <button
                onClick={() => handleToggle('autoDeleteHistory')}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  settings.autoDeleteHistory ? 'bg-red-600' : 'bg-slate-300 dark:bg-slate-600'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    settings.autoDeleteHistory ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {settings.autoDeleteHistory && (
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Retention Period
                </label>
                <select
                  value={settings.historyRetentionDays}
                  onChange={(e) => handleChange('historyRetentionDays', parseInt(e.target.value))}
                  className="w-full px-4 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                >
                  <option value="30">30 days</option>
                  <option value="60">60 days</option>
                  <option value="90">90 days</option>
                  <option value="180">180 days</option>
                  <option value="365">1 year</option>
                </select>
              </div>
            )}

            <button
              onClick={() => navigate('/privacy/history')}
              className="w-full px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
            >
              View Location History
            </button>
          </div>
        </div>

        {/* Location Permissions Component */}
        <LocationPermissions />

        {/* Save Button */}
        <div className="flex gap-4">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
          <button
            onClick={() => navigate(-1)}
            className="px-6 py-3 bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white rounded-lg hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors font-medium"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
