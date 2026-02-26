import { useState, useEffect } from 'react'
import PropTypes from 'prop-types'
import GlassModal from '../ui/GlassModal'
import Button from '../ui/Button'
import Input from '../ui/Input'
import groupService from '../../services/groupService'
import { getAvatarUrl } from '../../utils/avatarUtils'
import toast from 'react-hot-toast'

/**
 * ShareMessageModal Component
 * Modal for sharing/forwarding messages to other groups or chats
 */
export default function ShareMessageModal({ message, onClose, onShare }) {
  const [groups, setGroups] = useState([])
  const [selectedGroups, setSelectedGroups] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [sharing, setSharing] = useState(false)

  useEffect(() => {
    fetchGroups()
  }, [])

  const fetchGroups = async () => {
    setLoading(true)
    try {
      const response = await groupService.listGroups({ limit: 100 })
      if (response.data?.groups) {
        setGroups(response.data.groups)
      }
    } catch (error) {
      console.error('Error fetching groups:', error)
      toast.error('Failed to load groups')
    } finally {
      setLoading(false)
    }
  }

  const handleToggleGroup = (groupId) => {
    setSelectedGroups(prev =>
      prev.includes(groupId)
        ? prev.filter(id => id !== groupId)
        : [...prev, groupId]
    )
  }

  const handleShare = async () => {
    if (selectedGroups.length === 0) {
      toast.error('Please select at least one group')
      return
    }

    setSharing(true)
    try {
      // Share message to selected groups
      const sharePromises = selectedGroups.map(groupId =>
        groupService.sendGroupMessage(groupId, {
          content: message.content,
          attachments: message.attachments,
          isForwarded: true,
          originalMessage: message._id
        })
      )

      await Promise.all(sharePromises)
      toast.success(`Message shared to ${selectedGroups.length} group(s)`)
      onShare?.()
      onClose()
    } catch (error) {
      console.error('Error sharing message:', error)
      toast.error('Failed to share message')
    } finally {
      setSharing(false)
    }
  }

  const filteredGroups = groups.filter(group =>
    group.name?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const getGroupAvatar = (group) => {
    if (group.avatar) {
      return group.avatar.startsWith('http')
        ? group.avatar
        : getAvatarUrl(group.avatar)
    }
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(group.name || 'Group')}&background=667eea&color=fff&size=128`
  }

  return (
    <GlassModal
      isOpen={true}
      onClose={onClose}
      title="Share Message"
      size="md"
    >
      <div className="space-y-4">
        {/* Message Preview */}
        <div className="p-3 bg-white/5 rounded-lg border border-white/10">
          <p className="text-sm text-slate-400 mb-1">Sharing:</p>
          <p className="text-white text-sm line-clamp-3">
            {message.content || '[Attachment]'}
          </p>
        </div>

        {/* Search */}
        <Input
          type="text"
          placeholder="Search groups..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          prefixIcon={() => <span className="material-symbols-outlined">search</span>}
        />

        {/* Groups List */}
        <div className="max-h-[400px] overflow-y-auto space-y-2">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : filteredGroups.length === 0 ? (
            <div className="text-center py-8">
              <span className="material-symbols-outlined text-4xl text-slate-600 mb-2 block">
                groups_off
              </span>
              <p className="text-slate-400 text-sm">No groups found</p>
            </div>
          ) : (
            filteredGroups.map(group => (
              <button
                key={group._id}
                onClick={() => handleToggleGroup(group._id)}
                className={`
                  w-full flex items-center gap-3 p-3 rounded-lg
                  transition-colors text-left
                  ${selectedGroups.includes(group._id)
                    ? 'bg-primary/20 border-2 border-primary'
                    : 'bg-white/5 hover:bg-white/10 border-2 border-transparent'
                  }
                `}
              >
                <img
                  src={getGroupAvatar(group)}
                  alt={group.name}
                  className="w-10 h-10 rounded-full object-cover border-2 border-white/20"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium truncate">{group.name}</p>
                  <p className="text-slate-400 text-xs truncate">
                    {group.memberCount || 0} members
                  </p>
                </div>
                {selectedGroups.includes(group._id) && (
                  <span className="material-symbols-outlined text-primary">
                    check_circle
                  </span>
                )}
              </button>
            ))
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-4 border-t border-white/10">
          <Button
            onClick={onClose}
            variant="secondary"
            className="flex-1"
            disabled={sharing}
          >
            Cancel
          </Button>
          <Button
            onClick={handleShare}
            className="flex-1"
            loading={sharing}
            disabled={selectedGroups.length === 0}
          >
            Share to {selectedGroups.length || ''} {selectedGroups.length === 1 ? 'Group' : 'Groups'}
          </Button>
        </div>
      </div>
    </GlassModal>
  )
}

ShareMessageModal.propTypes = {
  message: PropTypes.object.isRequired,
  onClose: PropTypes.func.isRequired,
  onShare: PropTypes.func
}
