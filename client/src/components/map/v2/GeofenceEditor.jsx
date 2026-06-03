import { useState, useEffect } from 'react';
import { getCurrentLocation } from '../../../utils/mapUtils';
import toast from 'react-hot-toast';

export default function GeofenceEditor({ geofence, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    name: '',
    latitude: '',
    longitude: '',
    radius: 100,
    notifyOnEnter: true,
    notifyOnExit: false,
    isActive: true
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (geofence) {
      setFormData({
        name: geofence.name,
        latitude: geofence.center.coordinates[1],
        longitude: geofence.center.coordinates[0],
        radius: geofence.radius,
        notifyOnEnter: geofence.notifyOnEnter,
        notifyOnExit: geofence.notifyOnExit,
        isActive: geofence.isActive
      });
    }
  }, [geofence]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleUseCurrentLocation = async () => {
    try {
      const coords = await getCurrentLocation();
      setFormData(prev => ({
        ...prev,
        latitude: coords.lat,
        longitude: coords.lng
      }));
      toast.success('Using current location');
    } catch (error) {
      console.error('Failed to get location:', error);
      toast.error('Failed to get current location');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error('Please enter a name');
      return;
    }

    if (!formData.latitude || !formData.longitude) {
      toast.error('Please enter coordinates');
      return;
    }

    if (formData.radius < 50 || formData.radius > 10000) {
      toast.error('Radius must be between 50m and 10km');
      return;
    }

    setLoading(true);

    try {
      const geofenceData = {
        name: formData.name.trim(),
        center: {
          type: 'Point',
          coordinates: [parseFloat(formData.longitude), parseFloat(formData.latitude)]
        },
        radius: parseInt(formData.radius),
        notifyOnEnter: formData.notifyOnEnter,
        notifyOnExit: formData.notifyOnExit,
        isActive: formData.isActive
      };

      await onSave(geofenceData);
    } catch (error) {
      console.error('Failed to save geofence:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Name */}
      <div>
        <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
          Geofence Name *
        </label>
        <input
          type="text"
          name="name"
          value={formData.name}
          onChange={handleChange}
          placeholder="e.g., Home, Office, School"
          className="w-full px-4 py-3 bg-white/50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0d59f2]"
          required
        />
      </div>

      {/* Location */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-sm font-semibold text-slate-900 dark:text-white">
            Center Location *
          </label>
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            className="text-sm text-[#0d59f2] hover:underline font-semibold flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-sm">my_location</span>
            Use Current Location
          </button>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              Latitude
            </label>
            <input
              type="number"
              name="latitude"
              value={formData.latitude}
              onChange={handleChange}
              step="any"
              placeholder="40.7128"
              className="w-full px-4 py-3 bg-white/50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0d59f2]"
              required
            />
          </div>
          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              Longitude
            </label>
            <input
              type="number"
              name="longitude"
              value={formData.longitude}
              onChange={handleChange}
              step="any"
              placeholder="-74.0060"
              className="w-full px-4 py-3 bg-white/50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0d59f2]"
              required
            />
          </div>
        </div>
      </div>

      {/* Radius */}
      <div>
        <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
          Radius: {formData.radius}m
        </label>
        <input
          type="range"
          name="radius"
          value={formData.radius}
          onChange={handleChange}
          min="50"
          max="10000"
          step="50"
          className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-[#0d59f2]"
        />
        <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-1">
          <span>50m</span>
          <span>10km</span>
        </div>
      </div>

      {/* Notification Settings */}
      <div>
        <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-3">
          Notification Triggers
        </label>
        <div className="space-y-3">
          <label className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              name="notifyOnEnter"
              checked={formData.notifyOnEnter}
              onChange={handleChange}
              className="w-5 h-5 text-[#0d59f2] rounded focus:ring-2 focus:ring-[#0d59f2]"
            />
            <div className="flex-1">
              <p className="font-semibold text-slate-900 dark:text-white">Notify on Enter</p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Get notified when you enter this area
              </p>
            </div>
            <span className="material-symbols-outlined text-green-500">login</span>
          </label>

          <label className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              name="notifyOnExit"
              checked={formData.notifyOnExit}
              onChange={handleChange}
              className="w-5 h-5 text-[#0d59f2] rounded focus:ring-2 focus:ring-[#0d59f2]"
            />
            <div className="flex-1">
              <p className="font-semibold text-slate-900 dark:text-white">Notify on Exit</p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Get notified when you leave this area
              </p>
            </div>
            <span className="material-symbols-outlined text-red-500">logout</span>
          </label>
        </div>
      </div>

      {/* Active Status */}
      <div>
        <label className="flex items-center gap-3 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg cursor-pointer border border-blue-200 dark:border-blue-800">
          <input
            type="checkbox"
            name="isActive"
            checked={formData.isActive}
            onChange={handleChange}
            className="w-5 h-5 text-[#0d59f2] rounded focus:ring-2 focus:ring-[#0d59f2]"
          />
          <div className="flex-1">
            <p className="font-semibold text-blue-900 dark:text-blue-300">Active</p>
            <p className="text-xs text-blue-800 dark:text-blue-400">
              Enable this geofence immediately
            </p>
          </div>
          <span className="material-symbols-outlined text-blue-500">
            {formData.isActive ? 'toggle_on' : 'toggle_off'}
          </span>
        </label>
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-4">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="flex-1 px-6 py-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="flex-1 px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <span className="material-symbols-outlined animate-spin">refresh</span>
              Saving...
            </>
          ) : (
            <>
              <span className="material-symbols-outlined">save</span>
              {geofence ? 'Update' : 'Create'} Geofence
            </>
          )}
        </button>
      </div>
    </form>
  );
}
