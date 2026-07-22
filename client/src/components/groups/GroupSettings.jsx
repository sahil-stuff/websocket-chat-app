import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import groupService from '../../services/groupService'
import Button from '../ui/Button'
import Input from '../ui/Input'
import GlassModal from '../ui/GlassModal'
import toast from 'react-hot-toast'

/**
 * GroupSettings Component
 * Comprehensive group settings with tabbed interface
 */
export default function GroupSettings({ groupId, group, onClose, onUpdate }) {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('general')
  const [loading, setLoading] = useState(false)
  const [settings, setSettings] = useState(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false)

  // Form states
  const [name, setName] = useState(group?.name || '')
  const [description, setDescription] = useState(group?.description || '')
  const [avatar, setAvatar] = useState(group?.avatar || '')

  useEffect(() => {
    if (group) {
      setName(group.name)
      setDescription(group.description || '')
      setAvatar(group.avatar || '')
      setSettings(group.settings || {})
    }
  }, [group])

  const tabs = [
    { id: 'general', label: 'General', icon: 'settings' },
    { id: 'permissions', label: 'Permissions', icon: 'lock' },
    { id: 'media', label: 'Media', icon: 'image' },
    { id: 'security', label: 'Security', icon: 'shield' },
    { id: 'danger', label: 'Danger Zone', icon: 'warning' }
  ]

  const handleUpdateGeneral = async () => {
    if (!name.trim()) {
      toast.error('Group name is required')
      return
    }

    setLoading(true)
    try {
      const response = await groupService.updateGroup(groupId, {
        name: name.trim(),
        description: description.trim(),
        avatar
      })

      // groupService already unwraps axios — response.data contains the API body
      const updatedGroup = response.data?.data?.group || response.data?.data || response.data
      toast.success('Group updated successfully')
      onUpdate && onUpdate(updatedGroup)
    } catch (error) {
      console.error('Error updating group:', error)
      toast.error('Failed to update group')
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateSettings = async (newSettings) => {
    setLoading(true)
    try {
      const response = await groupService.updateGroupSettings(groupId, newSettings)
      const updatedGroup = response.data?.data?.group || response.data?.data || response.data
      toast.success('Settings updated successfully')
      if (updatedGroup?.settings) setSettings(updatedGroup.settings)
      onUpdate && onUpdate(updatedGroup)
    } catch (error) {
      console.error('Error updating settings:', error)
      toast.error('Failed to update settings')
    } finally {
      setLoading(false)
    }
  }

  const handleArchive = async () => {
    setLoading(true)
    try {
      await groupService.archiveGroup(groupId)
      toast.success('Group archived successfully')
      setShowArchiveConfirm(false)
      onClose()
      navigate('/groups')
    } catch (error) {
      console.error('Error archiving group:', error)
      toast.error('Failed to archive group')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    setLoading(true)
    try {
      await groupService.deleteGroup(groupId)
      toast.success('Group deleted successfully')
      setShowDeleteConfirm(false)
      onClose()
      navigate('/groups')
    } catch (error) {
      console.error('Error deleting group:', error)
      toast.error('Failed to delete group')
    } finally {
      setLoading(false)
    }
  }

  const renderGeneralTab = () => (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-white mb-2">
          Group Name
        </label>
        <Input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter group name"
          maxLength={100}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-white mb-2">
          Description
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Enter group description"
          maxLength={500}
          rows={3}
          className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary resize-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-white mb-2">
          Avatar URL
        </label>
        <Input
          type="text"
          value={avatar}
          onChange={(e) => setAvatar(e.target.value)}
          placeholder="https://example.com/avatar.jpg"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-white mb-2">
          Group Type
        </label>
        <div className="px-4 py-2 bg-white/5 border border-white/20 rounded-lg text-slate-400">
          {group?.type || 'private'}
        </div>
        <p className="text-xs text-slate-400 mt-1">
          Group type cannot be changed after creation
        </p>
      </div>

      <Button
        onClick={handleUpdateGeneral}
        loading={loading}
        className="w-full"
      >
        Save Changes
      </Button>
    </div>
  )

  const renderPermissionsTab = () => (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-white mb-2">
          Who can add members
        </label>
        <select
          value={settings?.whoCanAddMembers || 'admins'}
          onChange={(e) => setSettings({ ...settings, whoCanAddMembers: e.target.value })}
          className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="owner">Only Owner</option>
          <option value="admins">Admins</option>
          <option value="all">All Members</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-white mb-2">
          Who can send messages
        </label>
        <select
          value={settings?.whoCanSendMessages || 'all'}
          onChange={(e) => setSettings({ ...settings, whoCanSendMessages: e.target.value })}
          className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="owner">Only Owner</option>
          <option value="admins">Admins</option>
          <option value="all">All Members</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-white mb-2">
          Who can edit group info
        </label>
        <select
          value={settings?.whoCanEditInfo || 'admins'}
          onChange={(e) => setSettings({ ...settings, whoCanEditInfo: e.target.value })}
          className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="owner">Only Owner</option>
          <option value="admins">Admins</option>
        </select>
      </div>

      <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
        <div>
          <div className="text-white font-medium">Require Approval</div>
          <div className="text-sm text-slate-400">New members need approval to join</div>
        </div>
        <button
          onClick={() => setSettings({ ...settings, requireApproval: !settings?.requireApproval })}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
            settings?.requireApproval ? 'bg-primary' : 'bg-slate-600'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
              settings?.requireApproval ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      <Button
        onClick={() => handleUpdateSettings(settings)}
        loading={loading}
        className="w-full"
      >
        Save Changes
      </Button>
    </div>
  )

  const renderMediaTab = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
        <div>
          <div className="text-white font-medium">Allow Media Sharing</div>
          <div className="text-sm text-slate-400">Members can share images, videos, and files</div>
        </div>
        <button
          onClick={() => setSettings({ ...settings, allowMediaSharing: !settings?.allowMediaSharing })}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
            settings?.allowMediaSharing !== false ? 'bg-primary' : 'bg-slate-600'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
              settings?.allowMediaSharing !== false ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      <div>
        <label className="block text-sm font-medium text-white mb-2">
          Max File Size (MB)
        </label>
        <Input
          type="number"
          value={(settings?.maxFileSize || 104857600) / 1048576}
          onChange={(e) => setSettings({ ...settings, maxFileSize: parseInt(e.target.value) * 1048576 })}
          min={1}
          max={1000}
        />
        <p className="text-xs text-slate-400 mt-1">
          Maximum file size for uploads (1-1000 MB)
        </p>
      </div>

      <Button
        onClick={() => handleUpdateSettings(settings)}
        loading={loading}
        className="w-full"
      >
        Save Changes
      </Button>
    </div>
  )

  const renderSecurityTab = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
        <div>
          <div className="text-white font-medium">End-to-End Encryption</div>
          <div className="text-sm text-slate-400">Encrypt all messages (coming soon)</div>
        </div>
        <button
          disabled
          className="relative inline-flex h-6 w-11 items-center rounded-full bg-slate-600 opacity-50 cursor-not-allowed"
        >
          <span className="inline-block h-4 w-4 transform rounded-full bg-white translate-x-1" />
        </button>
      </div>

      <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
        <div>
          <div className="text-white font-medium">Prevent Screenshots</div>
          <div className="text-sm text-slate-400">Prevent members from taking screenshots (coming soon)</div>
        </div>
        <button
          disabled
          className="relative inline-flex h-6 w-11 items-center rounded-full bg-slate-600 opacity-50 cursor-not-allowed"
        >
          <span className="inline-block h-4 w-4 transform rounded-full bg-white translate-x-1" />
        </button>
      </div>

      <div>
        <label className="block text-sm font-medium text-white mb-2">
          Message Expiration (hours)
        </label>
        <Input
          type="number"
          value={(settings?.messageExpiration || 0) / 3600}
          onChange={(e) => setSettings({ ...settings, messageExpiration: parseInt(e.target.value) * 3600 })}
          min={0}
          placeholder="0 = never expire"
        />
        <p className="text-xs text-slate-400 mt-1">
          Messages will be automatically deleted after this time (0 = never)
        </p>
      </div>

      <Button
        onClick={() => handleUpdateSettings(settings)}
        loading={loading}
        className="w-full"
      >
        Save Changes
      </Button>
    </div>
  )

  const renderDangerTab = () => (
    <div className="space-y-4">
      <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
        <div className="flex items-start gap-3">
          <span className="material-symbols-outlined text-yellow-500">warning</span>
          <div>
            <div className="text-white font-medium mb-1">Danger Zone</div>
            <div className="text-sm text-slate-400">
              These actions are irreversible. Please be certain.
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 bg-white/5 border border-white/20 rounded-lg">
        <div className="mb-3">
          <div className="text-white font-medium mb-1">Archive Group</div>
          <div className="text-sm text-slate-400">
            Archive this group. You can unarchive it later.
          </div>
        </div>
        <Button
          onClick={() => setShowArchiveConfirm(true)}
          variant="secondary"
          className="w-full"
        >
          Archive Group
        </Button>
      </div>

      <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
        <div className="mb-3">
          <div className="text-white font-medium mb-1">Delete Group</div>
          <div className="text-sm text-slate-400">
            Permanently delete this group. This action cannot be undone.
          </div>
        </div>
        <Button
          onClick={() => setShowDeleteConfirm(true)}
          className="w-full bg-red-500 hover:bg-red-600"
        >
          Delete Group
        </Button>
      </div>
    </div>
  )

  return (
    <>
      <GlassModal
        isOpen={true}
        onClose={onClose}
        title="Group Settings"
        size="lg"
      >
        <div className="flex flex-col h-[600px]">
          {/* Tabs */}
          <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'bg-primary text-white'
                    : 'bg-white/5 text-slate-400 hover:bg-white/10'
                }`}
              >
                <span className="material-symbols-outlined text-sm">{tab.icon}</span>
                <span className="text-sm font-medium">{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto">
            {activeTab === 'general' && renderGeneralTab()}
            {activeTab === 'permissions' && renderPermissionsTab()}
            {activeTab === 'media' && renderMediaTab()}
            {activeTab === 'security' && renderSecurityTab()}
            {activeTab === 'danger' && renderDangerTab()}
          </div>
        </div>
      </GlassModal>

      {/* Archive Confirmation */}
      <GlassModal
        isOpen={showArchiveConfirm}
        onClose={() => setShowArchiveConfirm(false)}
        title="Archive Group"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-slate-300">
            Are you sure you want to archive this group? You can unarchive it later.
          </p>
          <div className="flex gap-3">
            <Button
              onClick={() => setShowArchiveConfirm(false)}
              variant="secondary"
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleArchive}
              loading={loading}
              className="flex-1"
            >
              Archive
            </Button>
          </div>
        </div>
      </GlassModal>

      {/* Delete Confirmation */}
      <GlassModal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        title="Delete Group"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-slate-300">
            Are you sure you want to permanently delete this group? This action cannot be undone.
          </p>
          <div className="flex gap-3">
            <Button
              onClick={() => setShowDeleteConfirm(false)}
              variant="secondary"
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleDelete}
              loading={loading}
              className="flex-1 bg-red-500 hover:bg-red-600"
            >
              Delete
            </Button>
          </div>
        </div>
      </GlassModal>
    </>
  )
}
