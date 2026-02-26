import { useState, useEffect } from 'react';
import GlassModal from '../ui/GlassModal';

const CATEGORIES = [
  'Restaurant', 'Cafe', 'Bar', 'Shop', 'Gym', 'Salon', 'Spa',
  'Hotel', 'Hospital', 'Pharmacy', 'Bank', 'Gas Station',
  'Supermarket', 'Mall', 'Cinema', 'Museum', 'Park', 'Other'
];

export default function BusinessFilters({ isOpen, onClose, filters, onUpdate }) {
  const [formData, setFormData] = useState({
    category: '',
    radius: 5,
    rating: 0,
    priceRange: '',
    openNow: false
  });

  useEffect(() => {
    if (filters) {
      setFormData(filters);
    }
  }, [filters]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onUpdate(formData);
  };

  const handleReset = () => {
    const resetFilters = {
      category: '',
      radius: 5,
      rating: 0,
      priceRange: '',
      openNow: false
    };
    setFormData(resetFilters);
    onUpdate(resetFilters);
  };

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={onClose}
      title="Filter Businesses"
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Search Radius */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
            Search Radius: {formData.radius}km
          </label>
          <input
            type="range"
            min="1"
            max="50"
            value={formData.radius}
            onChange={(e) => setFormData({ ...formData, radius: parseInt(e.target.value) })}
            className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
          />
          <div className="flex justify-between text-xs text-slate-500 dark:text-slate-500 mt-1">
            <span>1km</span>
            <span>50km</span>
          </div>
        </div>

        {/* Category */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
            Category
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setFormData({ ...formData, category: '' })}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                formData.category === ''
                  ? 'bg-blue-500 text-white'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              All
            </button>
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setFormData({ ...formData, category: category.toLowerCase() })}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  formData.category === category.toLowerCase()
                    ? 'bg-blue-500 text-white'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {/* Minimum Rating */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
            Minimum Rating
          </label>
          <div className="flex gap-2">
            {[0, 1, 2, 3, 4, 5].map((rating) => (
              <button
                key={rating}
                type="button"
                onClick={() => setFormData({ ...formData, rating })}
                className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  formData.rating === rating
                    ? 'bg-yellow-500 text-white'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {rating === 0 ? 'Any' : `${rating}+`}
              </button>
            ))}
          </div>
        </div>

        {/* Price Range */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
            Price Range
          </label>
          <div className="flex gap-2">
            {['', '$', '$$', '$$$', '$$$$'].map((price) => (
              <button
                key={price || 'any'}
                type="button"
                onClick={() => setFormData({ ...formData, priceRange: price })}
                className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  formData.priceRange === price
                    ? 'bg-green-500 text-white'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {price || 'Any'}
              </button>
            ))}
          </div>
        </div>

        {/* Open Now Toggle */}
        <div className="flex items-center justify-between p-4 bg-white/50 dark:bg-white/5 rounded-xl">
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-white">Open Now</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">Only show businesses that are currently open</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={formData.openNow}
              onChange={(e) => setFormData({ ...formData, openNow: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-300 dark:bg-slate-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-500"></div>
          </label>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4">
          <button
            type="button"
            onClick={handleReset}
            className="flex-1 px-6 py-3 bg-white/70 dark:bg-white/5 hover:bg-white/90 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 rounded-xl font-semibold transition-colors border border-slate-200/50 dark:border-white/10"
          >
            Reset
          </button>
          <button
            type="submit"
            className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white rounded-xl font-semibold transition-colors"
          >
            Apply Filters
          </button>
        </div>
      </form>
    </GlassModal>
  );
}
