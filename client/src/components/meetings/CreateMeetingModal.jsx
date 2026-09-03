/**
 * CreateMeetingModal Component
 * 
 * Modal for creating/scheduling meetings, webinars, classes, and events
 * Redesigned to match Google Stitch Meetings design specifications
 * Uses existing GlassModal component for consistency
 * 
 * Design: screens/meetings/create_meeting_modal/code.html
 */

import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import toast from 'react-hot-toast';
import GlassModal from '../ui/GlassModal';

const CATEGORIES = [
  { id: 'gaming', icon: 'sports_esports', label: 'Gaming' },
  { id: 'study', icon: 'menu_book', label: 'Study' },
  { id: 'music', icon: 'music_note', label: 'Music' },
  { id: 'social', icon: 'groups', label: 'Social' },
  { id: 'work', icon: 'work', label: 'Work' },
  { id: 'other', icon: 'more_horiz', label: 'Other' }
];

const MEETING_TYPES = [
  { id: 'meeting', label: 'Meeting', icon: 'videocam', description: 'Standard video meeting' },
  { id: 'webinar', label: 'Webinar', icon: 'cast', description: 'One-to-many presentation' },
  { id: 'class', label: 'Class', icon: 'school', description: 'Educational session' },
  { id: 'workshop', label: 'Workshop', icon: 'construction', description: 'Interactive workshop' },
  { id: 'interview', label: 'Interview', icon: 'work', description: 'Job interview' },
  { id: 'social', label: 'Social', icon: 'celebration', description: 'Casual hangout' }
];

