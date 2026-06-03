import { Marker, Tooltip } from 'react-leaflet';
import { formatDistance } from '../utils/markerUtils';
import { createBusinessIcon } from '../utils/customMarkerIcons';
import DistanceTooltip from '../tooltips/DistanceTooltip';

const CATEGORY_ICONS = {
  cafe: '☕', coffee: '☕', restaurant: '🍕', food: '🍕',
  gym: '💪', fitness: '💪', bar: '🍸', nightlife: '🍸',
  shopping: '🛍️', retail: '🛍️', hotel: '🏨', health: '🏥',
  beauty: '💇', gas: '⛽', parking: '🅿️', default: '🏪'
};

/**
 * BusinessMarker - Displays business location on map
 * Shows business name, category icon, rating, and promo badges
 */
function BusinessMarker({ business, onClick = null, isSelected = false, userLocation = null }) {
  const icon = createBusinessIcon(business);
  const categoryIcon = CATEGORY_ICONS[business.category?.toLowerCase()] || CATEGORY_ICONS.default;

  const handleClick = () => {
    if (onClick) {
      onClick({
        id: `business-${business._id}`,
        type: 'business',
        data: business,
        position: {
          lat: business.location.coordinates[1],
          lng: business.location.coordinates[0]
        }
      });
    }
  };

  const markerData = {
    id: `business-${business._id}`,
    type: 'business',
    data: business,
    position: {
      lat: business.location.coordinates[1],
      lng: business.location.coordinates[0]
    }
  };

  return (
    <DistanceTooltip marker={markerData} userLocation={userLocation}>
      <Marker
        position={[business.location.coordinates[1], business.location.coordinates[0]]}
        icon={icon}
        eventHandlers={{
          click: handleClick
        }}
        zIndexOffset={isSelected ? 1000 : 0}
      >
        <Tooltip direction="top" offset={[0, -20]} className="custom-tooltip">
          <div className="text-sm">
            <div className="font-semibold text-white">
              {categoryIcon} {business.name}
            </div>
            {business.category && (
              <div className="text-gray-300 capitalize text-xs">
                {business.category}
              </div>
            )}
            <div className="text-gray-300">
              {formatDistance(business.distance)} away
            </div>
            {business.rating > 0 && (
              <div className="text-yellow-400 text-xs">
                ⭐ {business.rating.toFixed(1)}
                {business.reviewCount > 0 && (
                  <span className="text-gray-400"> ({business.reviewCount})</span>
                )}
              </div>
            )}
            {business.isOpen !== undefined && (
              <div className={`text-xs font-medium ${business.isOpen ? 'text-green-400' : 'text-red-400'}`}>
                {business.isOpen ? '● Open' : '● Closed'}
              </div>
            )}
            {business.activePromotion && (
              <div className="mt-1 bg-yellow-500/20 text-yellow-300 text-xs px-2 py-0.5 rounded-full inline-block">
                🎁 {business.activePromotion}
              </div>
            )}
          </div>
        </Tooltip>
      </Marker>
    </DistanceTooltip>
  );
}

export default BusinessMarker;
