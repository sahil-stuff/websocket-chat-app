import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet'
import { MapPinIcon, UserIcon } from '@heroicons/react/24/solid'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import locationService from '../../services/locationService'

// Fix for default marker icons in Leaflet
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png'
})

// Custom user marker icon
const createUserMarkerIcon = (avatarUrl) => {
  return L.divIcon({
    className: 'custom-user-marker',
    html: `
      <div class="relative">
        <div class="w-10 h-10 rounded-full border-2 border-blue-500 bg-white overflow-hidden shadow-lg">
          ${avatarUrl 
            ? `<img src="${avatarUrl}" alt="User" class="w-full h-full object-cover" />`
            : `<div class="w-full h-full bg-blue-500 flex items-center justify-center">
                <svg class="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                </svg>
              </div>`
          }
        </div>
        <div class="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-blue-500"></div>
      </div>
    `,
    iconSize: [40, 50],
    iconAnchor: [20, 50],
    popupAnchor: [0, -50]
  })
}

// Component to update map center
function MapCenterUpdater({ center }) {
  const map = useMap()
  
  useEffect(() => {
    if (center) {
      map.setView(center, map.getZoom())
    }
  }, [center, map])
  
  return null
}

function MapView({ userLocation }) {
  const [mapData, setMapData] = useState({
    users: [],
    stories: [],
    communities: [],
    events: []
  })
  const [showLayers, setShowLayers] = useState({
    users: true,
    stories: true,
    communities: true,
    events: true
  })
  const [loading, setLoading] = useState(true)

  // Default center (San Francisco)
  const defaultCenter = [37.7749, -122.4194]
  const center = userLocation 
    ? [userLocation.latitude, userLocation.longitude] 
    : defaultCenter

  // Fetch map data
  useEffect(() => {
    const fetchMapData = async () => {
      try {
        const data = await locationService.getMapData()
        setMapData(data)
        setLoading(false)
      } catch (error) {
        console.error('Error fetching map data:', error)
        setLoading(false)
      }
    }

    if (userLocation) {
      fetchMapData()
    } else {
      setLoading(false)
    }
  }, [userLocation])

  // Toggle layer visibility
  const toggleLayer = (layer) => {
    setShowLayers(prev => ({
      ...prev,
      [layer]: !prev[layer]
    }))
  }

  return (
    <div className="relative w-full h-full">
      {/* Layer Controls */}
      <div className="absolute top-4 right-4 z-[1000] bg-white dark:bg-gray-800 rounded-lg shadow-lg p-2 space-y-2">
        <div className="text-xs font-semibold text-gray-700 dark:text-gray-300 px-2 mb-2">
          Layers
        </div>
        {Object.entries(showLayers).map(([layer, visible]) => (
          <button
            key={layer}
            onClick={() => toggleLayer(layer)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded text-sm font-medium transition-colors w-full ${
              visible
                ? 'bg-blue-500 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
            }`}
          >
            <span className="capitalize">{layer}</span>
          </button>
        ))}
      </div>

      {/* Loading Overlay */}
      {loading && (
        <div className="absolute inset-0 bg-white dark:bg-gray-800 bg-opacity-75 flex items-center justify-center z-[999]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
        </div>
      )}

      {/* Map */}
      <MapContainer
        center={center}
        zoom={13}
        scrollWheelZoom={true}
        className="w-full h-full rounded-lg"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        <MapCenterUpdater center={userLocation ? [userLocation.latitude, userLocation.longitude] : null} />

        {/* Current User Location */}
        {userLocation && (
          <>
            <Marker
              position={[userLocation.latitude, userLocation.longitude]}
              icon={createUserMarkerIcon(null)}
            >
              <Popup>
                <div className="p-2">
                  <p className="font-semibold text-blue-600">Your Location</p>
                  <p className="text-sm text-gray-600">You are here</p>
                </div>
              </Popup>
            </Marker>
            <Circle
              center={[userLocation.latitude, userLocation.longitude]}
              radius={1000}
              pathOptions={{ color: 'blue', fillColor: 'blue', fillOpacity: 0.1 }}
            />
          </>
        )}

        {/* Nearby Users */}
        {showLayers.users && mapData.users && mapData.users.map((user) => (
          <Marker
            key={user._id}
            position={[user.location.coordinates.latitude, user.location.coordinates.longitude]}
            icon={createUserMarkerIcon(user.profilePicture)}
          >
            <Popup>
              <div className="p-2">
                <div className="flex items-center gap-2 mb-2">
                  {user.profilePicture ? (
                    <img
                      src={user.profilePicture}
                      alt={user.username}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center">
                      <UserIcon className="w-6 h-6 text-white" />
                    </div>
                  )}
                  <div>
                    <p className="font-semibold text-gray-900">{user.username}</p>
                    <p className="text-xs text-gray-500">@{user.handle || user.username}</p>
                  </div>
                </div>
                {user.distance && (
                  <p className="text-sm text-gray-600">{user.distance.toFixed(2)} km away</p>
                )}
                <button className="mt-2 w-full px-3 py-1.5 bg-blue-500 text-white text-sm font-medium rounded-lg hover:bg-blue-600">
                  Message
                </button>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Communities (if layer is enabled) */}
        {showLayers.communities && mapData.communities && mapData.communities.map((community) => (
          community.location && (
            <Marker
              key={community._id}
              position={[community.location.coordinates.latitude, community.location.coordinates.longitude]}
            >
              <Popup>
                <div className="p-2">
                  <p className="font-semibold text-purple-600">{community.name}</p>
                  <p className="text-sm text-gray-600">{community.memberCount} members</p>
                  {community.distance && (
                    <p className="text-sm text-gray-600">{community.distance.toFixed(2)} km away</p>
                  )}
                </div>
              </Popup>
            </Marker>
          )
        ))}

        {/* Events (if layer is enabled) */}
        {showLayers.events && mapData.events && mapData.events.map((event) => (
          event.location && (
            <Marker
              key={event._id}
              position={[event.location.coordinates.latitude, event.location.coordinates.longitude]}
            >
              <Popup>
                <div className="p-2">
                  <p className="font-semibold text-green-600">{event.title}</p>
                  <p className="text-sm text-gray-600">{event.attendeeCount} attending</p>
                  {event.distance && (
                    <p className="text-sm text-gray-600">{event.distance.toFixed(2)} km away</p>
                  )}
                </div>
              </Popup>
            </Marker>
          )
        ))}
      </MapContainer>

      {/* Current Location Button */}
      {userLocation && (
        <button
          onClick={() => {
            // This will trigger the MapCenterUpdater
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