const CreateMeetingModal = ({ isOpen, onClose, onCreate }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    type: 'meeting',
    category: 'Study',
    maxParticipants: 25,
    isPublic: false,
    tags: [],
    customCode: '',
    showOnMap: false,
    mapVisibility: 'public',
    latitude: '',
    longitude: '',
    address: ''
  });
  const [tagInput, setTagInput] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [generatedCode, setGeneratedCode] = useState('');

  // Generate random 8-character code
  const generateCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setGeneratedCode(code);
    setFormData({ ...formData, customCode: code });
  };

  // Generate code when private meeting is toggled
  useEffect(() => {
    if (!formData.isPublic && !generatedCode) {
      generateCode();
    }
  }, [formData.isPublic]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      toast.error('Meeting name is required');
      return;
    }

    // Validate location if showing on map
    if (formData.showOnMap && (!formData.latitude || !formData.longitude)) {
      toast.error('Please set location coordinates to show on map');
      return;
    }

    setIsCreating(true);
    try {
      const meetingData = {
        ...formData,
        uniqueCode: formData.customCode || generatedCode
      };

      // Add location data if showing on map
      if (formData.showOnMap && formData.latitude && formData.longitude) {
        meetingData.location = {
          type: 'Point',
          coordinates: [parseFloat(formData.longitude), parseFloat(formData.latitude)]
        };
      }

      await onCreate(meetingData);
      
      // Reset form
      setFormData({
        name: '',
        description: '',
        type: 'meeting',
        category: 'Study',
        maxParticipants: 25,
        isPublic: false,
        tags: [],
        customCode: '',
        showOnMap: false,
        mapVisibility: 'public',
        latitude: '',
        longitude: '',
        address: ''
      });
      setTagInput('');
      setGeneratedCode('');
    } catch (error) {
      console.error('Create meeting error:', error);
    } finally {
      setIsCreating(false);
    }
  };

  const handleAddTag = (e) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      if (!formData.tags.includes(tagInput.trim())) {
        setFormData({ ...formData, tags: [...formData.tags, tagInput.trim()] });
      }
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setFormData({
      ...formData,
      tags: formData.tags.filter(tag => tag !== tagToRemove)
    });
  };

  if (!isOpen) return null;

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={onClose}
      title="Create New Meeting"
      size="2xl"
      showCloseButton={true}
      closeOnBackdropClick={true}
      closeOnEsc={true}
    >
      {/* Form Body */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info Section */}
        <section className="space-y-4">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-slate-300 dark:text-slate-300 uppercase tracking-wider">
              Meeting Name <span className="text-red-400">*</span>
            </label>
            <input
              required
              className="backdrop-blur-md bg-white/5 border border-white/10 w-full px-4 py-3 rounded-lg text-gray-900 dark:text-white placeholder:text-slate-500 focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
              placeholder="e.g., Q4 Strategy Sync"
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              maxLength={100}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-slate-300 dark:text-slate-300 uppercase tracking-wider">Description</label>
            <textarea
              className="backdrop-blur-md bg-white/5 border border-white/10 w-full px-4 py-3 rounded-lg text-gray-900 dark:text-white placeholder:text-slate-500 focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all resize-none"
              placeholder="Briefly describe the objective of this meeting..."
              rows="3"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              maxLength={500}
            ></textarea>
          </div>
        </section>

        {/* Category Picker */}
        <section className="space-y-3">
          <label className="text-sm font-semibold text-slate-300 dark:text-slate-300 uppercase tracking-wider">Choose Category</label>
          <div className="grid grid-cols-3 gap-3">
            {CATEGORIES.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => setFormData({ ...formData, category: category.label })}
                className={`backdrop-blur-md bg-white/10 hover:bg-white/15 border flex flex-col items-center justify-center gap-2 p-4 rounded-lg group transition-all ${
                  formData.category === category.label
                    ? 'border-primary/50 bg-primary/10'
                    : 'border-white/10 hover:border-primary/50'
                }`}
              >
                <span className="material-symbols-outlined text-primary group-hover:scale-110 transition-transform">
                  {category.icon}
                </span>
                <span className="text-xs font-medium text-gray-900 dark:text-white">{category.label}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Configuration */}
        <section className="space-y-6">
          {/* Meeting Type Selection */}
          <div className="space-y-3">
            <label className="text-sm font-semibold text-slate-300 dark:text-slate-300 uppercase tracking-wider">Meeting Type</label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {MEETING_TYPES.map((meetingType) => (
                <button
                  key={meetingType.id}
                  type="button"
                  onClick={() => setFormData({ ...formData, type: meetingType.id })}
                  className={`backdrop-blur-md bg-white/10 hover:bg-white/15 border flex flex-col items-center justify-center gap-2 p-4 rounded-lg transition-all ${
                    formData.type === meetingType.id
                      ? 'border-primary/50 bg-primary/10'
                      : 'border-white/10 hover:border-primary/50'
                  }`}
                >
                  <span className="material-symbols-outlined text-primary text-2xl">
                    {meetingType.icon}
                  </span>
                  <span className="text-xs font-medium text-gray-900 dark:text-white">{meetingType.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6">
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <label className="text-sm font-semibold text-slate-300 dark:text-slate-300 uppercase tracking-wider">Max Participants</label>
                <span className="text-primary text-sm font-bold">{formData.maxParticipants}</span>
              </div>
              <input
                className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
                max="100"
                min="2"
                type="range"
                value={formData.maxParticipants}
                onChange={(e) => setFormData({ ...formData, maxParticipants: parseInt(e.target.value) })}
              />
            </div>
          </div>

          {/* Privacy & Access Control */}
          <div className="space-y-4">
            <label className="text-sm font-semibold text-slate-300 dark:text-slate-300 uppercase tracking-wider">Access Control</label>
            
            {/* Public/Private Toggle */}
            <div className="flex items-center justify-between p-4 backdrop-blur-md bg-white/5 border border-white/10 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <span className="material-symbols-outlined text-primary">
                    {formData.isPublic ? 'public' : 'lock'}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                    {formData.isPublic ? 'Public Meeting' : 'Private Meeting'}
                  </p>
                  <p className="text-xs text-slate-400">
                    {formData.isPublic ? 'Anyone can discover and join' : 'Only people with the code can join'}
                  </p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  className="sr-only peer"
                  type="checkbox"
                  checked={!formData.isPublic}
                  onChange={(e) => {
                    const isPrivate = e.target.checked;
                    setFormData({ ...formData, isPublic: !isPrivate });
                    if (isPrivate && !generatedCode) {
                      generateCode();
                    }
                  }}
                />
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>

            {/* Meeting Code (shown when private) */}
            {!formData.isPublic && (
              <div className="p-4 backdrop-blur-md bg-white/5 border border-white/10 rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-slate-300">Meeting Code</label>
                  <button
                    type="button"
                    onClick={generateCode}
                    className="text-xs text-primary hover:text-primary/80 font-semibold flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-sm">refresh</span>
                    Generate New
                  </button>
                </div>
                <input
                  type="text"
                  value={formData.customCode || generatedCode}
                  onChange={(e) => setFormData({ ...formData, customCode: e.target.value.toUpperCase() })}
                  placeholder="Enter custom code or use generated"
                  maxLength={8}
                  className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-lg text-gray-900 dark:text-white placeholder:text-slate-500 focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all font-mono text-lg tracking-wider text-center"
                />
                <p className="text-xs text-slate-400 text-center">
                  Share this code with participants to join the meeting
                </p>
              </div>
            )}
          </div>

          {/* Map Settings */}
          <div className="space-y-4">
            <label className="text-sm font-semibold text-slate-300 dark:text-slate-300 uppercase tracking-wider flex items-center gap-2">
              <span className="material-symbols-outlined">map</span>
              Map Settings
            </label>

            {/* Show on Map Toggle */}
            <div className="flex items-center justify-between p-4 backdrop-blur-md bg-white/5 border border-white/10 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <span className="material-symbols-outlined text-primary">location_on</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">Show on Map</p>
                  <p className="text-xs text-slate-400">Display this meeting on the interactive map</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  className="sr-only peer"
                  type="checkbox"
                  checked={formData.showOnMap}
                  onChange={(e) => setFormData({ ...formData, showOnMap: e.target.checked })}
                />
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>

            {/* Location Fields (shown when showOnMap is true) */}
            {formData.showOnMap && (
              <div className="space-y-4 pl-4 border-l-4 border-primary">
                {/* Map Visibility */}
                <div>
                  <label className="block text-sm font-semibold text-slate-300 mb-2">Map Visibility</label>
                  <select
                    value={formData.mapVisibility}
                    onChange={(e) => setFormData({ ...formData, mapVisibility: e.target.value })}
                    className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                  >
                    <option value="public">Public - Everyone can see on map</option>
                    <option value="private">Private - Only participants can see</option>
                  </select>
                </div>

                {/* Address */}
                <div>
                  <label className="block text-sm font-semibold text-slate-300 mb-2">Address (optional)</label>
                  <input
                    type="text"
                    placeholder="e.g., 123 Main St, New York, NY"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-lg text-gray-900 dark:text-white placeholder:text-slate-500 focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                  />
                </div>

                {/* Coordinates */}
                <div>
                  <label className="block text-sm font-semibold text-slate-300 mb-2">Location Coordinates *</label>
                  <div className="grid grid-cols-2 gap-4 mb-3">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Latitude</label>
                      <input
                        type="number"
                        value={formData.latitude}
                        onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                        placeholder="e.g., 40.7128"
                        step="any"
                        className="w-full px-4 py-2 bg-white/10 border border-white/10 rounded-lg text-gray-900 dark:text-white placeholder:text-slate-500 focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Longitude</label>
                      <input
                        type="number"
                        value={formData.longitude}
                        onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                        placeholder="e.g., -74.0060"
                        step="any"
                        className="w-full px-4 py-2 bg-white/10 border border-white/10 rounded-lg text-gray-900 dark:text-white placeholder:text-slate-500 focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (navigator.geolocation) {
                        navigator.geolocation.getCurrentPosition(
                          (position) => {
                            setFormData({
                              ...formData,
                              latitude: position.coords.latitude.toFixed(6),
                              longitude: position.coords.longitude.toFixed(6)
                            });
                            toast.success('Location set to your current position');
                          },
                          (error) => {
                            console.error('Geolocation error:', error);
                            toast.error('Failed to get your location');
                          }
                        );
                      } else {
                        toast.error('Geolocation is not supported by your browser');
                      }
                    }}
                    className="w-full px-4 py-2 bg-primary/10 hover:bg-primary/20 text-primary rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
                  >
                    <span className="material-symbols-outlined">my_location</span>
                    Use My Current Location
                  </button>
                  <p className="text-xs text-slate-400 mt-2">
                    Click the button above to use your current location, or enter coordinates manually.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Tag Input */}
        <section className="space-y-3">
          <label className="text-sm font-semibold text-slate-300 dark:text-slate-300 uppercase tracking-wider">Tags</label>
          <div className="backdrop-blur-md bg-white/5 border border-white/10 p-2 rounded-lg flex flex-wrap gap-2 min-h-[48px]">
            {formData.tags.map((tag, index) => (
              <span
                key={index}
                className="flex items-center gap-1.5 bg-primary/20 text-primary text-xs font-medium px-2.5 py-1 rounded-md border border-primary/30"
              >
                {tag}
                <span
                  className="material-symbols-outlined text-[14px] cursor-pointer"
                  onClick={() => handleRemoveTag(tag)}
                >
                  close
                </span>
              </span>
            ))}
            <input
              className="bg-transparent border-none focus:ring-0 text-sm text-gray-900 dark:text-white flex-1 min-w-[80px] outline-none"
              placeholder="Add tag..."
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleAddTag}
            />
          </div>
        </section>

        {/* Footer Buttons */}
        <div className="flex gap-4 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="backdrop-blur-md bg-white/10 hover:bg-white/15 border border-white/10 flex-1 py-3.5 rounded-lg font-semibold text-slate-300 hover:text-white transition-all"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isCreating || !formData.name.trim()}
            className="flex-1 py-3.5 rounded-lg font-bold text-white bg-gradient-to-r from-primary to-[#5a92ff] hover:opacity-90 shadow-lg shadow-primary/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-[20px]">add_circle</span>
            {isCreating ? 'Creating...' : 'Create Meeting'}
          </button>
        </div>
      </form>
    </GlassModal>
  );
};

CreateMeetingModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onCreate: PropTypes.func.isRequired,
};

export default CreateMeetingModal;
