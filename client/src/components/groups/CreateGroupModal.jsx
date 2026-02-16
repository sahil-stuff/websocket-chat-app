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
