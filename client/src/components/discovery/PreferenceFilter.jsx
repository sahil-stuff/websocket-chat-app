import { useState, useEffect } from 'react';
import GlassModal from '../ui/GlassModal';

const INTERESTS = [
  'Music', 'Sports', 'Art', 'Technology', 'Gaming', 'Food', 'Travel',
  'Photography', 'Reading', 'Movies', 'Fitness', 'Cooking', 'Dancing',
  'Hiking', 'Yoga', 'Fashion', 'Writing', 'Pets', 'Nature', 'Science'
];

const ACTIVITIES = [
  'Concerts', 'Hiking', 'Dining', 'Coffee', 'Gaming', 'Sports',
  'Museums', 'Theater', 'Clubbing', 'Beach', 'Camping', 'Shopping',
  'Festivals', 'Volunteering', 'Networking', 'Workshops'
];

const RELATIONSHIP_GOALS = [
  'Dating', 'Friendship', 'Networking', 'Activity Partners', 'Long-term'
];

export default function PreferenceFilter({ isOpen, onClose, preferences, onUpdate }) {
  const [formData, setFormData] = useState({
    ageRange: { min: 18, max: 99 },
    genderPreference: [],
    interests: [],
    activities: [],
    relationshipGoals: [],
    searchRadius: 10,
    discoveryEnabled: true
  });

  useEffect(() => {
    if (preferences) {
      setFormData({
        ageRange: preferences.ageRange || { min: 18, max: 99 },
        genderPreference: preferences.genderPreference || [],
        interests: preferences.interests || [],
        activities: preferences.activities || [],
        relationshipGoals: preferences.relationshipGoals || [],
        searchRadius: preferences.searchRadius || 10,
        discoveryEnabled: preferences.discoveryEnabled !== false
      });
    }
  }, [preferences]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onUpdate(formData);
    onClose();
  };

  const toggleArrayItem = (array, item) => {
    if (array.includes(item)) {
      return array.filter(i => i !== item);
    } else {
      return [...array, item];
    }
  };

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={onClose}
      title="Discovery Preferences"
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Discovery Toggle */}
        <div className="flex items-center justify-between p-4 bg-white/50 dark:bg-white/5 rounded-xl">
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-white">Enable Discovery</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">Show me in discovery feed</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={formData.discoveryEnabled}
              onChange={(e) => setFormData({ ...formData, discoveryEnabled: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-300 dark:bg-slate-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-pink-300 dark:peer-focus:ring-pink-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-pink-500"></div>
          </label>
        </div>

        {/* Age Range */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
            Age Range: {formData.ageRange.min} - {formData.ageRange.max}
          </label>
          <div className="flex items-center gap-4">
            <input
              type="range"
              min="18"
              max="99"
              value={formData.ageRange.min}
              onChange={(e) => setFormData({
                ...formData,
                ageRange: { ...formData.ageRange, min: parseInt(e.target.value) }
              })}
              className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-pink-500"
            />
            <input
              type="range"
              min="18"
              max="99"
              value={formData.ageRange.max}
              onChange={(e) => setFormData({
                ...formData,
                ageRange: { ...formData.ageRange, max: parseInt(e.target.value) }
              })}
              className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-pink-500"
            />
          </div>
        </div>

        {/* Search Radius */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
            Search Radius: {formData.searchRadius}km
          </label>
          <input
            type="range"
            min="1"
            max="100"
            value={formData.searchRadius}
            onChange={(e) => setFormData({ ...formData, searchRadius: parseInt(e.target.value) })}
            className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-pink-500"
          />
        </div>

        {/* Gender Preference */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
            Gender Preference
          </label>
          <div className="flex flex-wrap gap-2">
            {['male', 'female', 'non-binary', 'other'].map((gender) => (
              <button
                key={gender}
                type="button"
                onClick={() => setFormData({
                  ...formData,
                  genderPreference: toggleArrayItem(formData.genderPreference, gender)
                })}
                className={`px-4 py-2 rounded-xl font-medium transition-colors ${
                  formData.genderPreference.includes(gender)
                    ? 'bg-pink-500 text-white'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {gender.charAt(0).toUpperCase() + gender.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Interests */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
            Interests ({formData.interests.length} selected)
          </label>
          <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto">
            {INTERESTS.map((interest) => (
              <button
                key={interest}
                type="button"
                onClick={() => setFormData({
                  ...formData,
                  interests: toggleArrayItem(formData.interests, interest.toLowerCase())
                })}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  formData.interests.includes(interest.toLowerCase())
                    ? 'bg-pink-500 text-white'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {interest}
              </button>
            ))}
          </div>
        </div>

        {/* Activities */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
            Activities ({formData.activities.length} selected)
          </label>
          <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto">
            {ACTIVITIES.map((activity) => (
              <button
                key={activity}
                type="button"
                onClick={() => setFormData({
                  ...formData,
                  activities: toggleArrayItem(formData.activities, activity.toLowerCase())
                })}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  formData.activities.includes(activity.toLowerCase())
                    ? 'bg-blue-500 text-white'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {activity}
              </button>
            ))}
          </div>
        </div>

        {/* Relationship Goals */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
            Relationship Goals
          </label>
          <div className="flex flex-wrap gap-2">
            {RELATIONSHIP_GOALS.map((goal) => (
              <button
                key={goal}
                type="button"
                onClick={() => setFormData({
                  ...formData,
                  relationshipGoals: toggleArrayItem(formData.relationshipGoals, goal.toLowerCase())
                })}
                className={`px-4 py-2 rounded-xl font-medium transition-colors ${
                  formData.relationshipGoals.includes(goal.toLowerCase())
                    ? 'bg-purple-500 text-white'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {goal}
              </button>
            ))}
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex gap-3 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-6 py-3 bg-white/70 dark:bg-white/5 hover:bg-white/90 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 rounded-xl font-semibold transition-colors border border-slate-200/50 dark:border-white/10"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex-1 px-6 py-3 bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white rounded-xl font-semibold transition-colors"
          >
            Apply Filters
          </button>
        </div>
      </form>
    </GlassModal>
  );
}
