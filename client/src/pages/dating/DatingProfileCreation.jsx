import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import ConfirmModal from '../../components/common/ConfirmModal';

export default function DatingProfileCreation() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [mainProfile, setMainProfile] = useState(null);
  
  // Alert modal state
  const [alertModal, setAlertModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'OK',
    confirmButtonClass: 'bg-blue-500 hover:bg-blue-600',
    onConfirm: () => {}
  });
  
  // Form data
  const [formData, setFormData] = useState({
    // Step 1: Basic Info
    displayName: '',
    age: '',
    gender: '',
    bio: '',
    
    // Step 2: Photos
    photos: [],
    primaryPhotoIndex: 0,
    
    // Step 3: Interests & Activities
    interests: [],
    activities: [],
    profession: '',
    
    // Step 4: Match Preferences
    preferences: {
      ageRange: { min: 18, max: 99 },
      genderPreference: [],
      searchRadius: 10,
      relationshipGoals: []
    }
  });

  // Predefined options
  const genderOptions = ['male', 'female', 'non-binary', 'other'];
  const interestOptions = [
    'travel', 'music', 'movies', 'sports', 'fitness', 'cooking',
    'reading', 'art', 'photography', 'gaming', 'technology', 'fashion',
    'food', 'nature', 'pets', 'dancing', 'yoga', 'meditation'
  ];
  const activityOptions = [
    'hiking', 'concerts', 'dining', 'coffee', 'sports',
    'museums', 'nightlife', 'movies', 'gaming', 'shopping',
    'beach', 'parks', 'gym', 'yoga', 'cycling'
  ];
  const professionOptions = [
    'technology', 'healthcare', 'education', 'finance', 'arts',
    'business', 'engineering', 'marketing', 'sales', 'legal',
    'hospitality', 'retail', 'student', 'entrepreneur', 'other'
  ];
  const relationshipGoalOptions = [
    'dating', 'friendship', 'networking', 'casual', 'serious'
  ];

  // Load main profile data
  useEffect(() => {
    loadMainProfile();
  }, []);

  const loadMainProfile = async () => {
    try {
      const userStr = localStorage.getItem('user');
      if (userStr) {
        const user = JSON.parse(userStr);
        setMainProfile(user);
      }
    } catch (error) {
      console.error('Failed to load main profile:', error);
    }
  };

  const handleImportFromMain = () => {
    if (!mainProfile) return;
    
    setFormData(prev => ({
      ...prev,
      displayName: mainProfile.name || '',
      bio: mainProfile.bio || '',
      // Age would need to be calculated from birthdate if available
    }));
    
    setAlertModal({
      isOpen: true,
      title: 'Success',
      message: 'Data imported from main profile',
      confirmButtonClass: 'bg-green-500 hover:bg-green-600',
      onConfirm: () => {}
    });
  };

  const handleInputChange = (field, value) => {
    // For age field, keep as string in state but will convert to number on submit
    // This allows the input to work properly while typing
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handlePreferenceChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        [field]: value
      }
    }));
  };

  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files);
    
    if (formData.photos.length + files.length > 6) {
      setAlertModal({
        isOpen: true,
        title: 'Photo Limit Reached',
        message: 'Maximum 6 photos allowed. Please remove some photos before adding more.',
        confirmButtonClass: 'bg-red-500 hover:bg-red-600',
        onConfirm: () => {}
      });
      return;
    }

    setLoading(true);
    try {
      const uploadedPhotos = [];
      
      for (const file of files) {
        const formDataUpload = new FormData();
        formDataUpload.append('file', file);
        
        const response = await api.post('/upload/avatar', formDataUpload, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        
        if (response.success) {
          uploadedPhotos.push({
            url: response.data.url,
            order: formData.photos.length + uploadedPhotos.length,
            isPrimary: formData.photos.length === 0 && uploadedPhotos.length === 0,
            uploadedAt: new Date().toISOString()
          });
        }
      }
      
      setFormData(prev => ({
        ...prev,
        photos: [...prev.photos, ...uploadedPhotos]
      }));
      
      setAlertModal({
        isOpen: true,
        title: 'Success',
        message: `${uploadedPhotos.length} photo(s) uploaded successfully`,
        confirmButtonClass: 'bg-green-500 hover:bg-green-600',
        onConfirm: () => {}
      });
    } catch (error) {
      console.error('Failed to upload photos:', error);
      setAlertModal({
        isOpen: true,
        title: 'Upload Failed',
        message: 'Failed to upload photos. Please try again.',
        confirmButtonClass: 'bg-red-500 hover:bg-red-600',
        onConfirm: () => {}
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRemovePhoto = (index) => {
    setFormData(prev => {
      const newPhotos = prev.photos.filter((_, i) => i !== index);
      // If removed photo was primary, make first photo primary
      if (prev.primaryPhotoIndex === index && newPhotos.length > 0) {
        newPhotos[0].isPrimary = true;
        return { ...prev, photos: newPhotos, primaryPhotoIndex: 0 };
      }
      return { ...prev, photos: newPhotos };
    });
  };

  const handleSetPrimaryPhoto = (index) => {
    setFormData(prev => ({
      ...prev,
      photos: prev.photos.map((photo, i) => ({
        ...photo,
        isPrimary: i === index
      })),
      primaryPhotoIndex: index
    }));
  };

  const toggleArrayItem = (array, item) => {
    if (array.includes(item)) {
      return array.filter(i => i !== item);
    }
    return [...array, item];
  };

  const validateStep = (step) => {
    switch (step) {
      case 1:
        // Validate display name
        if (!formData.displayName || !formData.displayName.trim()) {
          setAlertModal({
            isOpen: true,
            title: 'Validation Error',
            message: 'Display name is required',
            confirmButtonClass: 'bg-red-500 hover:bg-red-600',
            onConfirm: () => {}
          });
          return false;
        }
        
        if (formData.displayName.trim().length < 2) {
          setAlertModal({
            isOpen: true,
            title: 'Validation Error',
            message: 'Display name must be at least 2 characters long',
            confirmButtonClass: 'bg-red-500 hover:bg-red-600',
            onConfirm: () => {}
          });
          return false;
        }
        
        // Validate age - convert string to number and check
        const ageStr = String(formData.age).trim();
        if (!ageStr) {
          setAlertModal({
            isOpen: true,
            title: 'Validation Error',
            message: 'Age is required',
            confirmButtonClass: 'bg-red-500 hover:bg-red-600',
            onConfirm: () => {}
          });
          return false;
        }
        
        const ageNum = parseInt(ageStr, 10);
        if (isNaN(ageNum)) {
          setAlertModal({
            isOpen: true,
            title: 'Validation Error',
            message: 'Age must be a valid number',
            confirmButtonClass: 'bg-red-500 hover:bg-red-600',
            onConfirm: () => {}
          });
          return false;
        }
        
        if (ageNum < 18) {
          setAlertModal({
            isOpen: true,
            title: 'Age Restriction',
            message: 'You must be at least 18 years old to use the dating feature',
            confirmButtonClass: 'bg-red-500 hover:bg-red-600',
            onConfirm: () => {}
          });
          return false;
        }
        
        if (ageNum > 99) {
          setAlertModal({
            isOpen: true,
            title: 'Validation Error',
            message: 'Please enter a valid age (maximum 99)',
            confirmButtonClass: 'bg-red-500 hover:bg-red-600',
            onConfirm: () => {}
          });
          return false;
        }
        
        // Validate gender
        if (!formData.gender) {
          setAlertModal({
            isOpen: true,
            title: 'Validation Error',
            message: 'Gender is required',
            confirmButtonClass: 'bg-red-500 hover:bg-red-600',
            onConfirm: () => {}
          });
          return false;
        }
        
        return true;
      
      case 2:
        if (formData.photos.length === 0) {
          setAlertModal({
            isOpen: true,
            title: 'Photos Required',
            message: 'At least one photo is required to create your dating profile',
            confirmButtonClass: 'bg-red-500 hover:bg-red-600',
            onConfirm: () => {}
          });
          return false;
        }
        return true;
      
      case 3:
        // Optional step, always valid
        return true;
      
      case 4:
        if (formData.preferences.genderPreference.length === 0) {
          setAlertModal({
            isOpen: true,
            title: 'Preferences Required',
            message: 'Please select at least one gender preference',
            confirmButtonClass: 'bg-red-500 hover:bg-red-600',
            onConfirm: () => {}
          });
          return false;
        }
        if (formData.preferences.relationshipGoals.length === 0) {
          setAlertModal({
            isOpen: true,
            title: 'Preferences Required',
            message: 'Please select at least one relationship goal',
            confirmButtonClass: 'bg-red-500 hover:bg-red-600',
            onConfirm: () => {}
          });
          return false;
        }
        return true;
      
      default:
        return true;
    }
  };

  const handleNext = () => {
    console.log('[DatingProfileCreation] Next button clicked!');
    console.log('[DatingProfileCreation] Current step:', currentStep);
    console.log('[DatingProfileCreation] Form data:', formData);
    
    if (validateStep(currentStep)) {
      console.log('[DatingProfileCreation] Validation passed, moving to next step');
      setCurrentStep(prev => Math.min(prev + 1, 4));
    } else {
      console.log('[DatingProfileCreation] Validation failed');
    }
  };

  const handleBack = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleSubmit = async () => {
    if (!validateStep(4)) return;

    setLoading(true);
    try {
      // Get user's location first
      let locationData = null;
      try {
        const position = await new Promise((resolve, reject) => {
          if (!navigator.geolocation) {
            reject(new Error('Geolocation not supported'));
            return;
          }
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
          });
        });
        
        locationData = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy
        };
        
        console.log('Location captured:', locationData);
      } catch (locationError) {
        console.error('Location error:', locationError);
        
        // Show location permission error
        setAlertModal({
          isOpen: true,
          title: 'Location Required',
          message: 'Location access is required for dating discovery. Please enable location permissions and try again.',
          confirmButtonClass: 'bg-orange-500 hover:bg-orange-600',
          onConfirm: () => {}
        });
        setLoading(false);
        return;
      }
      
      // Final validation before sending to API
      const ageNum = parseInt(formData.age, 10);
      
      // Validate data types
      if (typeof formData.displayName !== 'string' || !formData.displayName.trim()) {
        throw new Error('Invalid display name format');
      }
      
      if (isNaN(ageNum) || ageNum < 18 || ageNum > 99) {
        throw new Error('Invalid age format');
      }
      
      if (typeof formData.gender !== 'string' || !formData.gender) {
        throw new Error('Invalid gender format');
      }
      
      if (!Array.isArray(formData.photos) || formData.photos.length === 0) {
        throw new Error('At least one photo is required');
      }
      
      if (!Array.isArray(formData.preferences.genderPreference) || formData.preferences.genderPreference.length === 0) {
        throw new Error('Gender preference is required');
      }
      
      if (!Array.isArray(formData.preferences.relationshipGoals) || formData.preferences.relationshipGoals.length === 0) {
        throw new Error('Relationship goals are required');
      }
      
      // Prepare data for API
      const profileData = {
        displayName: formData.displayName.trim(),
        age: ageNum,
        gender: formData.gender,
        bio: formData.bio.trim(),
        photos: formData.photos,
        interests: Array.isArray(formData.interests) ? formData.interests : [],
        activities: Array.isArray(formData.activities) ? formData.activities : [],
        location: locationData, // Include location data
        preferences: {
          ageRange: {
            min: parseInt(formData.preferences.ageRange.min, 10) || 18,
            max: parseInt(formData.preferences.ageRange.max, 10) || 99
          },
          genderPreference: formData.preferences.genderPreference,
          searchRadius: parseInt(formData.preferences.searchRadius, 10) || 10,
          relationshipGoals: formData.preferences.relationshipGoals
        }
      };
      
      // Only include profession if it's not empty
      if (formData.profession && formData.profession.trim()) {
        profileData.profession = formData.profession.trim();
      }

      const response = await api.post('/dating/profile/create', profileData);
      
      if (response.success) {
        // Emit event to notify other components
        window.dispatchEvent(new CustomEvent('dating:profile_created', { detail: response.data }));
        
        setAlertModal({
          isOpen: true,
          title: 'Success!',
          message: 'Your dating profile has been created successfully. Start discovering matches now!',
          confirmText: 'Start Discovering',
          confirmButtonClass: 'bg-green-500 hover:bg-green-600',
          onConfirm: () => navigate('/dating/discover')
        });
      }
    } catch (error) {
      console.error('Failed to create dating profile:', error);
      
      let errorMessage = 'Failed to create profile. Please try again.';
      let errorTitle = 'Profile Creation Failed';
      let redirectToDiscover = false;
      
      // Handle duplicate profile error (409)
      if (error.response?.status === 409) {
        errorTitle = 'Profile Already Exists';
        errorMessage = 'You already have a dating profile. Redirecting to discovery...';
        redirectToDiscover = true;
      } else if (error.message) {
        errorMessage = error.message;
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }
      
      setAlertModal({
        isOpen: true,
        title: errorTitle,
        message: errorMessage,
        confirmText: redirectToDiscover ? 'Go to Discovery' : 'OK',
        confirmButtonClass: redirectToDiscover ? 'bg-blue-500 hover:bg-blue-600' : 'bg-red-500 hover:bg-red-600',
        onConfirm: () => {
          if (redirectToDiscover) {
            navigate('/dating/discover');
          }
        }
      });
    } finally {
      setLoading(false);
    }
  };

  const renderStepIndicator = () => (
    <div className="flex items-center justify-center gap-2 mb-8">
      {[1, 2, 3, 4].map((step) => (
        <div key={step} className="flex items-center">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all ${
              step === currentStep
                ? 'bg-gradient-to-r from-pink-500 to-purple-500 text-white scale-110'
                : step < currentStep
                ? 'bg-green-500 text-white'
                : 'bg-white/10 text-slate-400'
            }`}
          >
            {step < currentStep ? (
              <span className="material-symbols-outlined text-lg">check</span>
            ) : (
              step
            )}
          </div>
          {step < 4 && (
            <div
              className={`w-12 h-1 mx-2 rounded-full transition-all ${
                step < currentStep ? 'bg-green-500' : 'bg-white/10'
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );

  const renderStep1 = () => (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
          Basic Information
        </h2>
        <p className="text-slate-600 dark:text-slate-400">
          Tell us about yourself
        </p>
      </div>

      {mainProfile && (
        <button
          onClick={handleImportFromMain}
          className="w-full px-4 py-3 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-600 dark:text-blue-400 rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
        >
          <span className="material-symbols-outlined">download</span>
          Import from Main Profile
        </button>
      )}

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          Display Name *
        </label>
        <input
          type="text"
          value={formData.displayName}
          onChange={(e) => handleInputChange('displayName', e.target.value)}
          placeholder="How should others see you?"
          maxLength={50}
          className="w-full px-4 py-3 bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-pink-500"
        />
        <p className="text-xs text-slate-500 mt-1">{formData.displayName.length}/50</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Age *
          </label>
          <input
            type="number"
            value={formData.age}
            onChange={(e) => handleInputChange('age', e.target.value)}
            placeholder="18"
            min="18"
            max="99"
            className="w-full px-4 py-3 bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-pink-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Gender *
          </label>
          <select
            value={formData.gender}
            onChange={(e) => handleInputChange('gender', e.target.value)}
            className="w-full px-4 py-3 bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-pink-500"
          >
            <option value="">Select...</option>
            {genderOptions.map((option) => (
              <option key={option} value={option}>
                {option.charAt(0).toUpperCase() + option.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          Bio
        </label>
        <textarea
          value={formData.bio}
          onChange={(e) => handleInputChange('bio', e.target.value)}
          placeholder="Tell others about yourself..."
          maxLength={500}
          rows={4}
          className="w-full px-4 py-3 bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-pink-500 resize-none"
        />
        <p className="text-xs text-slate-500 mt-1">{formData.bio.length}/500</p>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
          Add Photos
        </h2>
        <p className="text-slate-600 dark:text-slate-400">
          Upload up to 6 photos (at least 1 required)
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {formData.photos.map((photo, index) => (
          <div key={index} className="relative aspect-square">
            <img
              src={photo.url}
              alt={`Photo ${index + 1}`}
              className="w-full h-full object-cover rounded-xl"
            />
            {photo.isPrimary && (
              <div className="absolute top-2 left-2 px-2 py-1 bg-pink-500 text-white text-xs font-semibold rounded-lg">
                Primary
              </div>
            )}
            <div className="absolute top-2 right-2 flex gap-1">
              {!photo.isPrimary && (
                <button
                  onClick={() => handleSetPrimaryPhoto(index)}
                  className="p-1.5 bg-white/90 hover:bg-white rounded-lg transition-colors"
                  title="Set as primary"
                >
                  <span className="material-symbols-outlined text-sm text-slate-700">star</span>
                </button>
              )}
              <button
                onClick={() => handleRemovePhoto(index)}
                className="p-1.5 bg-red-500/90 hover:bg-red-500 rounded-lg transition-colors"
                title="Remove photo"
              >
                <span className="material-symbols-outlined text-sm text-white">close</span>
              </button>
            </div>
          </div>
        ))}

        {formData.photos.length < 6 && (
          <label className="aspect-square border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-pink-500 hover:bg-pink-500/5 transition-colors">
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotoUpload}
              className="hidden"
              disabled={loading}
            />
            <span className="material-symbols-outlined text-4xl text-slate-400 mb-2">
              add_photo_alternate
            </span>
            <span className="text-sm text-slate-600 dark:text-slate-400">Add Photo</span>
          </label>
        )}
      </div>

      {loading && (
        <div className="text-center py-4">
          <div className="inline-flex items-center gap-2 text-pink-500">
            <span className="material-symbols-outlined animate-spin">refresh</span>
            <span>Uploading photos...</span>
          </div>
        </div>
      )}
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
          Interests & Activities
        </h2>
        <p className="text-slate-600 dark:text-slate-400">
          Help others know what you enjoy
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
          Interests
        </label>
        <div className="flex flex-wrap gap-2">
          {interestOptions.map((interest) => (
            <button
              key={interest}
              onClick={() =>
                handleInputChange('interests', toggleArrayItem(formData.interests, interest))
              }
              className={`px-4 py-2 rounded-xl font-medium transition-all ${
                formData.interests.includes(interest)
                  ? 'bg-pink-500 text-white'
                  : 'bg-white/70 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-pink-500/20'
              }`}
            >
              {interest.charAt(0).toUpperCase() + interest.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
          Activities
        </label>
        <div className="flex flex-wrap gap-2">
          {activityOptions.map((activity) => (
            <button
              key={activity}
              onClick={() =>
                handleInputChange('activities', toggleArrayItem(formData.activities, activity))
              }
              className={`px-4 py-2 rounded-xl font-medium transition-all ${
                formData.activities.includes(activity)
                  ? 'bg-purple-500 text-white'
                  : 'bg-white/70 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-purple-500/20'
              }`}
            >
              {activity.charAt(0).toUpperCase() + activity.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          Profession
        </label>
        <select
          value={formData.profession}
          onChange={(e) => handleInputChange('profession', e.target.value)}
          className="w-full px-4 py-3 bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
        >
          <option value="">Select profession...</option>
          {professionOptions.map((option) => (
            <option key={option} value={option}>
              {option.charAt(0).toUpperCase() + option.slice(1)}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  const renderStep4 = () => (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
          Match Preferences
        </h2>
        <p className="text-slate-600 dark:text-slate-400">
          Set your preferences for potential matches
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
          Age Range
        </label>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Min Age</label>
            <input
              type="number"
              value={formData.preferences.ageRange.min}
              onChange={(e) =>
                handlePreferenceChange('ageRange', {
                  ...formData.preferences.ageRange,
                  min: parseInt(e.target.value) || 18
                })
              }
              min="18"
              max="99"
              className="w-full px-4 py-2 bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-pink-500"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Max Age</label>
            <input
              type="number"
              value={formData.preferences.ageRange.max}
              onChange={(e) =>
                handlePreferenceChange('ageRange', {
                  ...formData.preferences.ageRange,
                  max: parseInt(e.target.value) || 99
                })
              }
              min="18"
              max="99"
              className="w-full px-4 py-2 bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-pink-500"
            />
          </div>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
          Gender Preference *
        </label>
        <div className="flex flex-wrap gap-2">
          {[...genderOptions, 'any'].map((gender) => (
            <button
              key={gender}
              onClick={() =>
                handlePreferenceChange(
                  'genderPreference',
                  toggleArrayItem(formData.preferences.genderPreference, gender)
                )
              }
              className={`px-4 py-2 rounded-xl font-medium transition-all ${
                formData.preferences.genderPreference.includes(gender)
                  ? 'bg-pink-500 text-white'
                  : 'bg-white/70 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-pink-500/20'
              }`}
            >
              {gender.charAt(0).toUpperCase() + gender.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          Search Radius: {formData.preferences.searchRadius} km
        </label>
        <input
          type="range"
          value={formData.preferences.searchRadius}
          onChange={(e) => handlePreferenceChange('searchRadius', parseInt(e.target.value))}
          min="1"
          max="100"
          className="w-full"
        />
        <div className="flex justify-between text-xs text-slate-500 mt-1">
          <span>1 km</span>
          <span>100 km</span>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
          Relationship Goals *
        </label>
        <div className="flex flex-wrap gap-2">
          {relationshipGoalOptions.map((goal) => (
            <button
              key={goal}
              onClick={() =>
                handlePreferenceChange(
                  'relationshipGoals',
                  toggleArrayItem(formData.preferences.relationshipGoals, goal)
                )
              }
              className={`px-4 py-2 rounded-xl font-medium transition-all ${
                formData.preferences.relationshipGoals.includes(goal)
                  ? 'bg-purple-500 text-white'
                  : 'bg-white/70 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-purple-500/20'
              }`}
            >
              {goal.charAt(0).toUpperCase() + goal.slice(1)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark py-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-pink-500 to-purple-500 mb-4">
            <span className="material-symbols-outlined text-white text-5xl">favorite</span>
          </div>
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">
            Create Dating Profile
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            Set up your dating profile to start discovering matches
          </p>
        </div>

        {/* Step Indicator */}
        {renderStepIndicator()}

        {/* Form Card */}
        <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 p-8 shadow-xl">
          {currentStep === 1 && renderStep1()}
          {currentStep === 2 && renderStep2()}
          {currentStep === 3 && renderStep3()}
          {currentStep === 4 && renderStep4()}

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between mt-8 pt-6 border-t border-slate-200/50 dark:border-white/10">
            <button
              onClick={handleBack}
              disabled={currentStep === 1}
              className="px-6 py-3 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-semibold hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <span className="material-symbols-outlined">arrow_back</span>
              Back
            </button>

            {currentStep < 4 ? (
              <button
                onClick={handleNext}
                className="px-6 py-3 bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white rounded-xl font-semibold transition-colors flex items-center gap-2"
              >
                Next
                <span className="material-symbols-outlined">arrow_forward</span>
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="px-6 py-3 bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white rounded-xl font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <span className="material-symbols-outlined animate-spin">refresh</span>
                    Creating...
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined">check_circle</span>
                    Create Profile
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
      
      {/* Alert Modal */}
      <ConfirmModal
        isOpen={alertModal.isOpen}
        onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
        onConfirm={alertModal.onConfirm}
        title={alertModal.title}
        message={alertModal.message}
        confirmText={alertModal.confirmText || 'OK'}
        cancelText={alertModal.cancelText}
        confirmButtonClass={alertModal.confirmButtonClass}
      />
    </div>
  );
}
