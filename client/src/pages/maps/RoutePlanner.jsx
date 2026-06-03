import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '../../components/layouts/MainLayout';
import LeafletMapContainer from '../../components/map/v2/SimpleMapContainer';
import RouteDisplay from '../../components/map/v2/RouteDisplay';
import { getCurrentLocation, geocodeAddress } from '../../utils/mapUtils';
import toast from 'react-hot-toast';

export default function RoutePlanner() {
  const navigate = useNavigate();
  
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [originCoords, setOriginCoords] = useState(null);
  const [destinationCoords, setDestinationCoords] = useState(null);
  const [route, setRoute] = useState(null);
  const [loading, setLoading] = useState(false);
  const [travelMode, setTravelMode] = useState('DRIVING'); // DRIVING, WALKING, BICYCLING, TRANSIT

  useEffect(() => {
    // Get user's current location as default origin
    getCurrentLocation()
      .then(coords => {
        setOriginCoords(coords);
      })
      .catch(err => {
        console.error('Failed to get location:', err);
      });
  }, []);

  const handleCalculateRoute = async () => {
    if (!origin && !originCoords) {
      toast.error('Please enter a starting point');
      return;
    }

    if (!destination) {
      toast.error('Please enter a destination');
      return;
    }

    setLoading(true);

    try {
      // Geocode addresses if needed
      let startCoords = originCoords;
      if (origin && !originCoords) {
        startCoords = await geocodeAddress(origin);
        setOriginCoords(startCoords);
      }

      const endCoords = await geocodeAddress(destination);
      setDestinationCoords(endCoords);

      // Calculate route using Google Directions API
      const directionsService = new window.google.maps.DirectionsService();

      const request = {
        origin: startCoords,
        destination: endCoords,
        travelMode: window.google.maps.TravelMode[travelMode],
        provideRouteAlternatives: true
      };

      directionsService.route(request, (result, status) => {
        if (status === 'OK') {
          setRoute(result);
          toast.success('Route calculated!');
        } else {
          console.error('Directions request failed:', status);
          toast.error('Failed to calculate route');
        }
        setLoading(false);
      });
    } catch (error) {
      console.error('Failed to calculate route:', error);
      toast.error('Failed to calculate route');
      setLoading(false);
    }
  };

  const handleUseCurrentLocation = () => {
    getCurrentLocation()
      .then(coords => {
        setOriginCoords(coords);
        setOrigin('Current Location');
        toast.success('Using current location');
      })
      .catch(err => {
        console.error('Failed to get location:', err);
        toast.error('Failed to get current location');
      });
  };

  const handleSwapLocations = () => {
    const tempOrigin = origin;
    const tempOriginCoords = originCoords;
    
    setOrigin(destination);
    setOriginCoords(destinationCoords);
    setDestination(tempOrigin);
    setDestinationCoords(tempOriginCoords);
  };

  const handleClearRoute = () => {
    setRoute(null);
    setDestination('');
    setDestinationCoords(null);
  };

  const travelModes = [
    { value: 'DRIVING', label: 'Driving', icon: 'directions_car' },
    { value: 'WALKING', label: 'Walking', icon: 'directions_walk' },
    { value: 'BICYCLING', label: 'Bicycling', icon: 'directions_bike' },
    { value: 'TRANSIT', label: 'Transit', icon: 'directions_transit' }
  ];

  return (
    <MainLayout>
      <div className="min-h-screen bg-background-light dark:bg-background-dark">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-6">
            <button
              onClick={() => navigate('/discovery')}
              className="flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors mb-4"
            >
              <span className="material-symbols-outlined">arrow_back</span>
              Back
            </button>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
              Route Planner
            </h1>
            <p className="text-slate-600 dark:text-slate-400">
              Plan your journey with turn-by-turn directions
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Controls Sidebar */}
            <div className="lg:col-span-1 space-y-6">
              {/* Location Inputs */}
              <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 p-6">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
                  Directions
                </h2>

                {/* Origin */}
                <div className="mb-4">
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                    Starting Point
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={origin}
                      onChange={(e) => setOrigin(e.target.value)}
                      placeholder="Enter address or use current location"
                      className="flex-1 px-4 py-3 bg-white/50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0d59f2]"
                    />
                    <button
                      onClick={handleUseCurrentLocation}
                      className="p-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl transition-colors"
                      title="Use current location"
                    >
                      <span className="material-symbols-outlined">my_location</span>
                    </button>
                  </div>
                </div>

                {/* Swap Button */}
                <div className="flex justify-center mb-4">
                  <button
                    onClick={handleSwapLocations}
                    className="p-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                    title="Swap locations"
                  >
                    <span className="material-symbols-outlined">swap_vert</span>
                  </button>
                </div>

                {/* Destination */}
                <div className="mb-6">
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                    Destination
                  </label>
                  <input
                    type="text"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="Enter destination address"
                    className="w-full px-4 py-3 bg-white/50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0d59f2]"
                  />
                </div>

                {/* Travel Mode */}
                <div className="mb-6">
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                    Travel Mode
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {travelModes.map((mode) => (
                      <button
                        key={mode.value}
                        onClick={() => setTravelMode(mode.value)}
                        className={`px-4 py-3 rounded-lg transition-colors flex flex-col items-center gap-1 ${
                          travelMode === mode.value
                            ? 'bg-[#0d59f2] text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        <span className="material-symbols-outlined">{mode.icon}</span>
                        <span className="text-xs font-semibold">{mode.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="space-y-2">
                  <button
                    onClick={handleCalculateRoute}
                    disabled={loading || (!origin && !originCoords) || !destination}
                    className="w-full px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <span className="material-symbols-outlined animate-spin">refresh</span>
                        Calculating...
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined">directions</span>
                        Get Directions
                      </>
                    )}
                  </button>

                  {route && (
                    <button
                      onClick={handleClearRoute}
                      className="w-full px-6 py-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                    >
                      Clear Route
                    </button>
                  )}
                </div>
              </div>

              {/* Route Info */}
              {route && (
                <RouteDisplay route={route} />
              )}
            </div>

            {/* Map */}
            <div className="lg:col-span-2">
              <LeafletMapContainer
                center={originCoords || undefined}
                zoom={13}
                markers={[]}
                className="h-[600px] lg:h-[800px]"
                showUserLocation={true}
              >
                {route && (
                  <div className="absolute top-4 right-4 bg-white/90 dark:bg-black/90 backdrop-blur-sm rounded-lg p-3 shadow-lg">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {route.routes[0].legs[0].distance.text}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {route.routes[0].legs[0].duration.text}
                    </p>
                  </div>
                )}
              </LeafletMapContainer>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
