import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '../../components/layouts/MainLayout';
import DatingNavBar from '../../components/dating/DatingNavBar';
import ConfirmModal from '../../components/common/ConfirmModal';
import api from '../../services/api';

export default function DatingProfile() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [alertModal, setAlertModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const response = await api.get('/dating/profile');
      
      if (response.success) {
        setProfile(response.data);
      }
    } catch (error) {
      console.error('Failed to load profile:', error);
      
      if (error.response?.status === 404) {
        setAlertModal({
          isOpen: true,
          title: 'No Profile Found',
          message: 'You need to create a dating profile first.',
          confirmText: 'Create Profile',
          confirmButtonClass: 'bg-pink-500 hover:bg-pink-600',
          onConfirm: () => navigate('/dating/create')
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePauseToggle = async () => {
    try {
      const endpoint = profile.privacy.pauseProfile ? '/dating/profile/resume' : '/dating/profile/pause';
      const response = await api.post(endpoint);
      
      if (response.success) {
        setProfile(response.data);
        setAlertModal({
          isOpen: true,
          title: 'Success',
          message: profile.privacy.pauseProfile 
            ? 'Your profile is now active and visible to others'
            : 'Your profile is now paused and hidden from discovery',
          confirmButtonClass: 'bg-green-500 hover:bg-green-600',
          onConfirm: () => {}
        });
      }
    } catch (error) {
      console.error('Failed to toggle pause:', error);
      setAlertModal({
        isOpen: true,
        title: 'Error',
        message: 'Failed to update profile status',
        confirmButtonClass: 'bg-red-500 hover:bg-red-600',
        onConfirm: () => {}
      });
    }
  };

  const handleDeleteProfile = () => {
    setAlertModal({
      isOpen: true,
      title: 'Delete Dating Profile',
      message: 'Are you sure you want to delete your dating profile? This action cannot be undone. All your matches and conversations will be lost.',
      confirmText: 'Delete',
      cancelText: 'Cancel',
      confirmButtonClass: 'bg-red-500 hover:bg-red-600',
      onConfirm: async () => {
        try {
          await api.delete('/dating/profile');
          setAlertModal({
            isOpen: true,
            title: 'Profile Deleted',
            message: 'Your dating profile has been deleted successfully.',
            confirmButtonClass: 'bg-green-500 hover:bg-green-600',
            onConfirm: () => navigate('/dating')
          });
        } catch (error) {
          console.error('Failed to delete profile:', error);
          setAlertModal({
            isOpen: true,
            title: 'Error',
            message: 'Failed to delete profile. Please try again.',
            confirmButtonClass: 'bg-red-500 hover:bg-red-600',
            onConfirm: () => {}
          });
        }
      }
    });
  };

  const nextPhoto = () => {
    if (profile?.photos?.length > 0) {
      setCurrentPhotoIndex((prev) => (prev + 1) % profile.photos.length);
    }
  };

  const prevPhoto = () => {
    if (profile?.photos?.length > 0) {
      setCurrentPhotoIndex((prev) => (prev - 1 + profile.photos.length) % profile.photos.length);
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-screen pb-20">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-500 mx-auto mb-4"></div>
            <p className="text-gray-400">Loading profile...</p>
          </div>
        </div>
        <DatingNavBar />
      </MainLayout>
    );
  }

  if (!profile) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-screen pb-20">
          <div className="text-center">
            <p className="text-gray-400 mb-4">No profile found</p>
            <button
              onClick={() => navigate('/dating/create')}
              className="px-6 py-2 bg-pink-500 hover:bg-pink-600 text-white rounded-full"
            >
              Create Profile
            </button>
          </div>
        </div>
        <DatingNavBar />
        <ConfirmModal
          isOpen={alertModal.isOpen}
          onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
          onConfirm={alertModal.onConfirm}
          title={alertModal.title}
          message={alertModal.message}
          confirmText={alertModal.confirmText}
          cancelText={alertModal.cancelText}
          confirmButtonClass={alertModal.confirmButtonClass}
        />
      </MainLayout>
    );
  }

  const primaryPhoto = profile.photos?.find(p => p.isPrimary) || profile.photos?.[0];

  return (
    <MainLayout>
      <div className="max-w-2xl mx-auto px-4 py-6 pb-24">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-white">My Profile</h1>
          <button
            onClick={() => navigate('/dating/settings')}
            className="px-4 py-2 bg-white/10 hover:bg-white/20 backdrop-blur-xl rounded-full text-white transition-all"
          >
            Edit Profile
          </button>
        </div>

        {/* Photo Carousel */}
        {profile.photos && profile.photos.length > 0 && (
          <div className="relative mb-6 rounded-2xl overflow-hidden bg-white/5 backdrop-blur-xl">
            <div className="aspect-[3/4] relative">
              <img
                src={profile.photos[currentPhotoIndex]?.url || primaryPhoto?.url}
                alt={profile.displayName}
                className="w-full h-full object-cover"
              />
              
              {/* Photo Navigation */}
              {profile.photos.length > 1 && (
                <>
                  <button
                    onClick={prevPhoto}
                    className="absolute left-2 top-1/2 transform -translate-y-1/2 w-10 h-10 bg-black/50 hover:bg-black/70 rounded-full flex items-center justify-center text-white"
                  >
                    ←
                  </button>
                  <button
                    onClick={nextPhoto}
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 w-10 h-10 bg-black/50 hover:bg-black/70 rounded-full flex items-center justify-center text-white"
                  >
                    →
                  </button>
                  
                  {/* Photo Indicators */}
                  <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-2">
                    {profile.photos.map((_, index) => (
                      <div
                        key={index}
                        className={`w-2 h-2 rounded-full ${
                          index === currentPhotoIndex ? 'bg-white' : 'bg-white/30'
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Profile Info */}
        <div className="bg-white/5 backdrop-blur-xl rounded-2xl p-6 mb-6">
          <h2 className="text-3xl font-bold text-white mb-2">
            {profile.displayName}, {profile.age}
          </h2>
          
          {profile.profession && (
            <p className="text-gray-300 mb-4 capitalize">{profile.profession}</p>
          )}
          
          {profile.bio && (
            <p className="text-gray-300 mb-4">{profile.bio}</p>
          )}
          
          {/* Interests */}
          {profile.interests && profile.interests.length > 0 && (
            <div className="mb-4">
              <h3 className="text-sm font-semibold text-gray-400 mb-2">Interests</h3>
              <div className="flex flex-wrap gap-2">
                {profile.interests.map((interest, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-pink-500/20 text-pink-300 rounded-full text-sm capitalize"
                  >
                    {interest}
                  </span>
                ))}
              </div>
            </div>
          )}
          
          {/* Activities */}
          {profile.activities && profile.activities.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-400 mb-2">Activities</h3>
              <div className="flex flex-wrap gap-2">
                {profile.activities.map((activity, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-blue-500/20 text-blue-300 rounded-full text-sm capitalize"
                  >
                    {activity}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="space-y-3">
          <button
            onClick={handlePauseToggle}
            className={`w-full py-3 rounded-xl font-medium transition-all ${
              profile.privacy?.pauseProfile
                ? 'bg-green-500/20 text-green-300 hover:bg-green-500/30'
                : 'bg-yellow-500/20 text-yellow-300 hover:bg-yellow-500/30'
            }`}
          >
            {profile.privacy?.pauseProfile ? '▶️ Resume Profile' : '⏸️ Pause Profile'}
          </button>
          
          <button
            onClick={handleDeleteProfile}
            className="w-full py-3 bg-red-500/20 text-red-300 hover:bg-red-500/30 rounded-xl font-medium transition-all"
          >
            🗑️ Delete Profile
          </button>
        </div>
      </div>

      <DatingNavBar />
      
      <ConfirmModal
        isOpen={alertModal.isOpen}
        onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
        onConfirm={alertModal.onConfirm}
        title={alertModal.title}
        message={alertModal.message}
        confirmText={alertModal.confirmText}
        cancelText={alertModal.cancelText}
        confirmButtonClass={alertModal.confirmButtonClass}
      />
    </MainLayout>
  );
}
