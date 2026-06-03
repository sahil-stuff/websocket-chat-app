import { XMarkIcon, ArrowPathIcon } from '@heroicons/react/24/outline';

/**
 * AdvancedFilterPanel - Advanced filtering controls for map markers
 * 
 * Provides distance, rating, price, open now, and promotion filters.
 * Uses the magical glassmorphism theme with violet accents.
 *
 * - Distance radius slider (1-50km) — triggers API refetch via onRadiusChange
 * - Minimum rating filter (0-5 stars) — client-side filtering
 * - Price range filter (Free, $, $$, $$$) — client-side multi-select
 * - "Open Now" toggle — client-side schedule check
 * - "Has Promotion" toggle — client-side filtering
 * - All filters call their respective callbacks immediately on change
 *
 * @param {boolean} isOpen - Whether the panel is visible
 * @param {function} onClose - Callback to close the panel
 * @param {number} radius - Current distance radius in km (1-50)
 * @param {function} onRadiusChange - Callback when radius changes (km) — triggers API refetch
 * @param {number} minRating - Current minimum rating threshold (0-5)
 * @param {function} onRatingChange - Callback when rating filter changes
 * @param {string[]} selectedPrices - Currently selected price levels
 * @param {function} onPriceChange - Callback when price selection changes
 * @param {boolean} openNow - Whether "Open Now" filter is active
 * @param {function} onOpenNowChange - Callback when Open Now toggle changes
 * @param {boolean} hasPromotion - Whether "Has Promotion" filter is active
 * @param {function} onPromotionChange - Callback when Has Promotion toggle changes
 * @param {function} onReset - Callback to reset all filters to defaults
 */
