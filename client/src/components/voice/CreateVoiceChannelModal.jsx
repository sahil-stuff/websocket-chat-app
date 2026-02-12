import { useState } from 'react'
import { useSelector } from 'react-redux'
import toast from 'react-hot-toast'
import GlassModal from '../ui/GlassModal'

export default function CreateVoiceChannelModal({ isOpen, onClose, onCreate }) {
  const { user } = useSelector((state) => state.auth)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    maxParticipants: 10,
    isPublic: true,
    category: 'Other',
    tags: ''
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const categories = ['Gaming', 'Study', 'Music', 'Social', 'Work', 'Other']

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!formData.name.trim()) {
      toast.error('Please enter a channel name')
      return
    }

    if (!user || !user._id) {
      toast.error('You must be logged in to create a voice channel')
      return
    }

    setIsSubmitting(true)
    try {
      // Parse tags from comma-separated string
      const tagsArray = formData.tags
        .split(',')
        .map(tag => tag.trim())
        .filter(tag => tag.length > 0)

      await onCreate({
        name: formData.name,
        description: formData.description,
        maxParticipants: formData.maxParticipants,
        isPublic: formData.isPublic,
        category: formData.category,
        tags: tagsArray,
        creator: user._id
      })
      
      // Reset form
      setFormData({
        name: '',
        description: '',
        maxParticipants: 10,
        isPublic: true,
        category: 'Other',
        tags: ''
      })
      
      onClose()
    } catch (error) {
      console.error('Failed to create voice channel:', error)
      toast.error('Failed to create voice channel. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Voice Channel"
      size="md"
    >
      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
            {/* Channel Name */}
            <div>
              <label htmlFor="channel-name" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Channel Name *
              </label>
              <input
                id="channel-name"
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Study Group, Gaming Session"
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 text-slate-900 dark:text-white placeholder-slate-400"
                maxLength={50}
                required
              />
            </div>

            {/* Description */}
            <div>
              <label htmlFor="channel-description" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Description (Optional)
              </label>
              <textarea
                id="channel-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="What's this channel about?"
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 text-slate-900 dark:text-white placeholder-slate-400 resize-none"
                rows="3"
                maxLength={200}
              />
            </div>

            {/* Category */}
            <div>
              <label htmlFor="channel-category" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Category
              </label>
              <select
                id="channel-category"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 text-slate-900 dark:text-white"
              >
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {/* Tags */}
            <div>
              <label htmlFor="channel-tags" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Tags (Optional)
              </label>
              <input
                id="channel-tags"
                type="text"
                value={formData.tags}
                onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                placeholder="e.g., casual, competitive, study-group (comma-separated)"
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 text-slate-900 dark:text-white placeholder-slate-400"
              />
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Separate tags with commas
              </p>
            </div>

            {/* Max Participants */}
            <div>
              <label htmlFor="channel-max-participants" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Max Participants
              </label>
              <select
                id="channel-max-participants"
                value={formData.maxParticipants}
                onChange={(e) => setFormData({ ...formData, maxParticipants: parseInt(e.target.value) })}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 text-slate-900 dark:text-white"
              >
                <option value={5}>5 people</option>
                <option value={10}>10 people</option>
                <option value={20}>20 people</option>
                <option value={50}>50 people</option>
              </select>
            </div>

            {/* Privacy */}
            <div>
              <label htmlFor="channel-privacy" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Privacy
              </label>
              <div className="space-y-2">
                <label className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-700 rounded-xl cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors">
                  <input
                    type="radio"
                    name="privacy"
                    checked={formData.isPublic}
                    onChange={() => setFormData({ ...formData, isPublic: true })}
                    className="w-4 h-4 text-purple-500 focus:ring-purple-500"
                  />
                  <div className="flex-1">
                    <div className="font-medium text-slate-900 dark:text-white">Public</div>
                    <div className="text-sm text-slate-500 dark:text-slate-400">Anyone can join</div>
                  </div>
                </label>
                <label className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-700 rounded-xl cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors">
                  <input
                    type="radio"
                    name="privacy"
                    checked={!formData.isPublic}
                    onChange={() => setFormData({ ...formData, isPublic: false })}
                    className="w-4 h-4 text-purple-500 focus:ring-purple-500"
                  />
                  <div className="flex-1">
                    <div className="font-medium text-slate-900 dark:text-white">Private</div>
                    <div className="text-sm text-slate-500 dark:text-slate-400">Invite only</div>
                  </div>
                </label>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-3 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-semibold hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !formData.name.trim()}
                className="flex-1 px-4 py-3 bg-purple-500 hover:bg-purple-600 disabled:bg-slate-300 dark:disabled:bg-slate-600 text-white rounded-xl font-semibold transition-colors disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <span className="material-symbols-outlined animate-spin">refresh</span>
                    Creating...
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined">add</span>
                    Create Channel
                  </>
                )}
              </button>
            </div>
          </form>
        </GlassModal>
      )
    }
    