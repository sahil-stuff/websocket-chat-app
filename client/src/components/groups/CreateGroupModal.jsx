import { useState } from 'react'
import GlassModal from '../ui/GlassModal'
import Input from '../ui/Input'
import Button from '../ui/Button'
import toast from 'react-hot-toast'

/**
 * CreateGroupModal Component
 * Modal for creating a new group with enterprise features
 */
export default function CreateGroupModal({ isOpen, onClose, onSubmit, isLoading = false }) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    type: 'private',
    maxMembers: 500,
    isDiscoverable: false,
    joinMethod: 'approval',
    category: 'general',
    tags: []
  })

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    // Validation
    if (!formData.name.trim()) {
      toast.error('Group name is required')
      return
    }

    if (formData.name.length < 3) {
      toast.error('Group name must be at least 3 characters')
      return
    }

    if (formData.name.length > 100) {
      toast.error('Group name must be less than 100 characters')
      return
    }

    try {
      await onSubmit(formData)
      // Reset form
      setFormData({
        name: '',
        description: '',
        type: 'private',
        maxMembers: 500,
        isDiscoverable: false,
        joinMethod: 'approval',
        category: 'general',
        tags: []
      })
    } catch (error) {
      // Error handled by parent
    }
  }

  const handleClose = () => {
    if (!isLoading) {
      setFormData({
        name: '',
        description: '',
        type: 'private',
        maxMembers: 500,
        isDiscoverable: false,
        joinMethod: 'approval',
        category: 'general',
        tags: []
      })
      onClose()
    }
  }

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={handleClose}
      title="Create New Group"
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Group Name */}
        <Input
          label="Group Name"
          type="text"
          name="name"
          placeholder="Enter group name"
          value={formData.name}
          onChange={handleChange}
          required
          disabled={isLoading}
          maxLength={100}
          prefixIcon={() => <span className="material-symbols-outlined text-xl">group</span>}
        />

        {/* Description */}
        <Input
          label="Description (Optional)"
          type="textarea"
          name="description"
          placeholder="What's this group about?"
          value={formData.description}
          onChange={handleChange}
          rows={3}
          disabled={isLoading}
          maxLength={500}
        />

        {/* Group Type */}
        <div>
          <label className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300 block">
            Group Type
          </label>
          <div className="grid grid-cols-2 gap-3">
            {/* Private */}
            <button
              type="button"
              onClick={() => setFormData(prev => ({ ...prev, type: 'private' }))}
              disabled={isLoading}
              className={`p-4 rounded-lg border-2 transition-all ${
                formData.type === 'private'
                  ? 'border-primary bg-primary/10'
                  : 'border-white/20 hover:border-white/40'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-2xl">lock</span>
                <div className="text-left">
                  <div className="font-medium text-white">Private</div>
                  <div className="text-xs text-slate-400">Invite only</div>
                </div>
              </div>
            </button>

            {/* Public */}
            <button
              type="button"
              onClick={() => setFormData(prev => ({ ...prev, type: 'public' }))}
              disabled={isLoading}
              className={`p-4 rounded-lg border-2 transition-all ${
                formData.type === 'public'
                  ? 'border-primary bg-primary/10'
                  : 'border-white/20 hover:border-white/40'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-2xl">public</span>
                <div className="text-left">
                  <div className="font-medium text-white">Public</div>
                  <div className="text-xs text-slate-400">Anyone can join</div>
                </div>
              </div>
            </button>

            {/* Announcement */}
            <button
              type="button"
              onClick={() => setFormData(prev => ({ ...prev, type: 'announcement' }))}
              disabled={isLoading}
              className={`p-4 rounded-lg border-2 transition-all ${
                formData.type === 'announcement'
                  ? 'border-primary bg-primary/10'
                  : 'border-white/20 hover:border-white/40'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-2xl">campaign</span>
                <div className="text-left">
                  <div className="font-medium text-white">Announcement</div>
                  <div className="text-xs text-slate-400">Admins only post</div>
                </div>
              </div>
            </button>

            {/* Community */}
            <button
              type="button"
              onClick={() => setFormData(prev => ({ ...prev, type: 'community' }))}
              disabled={isLoading}
              className={`p-4 rounded-lg border-2 transition-all ${
                formData.type === 'community'
                  ? 'border-primary bg-primary/10'
                  : 'border-white/20 hover:border-white/40'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-2xl">groups</span>
                <div className="text-left">
                  <div className="font-medium text-white">Community</div>
                  <div className="text-xs text-slate-400">Large scale</div>
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Max Members */}
        <Input
          label="Maximum Members"
          type="number"
          name="maxMembers"
          placeholder="500"
          value={formData.maxMembers}
          onChange={handleChange}
          min={2}
          max={10000}
          disabled={isLoading}
          prefixIcon={() => <span className="material-symbols-outlined text-xl">people</span>}
        />

        {/* Public Group Settings */}
        {formData.type === 'public' && (
          <div className="space-y-4 p-4 bg-white/5 rounded-lg border border-white/10">
            <h3 className="text-sm font-semibold text-white">Public Group Settings</h3>
            
            {/* Show in Discover */}
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isDiscoverable}
                onChange={(e) => setFormData(prev => ({ ...prev, isDiscoverable: e.target.checked }))}
                disabled={isLoading}
                className="w-5 h-5 rounded border-white/20 bg-white/10 text-primary focus:ring-primary"
              />
              <div>
                <div className="text-sm font-medium text-white">Show in Discover</div>
                <div className="text-xs text-slate-400">Allow users to find this group in the Discover section</div>
              </div>
            </label>

            {/* Join Method */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Join Method</label>
              <div className="space-y-2">
                <label className="flex items-start gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all hover:bg-white/5"
                  style={{ borderColor: formData.joinMethod === 'direct' ? '#0d59f2' : 'rgba(255,255,255,0.1)' }}>
                  <input
                    type="radio"
                    name="joinMethod"
                    value="direct"
                    checked={formData.joinMethod === 'direct'}
                    onChange={(e) => setFormData(prev => ({ ...prev, joinMethod: e.target.value }))}
                    disabled={isLoading}
                    className="mt-0.5"
                  />
                  <div>
                    <div className="text-sm font-medium text-white">Direct Join</div>
                    <div className="text-xs text-slate-400">Anyone can join immediately without approval</div>
                  </div>
                </label>
                
                <label className="flex items-start gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all hover:bg-white/5"
                  style={{ borderColor: formData.joinMethod === 'approval' ? '#0d59f2' : 'rgba(255,255,255,0.1)' }}>
                  <input
                    type="radio"
                    name="joinMethod"
                    value="approval"
                    checked={formData.joinMethod === 'approval'}
                    onChange={(e) => setFormData(prev => ({ ...prev, joinMethod: e.target.value }))}
                    disabled={isLoading}
                    className="mt-0.5"
                  />
                  <div>
                    <div className="text-sm font-medium text-white">Request to Join</div>
                    <div className="text-xs text-slate-400">Requires admin approval before joining</div>
                  </div>
                </label>
              </div>
            </div>

            {/* Category */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                disabled={isLoading}
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="general">General</option>
                <option value="work">Work</option>
                <option value="education">Education</option>
                <option value="hobbies">Hobbies</option>
                <option value="gaming">Gaming</option>
                <option value="technology">Technology</option>
                <option value="health">Health</option>
                <option value="entertainment">Entertainment</option>
                <option value="other">Other</option>
              </select>
            </div>

            {/* Tags */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Tags</label>
              <input
                type="text"
                placeholder="Add tags separated by commas (e.g., gaming, study, work)"
                value={formData.tags.join(', ')}
                onChange={(e) => {
                  const tags = e.target.value.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
                  setFormData(prev => ({ ...prev, tags }));
                }}
                disabled={isLoading}
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <div className="text-xs text-slate-400 mt-1">
                {formData.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {formData.tags.map((tag, index) => (
                      <span key={index} className="px-2 py-1 bg-primary/20 text-primary text-xs rounded-full">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Submit Buttons */}
        <div className="flex gap-3 pt-4">
          <Button
            type="button"
            variant="secondary"
            fullWidth
            onClick={handleClose}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            fullWidth
            loading={isLoading}
            leftIcon={() => <span className="material-symbols-outlined">add</span>}
          >
            {isLoading ? 'Creating...' : 'Create Group'}
          </Button>
        </div>
      </form>
    </GlassModal>
  )
}
