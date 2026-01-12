import { useState, useEffect } from 'react'
import { MapPinIcon, UserGroupIcon, GlobeAltIcon, CalendarIcon, ClockIcon, Cog6ToothIcon } from '@heroicons/react/24/outline'
import MapView from '../components/location/MapView'
import NearbyUsers from '../components/location/NearbyUsers'
import LocalGroups from '../components/location/LocalGroups'
import LocalEvents from '../components/location/LocalEvents'
import LocationPrivacy from '../components/location/LocationPrivacy'
import locationService from '../services/locationService'

function Location() {
  const [userLocation, setUserLocation] = useState(null)
  const [locationSharing, setLocationSharing] = useState(false)
  const [locationError, setLocationError] = useState(null)
  const [nearbyUsers, setNearbyUsers] = useState([])
  const [localGroups, setLocalGroups] = useState([])
  const [localEvents, setLocalEvents] = useState([])
  const [showPrivacySettings, setShowPrivacySettings] = useState(false)
  const [loading, setLoading] = useState(true)
  const [watchId, setWatchId] = useState(null)

  // Get user's location
  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords
          setUserLocation({ latitude, longitude })
          setLocationSharing(true)
          setLoading(false)

          // Update backend with location
          try {
            await locationService.updateLocation(latitude, longitude, position.coords.accuracy)
            fetchNearbyData()
          } catch (error) {
            console.error('Error updating location:', error)
          }
        },
        (error) => {
          setLocationError(error.message)
          setLoading(false)
        }
      )
    } else {
      setLocationError('Geolocation is not supported by your browser')
      setLoading(false)
    }
  }, [])

  // Watch for location changes
  useEffect(() => {
    if (locationSharing && 'geolocation' in navigator) {
      const id = navigator.geolocation.watchPosition(
        async (position) => {
          const { latitude, longitude } = position.coords
          setUserLocation({ latitude, longitude })
          
          // Update backend with location
          try {
            await locationService.updateLocation(latitude, longitude, position.coords.accuracy)
          } catch (error) {
            console.error('Error updating location:', error)
          }
        },
        (error) => {
          console.error('Error watching location:', error)
        }
      )
      setWatchId(id)

      return () => {
        if (id) {
          navigator.geolocation.clearWatch(id)
        }
      }
    }
  }, [locationSharing])

  // Fetch nearby data
  const fetchNearbyData = async () => {
    try {
      const [usersRes, groupsRes, eventsRes] = await Promise.all([
        locationService.getNearbyUsers(10),
        locationService.getNearbyCommunities(10),
        locationService.getNearbyEvents(10)
      ])
      setNearbyUsers(usersRes?.users || [])
      setLocalGroups(groupsRes?.communities || [])
      setLocalEvents(eventsRes?.events || [])
    } catch (error) {
      console.error('Error fetching nearby data:', error)
    }
  }

  // Toggle location sharing
  const handleLocationToggle = async () => {
    if (locationSharing) {
      // Turn off location sharing
      if (watchId) {
        navigator.geolocation.clearWatch(watchId)
        setWatchId(null)
      }
      setLocationSharing(false)
    } else {
      // Turn on location sharing
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const { latitude, longitude } = position.coords
            setUserLocation({ latitude, longitude })
            setLocationSharing(true)
            
            try {
              await locationService.updateLocation(latitude, longitude, position.coords.accuracy)
              fetchNearbyData()
            } catch (error) {
              console.error('Error updating location:', error)
            }
          },
          (error) => {
            setLocationError(error.message)
          }
        )
      }
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <MapPinIcon className="w-8 h-8 text-blue-500" />
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Location Features
              </h1>
            </div>
            <button
              onClick={() => setShowPrivacySettings(!showPrivacySettings)}
              className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <Cog6ToothIcon className="w-6 h-6 text-gray-600 dark:text-gray-400" />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Privacy Settings Modal */}
        {showPrivacySettings && (
          <div className="mb-6">
            <LocationPrivacy onClose={() => setShowPrivacySettings(false)} />
          </div>
        )}

        {/* Your Location Card */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <MapPinIcon className="w-6 h-6 text-blue-500" />
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Your Location
                </h2>
                {loading ? (
                  <p className="text-sm text-gray-500">Detecting location...</p>
                ) : locationError ? (
                  <p className="text-sm text-red-500">{locationError}</p>
                ) : userLocation ? (
                  <p className="text-sm text-gray-500">
                    {userLocation.latitude.toFixed(6)}, {userLocation.longitude.toFixed(6)}
                  </p>
                ) : (
                  <p className="text-sm text-gray-500">Location not available</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600 dark:text-gray-400">Share Location</span>
              <button
                onClick={handleLocationToggle}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  locationSharing ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    locationSharing ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Map View */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden mb-6">
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              <GlobeAltIcon className="w-5 h-5" />
              Nearby Users & Places
            </h2>
          </div>
          <div className="h-96">
            <MapView userLocation={userLocation} />
          </div>
        </div>

        {/* Nearby Users */}
        {nearbyUsers.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
              <UserGroupIcon className="w-5 h-5" />
              Nearby Users ({nearbyUsers.length})
            </h2>
            <NearbyUsers users={nearbyUsers} />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Local Groups */}
          {localGroups.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
                <UserGroupIcon className="w-5 h-5" />
                Local Groups ({localGroups.length})
              </h2>
              <LocalGroups groups={localGroups} />
            </div>
          )}

          {/* Local Events */}
          {localEvents.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
                <CalendarIcon className="w-5 h-5" />
                Local Events & Meetups ({localEvents.length})
              </h2>
              <LocalEvents events={localEvents} />
            </div>
          )}
        </div>

        {/* Empty State */}
        {!loading && locationSharing && nearbyUsers.length === 0 && localGroups.length === 0 && localEvents.length === 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-12 text-center">
            <MapPinIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              No nearby activity
            </h3>
            <p className="text-gray-500 dark:text-gray-400">
              There are no users, groups, or events near your location right now.
            </p>
          </div>
        )}

        {/* Location History */}
        <div className="mt-6 bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              <ClockIcon className="w-5 h-5" />
              Location History
            </h2>
            <button
              onClick={async () => {
                try {
                  await locationService.clearLocationHistory()
                  alert('Location history cleared!')
                } catch (error) {
                  alert('Failed to clear history')
                }
              }}
              className="px-4 py-2 text-sm font-medium text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
            >
              Clear History
            </button>
          </div>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Your location history is stored securely and can be cleared at any time.
          </p>
        </div>
      </div>
    </div>
  )
}

export default Location