export default function AdvancedFilterPanel({
  isOpen,
  onClose,
  radius = 20,
  onRadiusChange,
  minRating = 0,
  onRatingChange,
  selectedPrices = [],
  onPriceChange,
  openNow = false,
  onOpenNowChange,
  hasPromotion = false,
  onPromotionChange,
  onReset
}) {
  if (!isOpen) return null;

  const priceOptions = ['Free', '$', '$$', '$$$'];

  const handlePriceToggle = (price) => {
    const updated = selectedPrices.includes(price)
      ? selectedPrices.filter(p => p !== price)
      : [...selectedPrices, price];
    onPriceChange(updated);
  };

  return (
    <div
      role="dialog"
      aria-label="Advanced Filters"
      className="absolute top-[70px] right-4 w-[280px] z-[100] rounded-2xl p-4 transition-all duration-300 animate-[mm-drop-in_0.2s_ease]"
      style={{
        background: 'var(--mm-surface)',
        backdropFilter: 'var(--mm-glass)',
        WebkitBackdropFilter: 'var(--mm-glass)',
        border: '1px solid var(--mm-border-primary)',
        boxShadow: 'var(--mm-shadow-md)'
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold" style={{ color: 'var(--mm-text-primary)' }}>
          Advanced Filters
        </h3>
        <button
          onClick={onClose}
          aria-label="Close filters"
          className="p-1 rounded-lg transition-all duration-200 hover:bg-white/5"
          style={{ color: 'var(--mm-text-tertiary)' }}
        >
          <XMarkIcon className="w-4 h-4" />
        </button>
      </div>

      {/* Distance Radius Slider */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <label className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--mm-text-secondary)' }}>
            Distance
          </label>
          <span className="text-xs font-bold" style={{ color: 'var(--mm-violet-light)' }}>
            {radius} km
          </span>
        </div>
        <input
          type="range"
          min="1"
          max="50"
          value={radius}
          onChange={(e) => onRadiusChange(parseInt(e.target.value, 10))}
          aria-label={`Distance radius: ${radius} kilometers`}
          className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
          style={{
            background: `linear-gradient(to right, var(--mm-violet) 0%, var(--mm-violet) ${((radius - 1) / 49) * 100}%, rgba(255,255,255,0.08) ${((radius - 1) / 49) * 100}%, rgba(255,255,255,0.08) 100%)`,
            accentColor: 'var(--mm-violet)'
          }}
        />
        <div className="flex justify-between mt-1">
          <span className="text-[10px]" style={{ color: 'var(--mm-text-tertiary)' }}>1 km</span>
          <span className="text-[10px]" style={{ color: 'var(--mm-text-tertiary)' }}>50 km</span>
        </div>
      </div>

      {/* Minimum Rating */}
      <div className="mb-4">
        <label className="text-[11px] font-semibold uppercase tracking-wider block mb-2" style={{ color: 'var(--mm-text-secondary)' }}>
          Min Rating
        </label>
        <div className="flex gap-1">
          {[0, 1, 2, 3, 4, 5].map((rating) => (
            <button
              key={rating}
              onClick={() => onRatingChange(rating)}
              aria-label={rating === 0 ? 'Any rating' : `${rating} stars minimum`}
              aria-pressed={minRating === rating}
              className="flex-1 py-1.5 rounded-lg text-[11px] font-semibold transition-all duration-200"
              style={{
                background: minRating === rating ? 'var(--mm-violet)' : 'rgba(255,255,255,0.05)',
                color: minRating === rating ? '#fff' : 'var(--mm-text-secondary)',
                boxShadow: minRating === rating ? 'var(--mm-shadow-violet-sm)' : 'none'
              }}
            >
              {rating === 0 ? 'Any' : `${rating}★`}
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div className="mb-4">
        <label className="text-[11px] font-semibold uppercase tracking-wider block mb-2" style={{ color: 'var(--mm-text-secondary)' }}>
          Price Range
        </label>
        <div className="flex gap-1.5">
          {priceOptions.map((price) => (
            <button
              key={price}
              onClick={() => handlePriceToggle(price)}
              aria-label={`Price: ${price}`}
              aria-pressed={selectedPrices.includes(price)}
              className="flex-1 py-1.5 rounded-lg text-[11px] font-semibold transition-all duration-200"
              style={{
                background: selectedPrices.includes(price) ? 'var(--mm-violet)' : 'rgba(255,255,255,0.05)',
                color: selectedPrices.includes(price) ? '#fff' : 'var(--mm-text-secondary)',
                boxShadow: selectedPrices.includes(price) ? 'var(--mm-shadow-violet-sm)' : 'none'
              }}
            >
              {price}
            </button>
          ))}
        </div>
      </div>

      {/* Divider */}
      <div className="my-3" style={{ borderTop: '1px solid var(--mm-border-secondary)' }} />

      {/* Toggles */}
      <div className="space-y-3 mb-4">
        {/* Open Now Toggle */}
        <div className="flex items-center justify-between">
          <span className="text-xs" style={{ color: 'var(--mm-text-secondary)' }}>Open Now</span>
          <button
            onClick={() => onOpenNowChange(!openNow)}
            role="switch"
            aria-checked={openNow}
            aria-label="Filter by open now"
            className="w-9 h-5 rounded-full transition-all duration-200 relative"
            style={{
              background: openNow ? 'var(--mm-violet)' : 'rgba(255,255,255,0.1)',
              boxShadow: openNow ? '0 0 8px rgba(124, 58, 237, 0.4)' : 'none'
            }}
          >
            <div
              className="absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all duration-200"
              style={{ left: openNow ? '18px' : '2px' }}
            />
          </button>
        </div>

        {/* Has Promotion Toggle */}
        <div className="flex items-center justify-between">
          <span className="text-xs" style={{ color: 'var(--mm-text-secondary)' }}>Has Promotion</span>
          <button
            onClick={() => onPromotionChange(!hasPromotion)}
            role="switch"
            aria-checked={hasPromotion}
            aria-label="Filter by has promotion"
            className="w-9 h-5 rounded-full transition-all duration-200 relative"
            style={{
              background: hasPromotion ? 'var(--mm-violet)' : 'rgba(255,255,255,0.1)',
              boxShadow: hasPromotion ? '0 0 8px rgba(124, 58, 237, 0.4)' : 'none'
            }}
          >
            <div
              className="absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all duration-200"
              style={{ left: hasPromotion ? '18px' : '2px' }}
            />
          </button>
        </div>
      </div>

      {/* Reset Filters Button */}
      <button
        onClick={onReset}
        className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition-all duration-200 hover:brightness-110"
        style={{
          background: 'rgba(255,255,255,0.05)',
          color: 'var(--mm-text-secondary)',
          border: '1px solid var(--mm-border-secondary)'
        }}
      >
        <ArrowPathIcon className="w-3.5 h-3.5" />
        Reset Filters
      </button>
    </div>
  );
}
