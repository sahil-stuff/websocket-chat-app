import { useState } from 'react';

export default function EventFilters({ filters, onFilterChange }) {
  const [isExpanded, setIsExpanded] = useState(true);

  const categories = [
    { value: 'all', label: 'All Categories', icon: 'apps' },
    { value: 'music', label: 'Music', icon: 'music_note' },
    { value: 'sports', label: 'Sports', icon: 'sports_soccer' },
    { value: 'food', label: 'Food & Drink', icon: 'restaurant' },
    { value: 'art', label: 'Arts & Culture', icon: 'palette' },
    { value: 'tech', label: 'Technology', icon: 'computer' },
    { value: 'business', label: 'Business', icon: 'business_center' },
    { value: 'education', label: 'Education', icon: 'school' },
    { value: 'health', label: 'Health & Wellness', icon: 'favorite' },
    { value: 'entertainment', label: 'Entertainment', icon: 'theater_comedy' },
    { value: 'other', label: 'Other', icon: 'event' }
  ];

  const dateOptions = [
    { value: 'all', label: 'Any Time' },
    { value: 'today', label: 'Today' },
    { value: 'week', label: 'This Week' },
    { value: 'month', label: 'This Month' }
  ];

  return (
    <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 overflow-hidden">
      {/* Header */}
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors lg:cursor-default lg:hover:bg-transparent"
      >
        <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
          <span className="material-symbols-outlined">tune</span>
          Filters
        </h3>
        <button className="lg:hidden">
          <span className="material-symbols-outlined text-slate-600 dark:text-slate-400">
            {isExpanded ? 'expand_less' : 'expand_more'}
          </span>
        </button>
      </div>

      {/* Filters Content */}
      <div className={`${isExpanded ? 'block' : 'hidden'} lg:block`}>
        <div className="p-4 space-y-6 border-t border-slate-200/50 dark:border-white/10">
          {/* Search */}
          <div>
            <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
              Search Events
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                search
              </span>
              <input
                type="text"
                value={filters.search}
                onChange={(e) => onFilterChange({ search: e.target.value })}
                placeholder="Search by name or location..."
                className="w-full pl-10 pr-4 py-2 bg-white/50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0d59f2]"
              />
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
              Category
            </label>
            <div className="space-y-1">
              {categories.map((category) => (
                <button
                  key={category.value}
                  onClick={() => onFilterChange({ category: category.value })}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${
                    filters.category === category.value
                      ? 'bg-[#0d59f2] text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="material-symbols-outlined text-lg">
                    {category.icon}
                  </span>
                  <span className="text-sm">{category.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Date */}
          <div>
            <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
              Date
            </label>
            <div className="space-y-1">
              {dateOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => onFilterChange({ date: option.value })}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors ${
                    filters.date === option.value
                      ? 'bg-[#0d59f2] text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="text-sm">{option.label}</span>
                  {filters.date === option.value && (
                    <span className="material-symbols-outlined text-lg">check</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Distance */}
          <div>
            <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
              Distance: {filters.distance === 50 ? '50+ km' : `${filters.distance} km`}
            </label>
            <input
              type="range"
              min="1"
              max="50"
              value={filters.distance}
              onChange={(e) => onFilterChange({ distance: parseInt(e.target.value) })}
              className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-[#0d59f2]"
            />
            <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-1">
              <span>1 km</span>
              <span>50+ km</span>
            </div>
          </div>

          {/* Reset Filters */}
          <button
            onClick={() => onFilterChange({
              category: 'all',
              date: 'all',
              distance: 25,
              search: ''
            })}
            className="w-full px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors font-semibold text-sm"
          >
            Reset Filters
          </button>
        </div>
      </div>
    </div>
  );
}
