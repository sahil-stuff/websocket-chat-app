import { Navigation } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';

/**
 * LocationButton - Button to center map on user's location
 * Uses callback props rather than useMap() so it can render outside MapContainer
 */
function LocationButton({ onLocationFound = null, isActive = false }) {
  const [loading, setLoading] = useState(false);

  const handleClick = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }

    setLoading(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        if (onLocationFound) {
          onLocationFound({ lat: latitude, lng: longitude });
        }
        toast.success('Location found!');
        setLoading(false);
      },
      (error) => {
        console.error('Geolocation error:', error);
        toast.error('Unable to get your location. Please enable location services.');
        setLoading(false);
      }
    );
  };

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className={`bg-white/90 backdrop-blur-sm hover:bg-white p-3 rounded-lg shadow-lg transition-all duration-200 hover:scale-110 disabled:opacity-50 disabled:cursor-not-allowed ${isActive ? 'ring-2 ring-blue-500' : ''}`}
      title="Center on my location"
    >
      <Navigation className={`w-5 h-5 ${loading ? 'animate-pulse text-gray-400' : 'text-blue-600'}`} />
    </button>
  );
}

export default LocationButton;
