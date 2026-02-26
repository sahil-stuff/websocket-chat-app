export default function BusinessCard({ business, onClick }) {
  const formatDistance = (meters) => {
    if (meters < 1000) {
      return `${Math.round(meters)}m away`;
    }
    return `${(meters / 1000).toFixed(1)}km away`;
  };

  const renderStars = (rating) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;

    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(
          <span key={i} className="material-symbols-outlined text-yellow-500 text-sm">
            star
          </span>
        );
      } else if (i === fullStars && hasHalfStar) {
        stars.push(
          <span key={i} className="material-symbols-outlined text-yellow-500 text-sm">
            star_half
          </span>
        );
      } else {
        stars.push(
          <span key={i} className="material-symbols-outlined text-slate-300 dark:text-slate-600 text-sm">
            star
          </span>
        );
      }
    }
    return stars;
  };

  const isOpen = () => {
    if (!business.hours || business.hours.length === 0) return null;
    
    const now = new Date();
    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const today = dayNames[now.getDay()];
    const currentTime = now.getHours() * 60 + now.getMinutes();

    const todayHours = business.hours.find(h => h.day === today);
    if (!todayHours) return false;

    const [openHour, openMin] = todayHours.open.split(':').map(Number);
    const [closeHour, closeMin] = todayHours.close.split(':').map(Number);
    const openTime = openHour * 60 + openMin;
    const closeTime = closeHour * 60 + closeMin;

    return currentTime >= openTime && currentTime <= closeTime;
  };

  const openStatus = isOpen();

  return (
    <div
      onClick={onClick}
      className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl overflow-hidden border border-slate-200/50 dark:border-white/10 hover:shadow-xl transition-all duration-300 hover:scale-105 cursor-pointer"
    >
      {/* Business Image */}
      <div className="relative h-48 bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-800">
        {business.photos && business.photos.length > 0 ? (
          <img
            src={business.photos[0]}
            alt={business.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="material-symbols-outlined text-slate-400 text-6xl">store</span>
          </div>
        )}
        
        {/* Category Badge */}
        <div className="absolute top-3 left-3 px-3 py-1 bg-white/90 dark:bg-black/90 backdrop-blur-sm rounded-full text-xs font-semibold text-slate-700 dark:text-slate-300">
          {business.category}
        </div>

        {/* Open/Closed Badge */}
        {openStatus !== null && (
          <div className={`absolute top-3 right-3 px-3 py-1 backdrop-blur-sm rounded-full text-xs font-semibold ${
            openStatus
              ? 'bg-green-500/90 text-white'
              : 'bg-red-500/90 text-white'
          }`}>
            {openStatus ? 'Open' : 'Closed'}
          </div>
        )}
      </div>

      {/* Business Info */}
      <div className="p-4">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1 truncate">
          {business.name}
        </h3>
        
        {business.description && (
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-3 line-clamp-2">
            {business.description}
          </p>
        )}

        {/* Rating */}
        <div className="flex items-center gap-2 mb-2">
          <div className="flex items-center">
            {renderStars(business.rating || 0)}
          </div>
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            {business.rating ? business.rating.toFixed(1) : '0.0'}
          </span>
          <span className="text-sm text-slate-500 dark:text-slate-500">
            ({business.reviewCount || 0})
          </span>
        </div>

        {/* Distance */}
        {business.distance && (
          <div className="flex items-center gap-1 text-sm text-slate-600 dark:text-slate-400 mb-3">
            <span className="material-symbols-outlined text-sm">location_on</span>
            {formatDistance(business.distance)}
          </div>
        )}

        {/* Address */}
        {business.address && (
          <p className="text-xs text-slate-500 dark:text-slate-500 truncate">
            {business.address.street}, {business.address.city}
          </p>
        )}

        {/* Quick Actions */}
        <div className="flex gap-2 mt-4">
          <button
            onClick={(e) => {
              e.stopPropagation();
              // Handle directions
            }}
            className="flex-1 px-3 py-2 bg-blue-500/20 text-blue-500 rounded-lg text-sm font-medium hover:bg-blue-500/30 transition-colors flex items-center justify-center gap-1"
          >
            <span className="material-symbols-outlined text-sm">directions</span>
            Directions
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              // Handle call
            }}
            className="flex-1 px-3 py-2 bg-green-500/20 text-green-500 rounded-lg text-sm font-medium hover:bg-green-500/30 transition-colors flex items-center justify-center gap-1"
          >
            <span className="material-symbols-outlined text-sm">call</span>
            Call
          </button>
        </div>
      </div>
    </div>
  );
}
