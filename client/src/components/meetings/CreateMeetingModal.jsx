/**
 * CreateMeetingModal Component
 * 
 * Modal for creating/scheduling meetings, webinars, classes, and events
 * Redesigned to match Google Stitch Meetings design specifications
 * Uses existing GlassModal component for consistency
 * 
 * Design: screens/meetings/create_meeting_modal/code.html
 */

import { useState } from 'react';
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

const CreateMeetingModal = ({ isOpen, onClose, onCreate }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    type: 'Meeting',
    category: 'Study',
    maxParticipants: 25,
    isPublic: false,
    tags: []
  });
  const [tagInput, setTagInput] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      toast.error('Meeting name is required');
      return;
    }

    setIsCreating(true);
    try {
      await onCreate(formData);
      
      // Reset form
      setFormData({
        name: '',
        description: '',
        type: 'Meeting',
        category: 'Study',
        maxParticipants: 25,
        isPublic: false,
        tags: []
      });
      setTagInput('');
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
            <label className="text-sm font-semibold text-slate-300 dark:text-slate-300 uppercase tracking-wider">Meeting Name</label>
            <input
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
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-3">
              <label className="text-sm font-semibold text-slate-300 dark:text-slate-300 uppercase tracking-wider">Meeting Type</label>
              <div className="flex p-1 bg-white/5 rounded-lg border border-white/10">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, type: 'Meeting' })}
                  className={`flex-1 py-2 text-xs font-medium rounded-md transition-all ${
                    formData.type === 'Meeting'
                      ? 'bg-primary text-white shadow-lg shadow-primary/20'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Audio
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, type: 'Webinar' })}
                  className={`flex-1 py-2 text-xs font-medium rounded-md transition-all ${
                    formData.type === 'Webinar'
                      ? 'bg-primary text-white shadow-lg shadow-primary/20'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Video
                </button>
              </div>
            </div>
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

          {/* Privacy Toggle */}
          <div className="flex items-center justify-between p-4 backdrop-blur-md bg-white/5 border border-white/10 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <span className="material-symbols-outlined text-primary">lock</span>
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">Private Meeting</p>
                <p className="text-xs text-slate-400">Only people with the link can join</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                className="sr-only peer"
                type="checkbox"
                checked={!formData.isPublic}
                onChange={(e) => setFormData({ ...formData, isPublic: !e.target.checked })}
              />
              <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </label>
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
