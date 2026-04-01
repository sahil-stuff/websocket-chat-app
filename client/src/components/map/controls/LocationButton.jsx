import { useMap } from 'react-leaflet';
import { Navigation } from 'lucide-react';
import { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import toast from 'react-hot-toast';

/**
 * LocationButton - Button to center map on user's location
 * Renders as a Leaflet control
 */
function LocationButton({ onLocationFound = null }) {
  const map = useMap();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Create control container
    const controlDiv = document.createElement('div');
    controlDiv.className = 'leaflet-control leaflet-bar';
    controlDiv.style.cssText = 'position: absolute; bottom: 20px; right: 20px; z-index: 1000;';

    // Create button
    const button = document.createElement('button');
    button.className = 'bg-white/90 backdrop-blur-sm hover:bg-white p-3 rounded-lg shadow-lg transition-all duration-200 hover:scale-110 disabled:opacity-50 disabled:cursor-not-allowed';
    button.title = 'Center on my location';
    button.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-blue-600">
        <polygon points="3 11 22 2 13 21 11 13 3 11"></polygon>
      </svg>
    `;

    button.onclick = () => {
      if (!navigator.geolocation) {
        toast.error('Geolocation is not supported by your browser');
        return;
      }

      setLoading(true);
      button.disabled = true;
      button.classList.add('opacity-50', 'cursor-not-allowed');

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          map.setView([latitude, longitude], 15, {
            animate: true,
            duration: 1
          });
          
          if (onLocationFound) {
            onLocationFound({ lat: latitude, lng: longitude });
          }
          
          toast.success('Location found!');
          setLoading(false);
          button.disabled = false;
          button.classList.remove('opacity-50', 'cursor-not-allowed');
        },
        (error) => {
          console.error('Geolocation error:', error);
          toast.error('Unable to get your location. Please enable location services.');
          setLoading(false);
          button.disabled = false;
          button.classList.remove('opacity-50', 'cursor-not-allowed');
        }
      );
    };

    controlDiv.appendChild(button);
    map.getContainer().appendChild(controlDiv);

    // Cleanup
    return () => {
      if (controlDiv.parentNode) {
        controlDiv.parentNode.removeChild(controlDiv);
      }
    };
  }, [map, onLocationFound]);

  return null; // This component doesn't render React elements
}

export default LocationButton;
