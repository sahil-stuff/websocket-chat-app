import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '../../components/layouts/MainLayout';
import LeafletMapContainer from '../../components/map/v2/SimpleMapContainer';
import GeofenceEditor from '../../components/map/v2/GeofenceEditor';
import GlassModal from '../../components/ui/GlassModal';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function GeofenceManager() {
  const navigate = useNavigate();
  
  const [geofences, setGeofences] = useState([]);
  const [selectedGeofence, setSelectedGeofence] = useState(null);
  const [loading, setLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);

  useEffect(() => {
    loadGeofences();
  }, []);

  const loadGeofences = async () => {
    try {
      setLoading(true);
      const response = await api.get('/geofences');
      
      if (response.success) {
        setGeofences(response.data.geofences || []);
      }
    } catch (error) {
      console.error('Failed to load geofences:', error);
      toast.error('Failed to load geofences');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGeofence = async (geofenceData) => {
    try {
      const response = await api.post('/geofences', geofenceData);
      
      if (response.success) {
        toast.success('Geofence created successfully!');
        setCreateModalOpen(false);
        loadGeofences();
      }
    } catch (error) {
      console.error('Failed to create geofence:', error);
      toast.error('Failed to create geofence');
    }
  };

  const handleUpdateGeofence = async (geofenceId, geofenceData) => {
    try {
      const response = await api.put(`/geofences/${geofenceId}`, geofenceData);
      
      if (response.success) {
        toast.success('Geofence updated successfully!');
        setEditModalOpen(false);
        setSelectedGeofence(null);
        loadGeofences();
      }
    } catch (error) {
      console.error('Failed to update geofence:', error);
      toast.error('Failed to update geofence');
    }
  };

  const handleDeleteGeofence = async (geofenceId) => {
    if (!window.confirm('Are you sure you want to delete this geofence?')) {
      return;
    }

    try {
      const response = await api.delete(`/geofences/${geofenceId}`);
      
      if (response.success) {
        toast.success('Geofence deleted');
        loadGeofences();
      }
    } catch (error) {
      console.error('Failed to delete geofence:', error);
      toast.error('Failed to delete geofence');
    }
  };

  const handleToggleActive = async (geofenceId, isActive) => {
    try {
      const response = await api.patch(`/geofences/${geofenceId}/toggle`, {
        isActive: !isActive
      });
      
      if (response.success) {
        toast.success(isActive ? 'Geofence deactivated' : 'Geofence activated');
        loadGeofences();
      }
    } catch (error) {
      console.error('Failed to toggle geofence:', error);
      toast.error('Failed to update geofence');
    }
  };

  // Convert geofences to map circles
  const mapCircles = geofences.map(geofence => ({
    center: {
      lat: geofence.center.coordinates[1],
      lng: geofence.center.coordinates[0]
    },
    radius: geofence.radius,
    fillColor: geofence.isActive ? '#0d59f2' : '#94a3b8',
    fillOpacity: 0.2,
    strokeColor: geofence.isActive ? '#0d59f2' : '#94a3b8',
    strokeOpacity: 0.8,
    strokeWeight: 2
  }));

  return (
    <MainLayout>
      <div className="min-h-screen bg-background-light dark:bg-background-dark">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
                  Geofence Manager
                </h1>
                <p className="text-slate-600 dark:text-slate-400">
                  Create location-based alerts and notifications
                </p>
              </div>
              
              <button
                onClick={() => setCreateModalOpen(true)}
                className="px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-semibold transition-colors flex items-center gap-2"
              >
                <span className="material-symbols-outlined">add</span>
                Create Geofence
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Geofences List */}
            <div className="lg:col-span-1 space-y-4">
              <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 p-6">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
                  Active Geofences ({geofences.filter(g => g.isActive).length})
                </h2>

                {loading ? (
                  <div className="text-center py-8">
                    <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-blue-500/20 flex items-center justify-center">
                      <span className="material-symbols-outlined text-blue-500 text-2xl animate-spin">refresh</span>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-400">Loading...</p>
                  </div>
                ) : geofences.length === 0 ? (
                  <div className="text-center py-8">
                    <span className="material-symbols-outlined text-slate-400 text-5xl mb-3">fence</span>
                    <p className="text-slate-600 dark:text-slate-400 mb-4">No geofences yet</p>
                    <button
                      onClick={() => setCreateModalOpen(true)}
                      className="px-4 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-lg font-semibold transition-colors text-sm"
                    >
                      Create First Geofence
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[600px] overflow-y-auto">
                    {geofences.map((geofence) => (
                      <div
                        key={geofence._id}
                        className={`p-4 rounded-lg border transition-all cursor-pointer ${
                          geofence.isActive
                            ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800'
                            : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                        }`}
                        onClick={() => setSelectedGeofence(geofence)}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <h3 className="font-semibold text-slate-900 dark:text-white mb-1">
                              {geofence.name}
                            </h3>
                            <p className="text-xs text-slate-600 dark:text-slate-400">
                              Radius: {geofence.radius}m
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleActive(geofence._id, geofence.isActive);
                              }}
                              className={`p-1 rounded transition-colors ${
                                geofence.isActive
                                  ? 'text-green-600 dark:text-green-400'
                                  : 'text-slate-400'
                              }`}
                              title={geofence.isActive ? 'Active' : 'Inactive'}
                            >
                              <span className="material-symbols-outlined text-lg">
                                {geofence.isActive ? 'toggle_on' : 'toggle_off'}
                              </span>
                            </button>
                          </div>
                        </div>

                        {/* Notification Types */}
                        <div className="flex flex-wrap gap-1 mb-2">
                          {geofence.notifyOnEnter && (
                            <span className="px-2 py-1 bg-green-500/20 text-green-700 dark:text-green-400 rounded text-xs font-semibold">
                              Enter
                            </span>
                          )}
                          {geofence.notifyOnExit && (
                            <span className="px-2 py-1 bg-red-500/20 text-red-700 dark:text-red-400 rounded text-xs font-semibold">
                              Exit
                            </span>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="flex gap-2 mt-3">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedGeofence(geofence);
                              setEditModalOpen(true);
                            }}
                            className="flex-1 px-3 py-1.5 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteGeofence(geofence._id);
                            }}
                            className="px-3 py-1.5 bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded text-xs font-semibold hover:bg-red-200 dark:hover:bg-red-900/30 transition-colors"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Map */}
            <div className="lg:col-span-2">
              <LeafletMapContainer
                markers={[]}
                className="h-[700px]"
                showUserLocation={true}
              >
                {/* Render geofence circles on map */}
                {/* Note: This would require additional implementation to render circles */}
              </LeafletMapContainer>
            </div>
          </div>
        </div>

        {/* Create Geofence Modal */}
        <GlassModal
          isOpen={createModalOpen}
          onClose={() => setCreateModalOpen(false)}
          title="Create Geofence"
          size="lg"
        >
          <GeofenceEditor
            onSave={handleCreateGeofence}
            onCancel={() => setCreateModalOpen(false)}
          />
        </GlassModal>

        {/* Edit Geofence Modal */}
        <GlassModal
          isOpen={editModalOpen}
          onClose={() => {
            setEditModalOpen(false);
            setSelectedGeofence(null);
          }}
          title="Edit Geofence"
          size="lg"
        >
          {selectedGeofence && (
            <GeofenceEditor
              geofence={selectedGeofence}
              onSave={(data) => handleUpdateGeofence(selectedGeofence._id, data)}
              onCancel={() => {
                setEditModalOpen(false);
                setSelectedGeofence(null);
              }}
            />
          )}
        </GlassModal>
      </div>
    </MainLayout>
  );
}
