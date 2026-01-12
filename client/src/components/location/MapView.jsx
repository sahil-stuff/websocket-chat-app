import { useEffect, useState, useRef } from 'react'
import { MapPinIcon, UserIcon } from '@heroicons/react/24/solid'

function MapView({ userLocation }) {
  const mapRef = useRef(null)
  const [mapInstance, setMapInstance] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Dynamically import Leaflet to avoid SSR issues
    let map = null
    let mounted = true
    
    const initMap = async () => {
      try {
        // Import Leaflet dynamically
        const L = (await import('leaflet')).default
        await import('leaflet/dist/leaflet.css')
        
        // Fix for default marker icons
        delete L.Icon.Default.prototype._getIconUrl
        L.Icon.Default.mergeOptions({
          iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
          iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
          shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png'
        })

        // Create map
        const center = userLocation 
          ? [userLocation.latitude, userLocation.longitude] 
          : [37.7749, -122.4194] // Default: San Francisco

        if (mapRef.current && !mapInstance && mounted) {
          // Clear any existing map instance
          if (mapRef.current._leaflet_id) {
            return
          }
          
          map = L.map(mapRef.current).setView(center, 13)
          
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          }).addTo(map)

          // Add user marker if location is available
          if (userLocation) {
            const marker = L.marker([userLocation.latitude, userLocation.longitude])
              .addTo(map)
              .bindPopup('<div class="p-2"><p class="font-semibold text-blue-600">Your Location</p><p class="text-sm text-gray-600">You are here</p></div>')

            // Add circle around user
            L.circle([userLocation.latitude, userLocation.longitude], {
              color: 'blue',
              fillColor: 'blue',
              fillOpacity: 0.1,
              radius: 1000
            }).addTo(map)
          }

          if (mounted) {
            setMapInstance(map)
            setLoading(false)
          }
        }
      } catch (error) {
        console.error('Error initializing map:', error)
        if (mounted) {
          setLoading(false)
        }
      }
    }

    if (!mapInstance) {
      initMap()
    }

    // Cleanup
    return () => {
      mounted = false
      if (map) {
        map.remove()
      }
    }
  }, [])

  // Update map center when user location changes
  useEffect(() => {
    if (mapInstance && userLocation) {
      mapInstance.setView([userLocation.latitude, userLocation.longitude], 13)
    }
  }, [userLocation, mapInstance])

  // Update map center when user location changes
  useEffect(() => {
    if (mapInstance && userLocation) {
      mapInstance.setView([userLocation.latitude, userLocation.longitude], 13)
    }
  }, [userLocation, mapInstance])

  return (
    <div className="relative w-full h-full">
      {/* Loading Overlay */}
      {loading && (
        <div className="absolute inset-0 bg-white dark:bg-gray-800 bg-opacity-75 flex items-center justify-center z-[999]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
        </div>
      )}

      {/* Map Container */}
      <div 
        ref={mapRef} 
        className="w-full h-full rounded-lg"
        style={{ minHeight: '400px' }}
      />

      {/* Current Location Button */}
      {userLocation && mapInstance && (
        <button
          onClick={() => {
            mapInstance.setView([userLocation.latitude, userLocation.longitude], 13)
          }}
          className="absolute bottom-4 right-4 z-[1000] p-3 bg-white dark:bg-gray-800 rounded-full shadow-lg hover:shadow-xl transition-shadow"
          title="Center on my location"
        >
          <MapPinIcon className="w-6 h-6 text-blue-500" />
        </button>
      )}
    </div>
  )
}

export default MapView
