import LoadingSpinner from '../../common/LoadingSpinner';
import { XMarkIcon, ArrowPathIcon } from '@heroicons/react/24/outline';

/**
 * MapHUD - Heads-up display for map overlay elements
 * Shows loading, errors, marker counts, and notifications
 */
function MapHUD({
  loading = false,
  error = null,
  onRetry = null,
  totalMarkers = 0,
  markersByType = {},
  notificationCount = 0,
  notificationMessage = '',
  onDismissNotification = null
}) {
  return (
    <>
      {/* Loading Indicator */}
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/30 z-[2000] pointer-events-none">
          <div className="bg-white/10 backdrop-blur-md rounded-lg p-6">
            <LoadingSpinner />
            <p className="text-white text-sm mt-2">Loading map data...</p>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-[2000] max-w-md">
          <div className="bg-red-500 text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-3">
            <span className="flex-1">{error}</span>
            {onRetry && (
              <button
                onClick={onRetry}
                className="flex items-center gap-1 px-3 py-1 bg-white text-red-500 rounded hover:bg-gray-100 transition text-sm font-semibold"
              >
                <ArrowPathIcon className="h-4 w-4" />
                Retry
              </button>
            )}
          </div>
        </div>
      )}

      {/* Marker Counter */}
      {!loading && totalMarkers > 0 && (
        <div className="absolute top-4 left-4 z-[1000]">
          <div className="bg-white/10 backdrop-blur-md px-4 py-3 rounded-lg shadow-lg">
            <div className="text-sm font-semibold text-white">
              {totalMarkers} {totalMarkers === 1 ? 'location' : 'locations'} found
            </div>
            <div className="text-xs text-white/80 mt-1 space-y-0.5">
              {markersByType.dating > 0 && (
                <div>💕 {markersByType.dating} profiles</div>
              )}
              {markersByType.events > 0 && (
                <div>📅 {markersByType.events} events</div>
              )}
              {markersByType.businesses > 0 && (
                <div>🏪 {markersByType.businesses} businesses</div>
              )}
              {markersByType.friends > 0 && (
                <div>👥 {markersByType.friends} friends</div>
              )}
              {markersByType.groups > 0 && (
                <div>👨‍👩‍👧‍👦 {markersByType.groups} groups</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* No Data Message */}
      {!loading && totalMarkers === 0 && !error && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-[2000] max-w-md">
          <div className="bg-yellow-500/90 backdrop-blur-sm text-white px-4 py-3 rounded-lg shadow-lg text-center">
            <p className="font-semibold">No content found nearby</p>
            <p className="text-sm mt-1">Try zooming out or moving the map</p>
          </div>
        </div>
      )}

      {/* Notification Badge */}
      {notificationCount > 0 && notificationMessage && (
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-[2000] max-w-md">
          <div className="bg-blue-500 text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-3">
            <span className="flex-1">
              <span className="font-semibold">{notificationCount} new</span> - {notificationMessage}
            </span>
            {onDismissNotification && (
              <button
                onClick={onDismissNotification}
                className="hover:bg-white/20 rounded p-1 transition"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default MapHUD;
