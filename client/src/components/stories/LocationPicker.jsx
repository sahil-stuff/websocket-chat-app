import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'

export default function LocationPicker({ onSelect, onClose, selectedLocation }) {
  const { token } = useSelector((state) => state.auth)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [currentLocation, setCurrentLocation] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    try {
      getCurrentLocation()
    } catch (err) {
      console.error('LocationPicker initialization error:', err)
      setError('Failed to initialize location picker')
    }
  }, [])

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser')
      return
    }

    setLoading(true)
    setError(null)

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords
        
        try {
          // Use backend proxy instead of direct API call
          const response = await fetch(
            `/api/location/reverse?lat=${latitude}&lon=${longitude}`,
            {
              headers: {
                'Authorization': `Bearer ${token || localStorage.getItem('token')}`
              }
            }
          )
          
          if (!response.ok) {
            throw new Error('Failed to reverse geocode')
          }
          
          const result = await response.json()
          
          if (result.success) {
            setCurrentLocation(result.data)
          } else {
            throw new Error(result.message)
          }
        } catch (err) {
          console.error('Reverse geocoding error:', err)
          setCurrentLocation({
            latitude,
            longitude,
            name: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
            address: {}
          })
        }
        
        setLoading(false)
      },
      (err) => {
        console.error('Geolocation error:', err)
        let errorMessage = 'Unable to get your location. '
        
        if (err.code === 1) {
          errorMessage += 'Please allow location permissions.'
        } else if (err.code === 2) {
          errorMessage += 'Location unavailable.'
        } else if (err.code === 3) {
          errorMessage += 'Request timeout.'
        }
        
        setError(errorMessage)
        setLoading(false)
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    )
  }

  const handleSearch = async () => {
    if (!searchQuery.trim()) return

    setSearching(true)
    setError(null)

    try {
      // Use backend proxy instead of direct API call
      const response = await fetch(
        `/api/location/search?q=${encodeURIComponent(searchQuery)}`,
        {
          headers: {
            'Authorization': `Bearer ${token || localStorage.getItem('token')}`
          }
        }
      )

      if (!response.ok) {
        throw new Error('Failed to search locations')
      }

      const result = await response.json()

      if (result.success) {
        setSearchResults(result.data)
      } else {
        throw new Error(result.message)
      }
    } catch (err) {
      console.error('Location search error:', err)
      setError('Failed to search locations')
    }

    setSearching(false)
  }

  const handleSelectLocation = (location) => {
    if (!location || !location.latitude || !location.longitude) {
      console.error('Invalid location data:', location)
      return
    }
    
    onSelect({
      latitude: location.latitude,
      longitude: location.longitude,
      name: location.name || 'Unknown Location',
      address: location.address || {}
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-[10050] bg-black/95 backdrop-blur-sm flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/10">
        <h2 className="text-white text-xl font-semibold">Add Location</h2>
        <button
          onClick={onClose}
          className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
        >
          <span className="material-symbols-outlined text-white">close</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="p-4 border-b border-white/10">
        <div className="flex gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Search for a location..."
            className="flex-1 px-4 py-2 bg-white/10 text-white rounded-full border border-white/20 focus:outline-none focus:border-[#0d59f2] placeholder-white/50"
          />
          <button
            onClick={handleSearch}
            disabled={searching}
            className="px-6 py-2 bg-[#0d59f2] text-white rounded-full font-medium hover:bg-[#0d59f2]/90 disabled:opacity-50"
          >
            {searching ? 'Searching...' : 'Search'}
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {/* Current Location */}
        <div className="mb-6">
          <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
            <span className="material-symbols-outlined">my_location</span>
            Current Location
          </h3>
          
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <span className="material-symbols-outlined text-white text-4xl animate-spin">refresh</span>
            </div>
          ) : error ? (
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
              <p className="text-red-400 text-sm mb-3">{error}</p>
              <button
                onClick={getCurrentLocation}
                className="px-4 py-2 bg-[#0d59f2] text-white rounded-full text-sm font-medium hover:bg-[#0d59f2]/90"
              >
                Try Again
              </button>
            </div>
          ) : currentLocation ? (
            <button
              onClick={() => handleSelectLocation(currentLocation)}
              className="w-full flex items-start gap-3 p-4 bg-white/5 hover:bg-white/10 rounded-lg transition-colors text-left"
            >
              <span className="material-symbols-outlined text-[#0d59f2] text-2xl">location_on</span>
              <div className="flex-1">
                <p className="text-white font-medium">{currentLocation.name}</p>
                <p className="text-white/60 text-sm mt-1">
                  {currentLocation.latitude.toFixed(6)}, {currentLocation.longitude.toFixed(6)}
                </p>
              </div>
              <span className="material-symbols-outlined text-white/60">chevron_right</span>
            </button>
          ) : null}
        </div>

        {/* Search Results */}
        {searchResults.length > 0 && (
          <div>
            <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
              <span className="material-symbols-outlined">search</span>
              Search Results
            </h3>
            <div className="space-y-2">
              {searchResults.map((location, index) => (
                <button
                  key={index}
                  onClick={() => handleSelectLocation(location)}
                  className="w-full flex items-start gap-3 p-4 bg-white/5 hover:bg-white/10 rounded-lg transition-colors text-left"
                >
                  <span className="material-symbols-outlined text-[#0d59f2] text-2xl">location_on</span>
                  <div className="flex-1">
                    <p className="text-white font-medium">{location.name}</p>
                    <p className="text-white/60 text-sm mt-1">
                      {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-white/60">chevron_right</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && !currentLocation && searchResults.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-white/50">
            <span className="material-symbols-outlined text-6xl mb-4">location_searching</span>
            <p>Search for a location or use your current location</p>
          </div>
        )}
      </div>

      {/* Selected Location Preview */}
      {selectedLocation && (
        <div className="p-4 border-t border-white/10 bg-white/5">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-[#0d59f2]">check_circle</span>
            <div className="flex-1">
              <p className="text-white font-medium">{selectedLocation.name}</p>
              <p className="text-white/60 text-sm">
                {selectedLocation.latitude.toFixed(4)}, {selectedLocation.longitude.toFixed(4)}
              </p>
            </div>
            <button
              onClick={() => onSelect(null)}
              className="text-white/60 hover:text-white"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
