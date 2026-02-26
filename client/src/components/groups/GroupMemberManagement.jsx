import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import groupService from '../../services/groupService'
import Button from '../ui/Button'
import Input from '../ui/Input'
import GlassModal from '../ui/GlassModal'
import { getAvatarUrl } from '../../utils/avatarUtils'
import toast from 'react-hot-toast'

/**
 * GroupMemberManagement Component
 * Comprehensive member management with search, filter, and actions
 */
export default function GroupMemberManagement({ groupId, currentUserId, currentUserRole, onClose }) {
  const navigate = useNavigate()
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [selectedMember, setSelectedMember] = useState(null)
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false)
  const [showMuteModal, setShowMuteModal] = useState(false)
  const [showBanModal, setShowBanModal] = useState(false)
  const [muteDuration, setMuteDuration] = useState(3600)
  const [banReason, setBanReason] = useState('')

  useEffect(() => {
    fetchMembers()
  }, [groupId])

  const fetchMembers = async () => {
    setLoading(true)
    try {
      const response = await groupService.getGroupMembers(groupId, {
        limit: 100
      })

      console.log('[GroupMemberManagement] API response:', response)

      // Handle different response structures
      let membersList = []
      if (response.data) {
        // If response.data is the members array directly
        if (Array.isArray(response.data)) {
          membersList = response.data
        }
        // If response.data has a members property
        else if (response.data.members) {
          membersList = response.data.members
        }
        // If response.data has success and data properties
        else if (response.data.success && response.data.data) {
          membersList = response.data.data.members || response.data.data || []
        }
      }

      console.log('[GroupMemberManagement] Members list:', membersList)
      setMembers(membersList)
    } catch (error) {
      console.error('Error fetching members:', error)
      toast.error('Failed to load members')
    } finally {
      setLoading(false)
    }
  }

  const handleRemoveMember = async () => {
    if (!selectedMember) return

    try {
      await groupService.removeMember(groupId, selectedMember.user._id)
      toast.success('Member removed successfully')
      setShowRemoveConfirm(false)
      setSelectedMember(null)
      fetchMembers()
    } catch (error) {
      console.error('Error removing member:', error)
      toast.error('Failed to remove member')
    }
  }

  const handleChangeRole = async (memberId, newRole) => {
    try {
      await groupService.updateMemberRole(groupId, memberId, newRole)
      toast.success('Role updated successfully')
      fetchMembers()
    } catch (error) {
      console.error('Error updating role:', error)
      toast.error('Failed to update role')
    }
  }

  const handleMuteMember = async () => {
    if (!selectedMember) return

    try {
      await groupService.muteMember(groupId, selectedMember.user._id, muteDuration)
      toast.success('Member muted successfully')
      setShowMuteModal(false)
      setSelectedMember(null)
      fetchMembers()
    } catch (error) {
      console.error('Error muting member:', error)
      toast.error('Failed to mute member')
    }
  }

  const handleUnmuteMember = async (memberId) => {
    try {
      await groupService.unmuteMember(groupId, memberId)
      toast.success('Member unmuted successfully')
      fetchMembers()
    } catch (error) {
      console.error('Error unmuting member:', error)
      toast.error('Failed to unmute member')
    }
  }

  const handleBanMember = async () => {
    if (!selectedMember) return

    try {
      await groupService.banMember(groupId, selectedMember.user._id, banReason)
      toast.success('Member banned successfully')
      setShowBanModal(false)
      setSelectedMember(null)
      setBanReason('')
      fetchMembers()
    } catch (error) {
      console.error('Error banning member:', error)
      toast.error('Failed to ban member')
    }
  }

  const handleUnbanMember = async (memberId) => {
    try {
      await groupService.unbanMember(groupId, memberId)
      toast.success('Member unbanned successfully')
      fetchMembers()
    } catch (error) {
      console.error('Error unbanning member:', error)
      toast.error('Failed to unban member')
    }
  }

  const canManageMember = (memberRole) => {
    if (currentUserRole === 'owner') return true
    if (currentUserRole === 'admin' && memberRole !== 'owner' && memberRole !== 'admin') return true
    if (currentUserRole === 'moderator' && memberRole === 'member') return true
    return false
  }

  const handleViewProfile = (userId) => {
    navigate(`/profile/${userId}`)
  }

  const handleDirectMessage = (userId) => {
    // Navigate to chat with this user
    navigate(`/chat?userId=${userId}`)
  }

  const filteredMembers = members.filter((member) => {
    const matchesSearch = member.user?.name?.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesRole = roleFilter === 'all' || member.role === roleFilter
    return matchesSearch && matchesRole
  })

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'owner': return 'bg-yellow-500'
      case 'admin': return 'bg-red-500'
      case 'moderator': return 'bg-blue-500'
      case 'member': return 'bg-green-500'
      case 'guest': return 'bg-gray-500'
      default: return 'bg-slate-500'
    }
  }

  return (
    <>
      <GlassModal
        isOpen={true}
        onClose={onClose}
        title="Manage Members"
        size="lg"
      >
        <div className="flex flex-col h-[600px]">
          {/* Search and Filter */}
          <div className="flex gap-3 mb-4">
            <div className="flex-1">
              <Input
                type="text"
                placeholder="Search members..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                icon="search"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="all">All Roles</option>
              <option value="owner">Owner</option>
              <option value="admin">Admin</option>
              <option value="moderator">Moderator</option>
              <option value="member">Member</option>
              <option value="guest">Guest</option>
            </select>
          </div>

          {/* Member Count */}
          <div className="text-sm text-slate-400 mb-4">
            {filteredMembers.length} {filteredMembers.length === 1 ? 'member' : 'members'}
          </div>

          {/* Members List */}
          <div className="flex-1 overflow-y-auto space-y-2">
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
              </div>
            ) : filteredMembers.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <span className="material-symbols-outlined text-6xl text-slate-600 mb-4">
                  group_off
                </span>
                <p className="text-slate-400">No members found</p>
              </div>
            ) : (
              filteredMembers.map((member) => (
                <div
                  key={member._id}
                  className="flex items-center gap-3 p-3 bg-white/5 hover:bg-white/10 rounded-lg transition-colors"
                >
                  {/* Avatar */}
                  <img
                    src={member.user?.avatar ? getAvatarUrl(member.user.avatar) : `https://ui-avatars.com/api/?name=${encodeURIComponent(member.user?.name || 'User')}`}
                    alt={member.user?.name}
                    className="w-10 h-10 rounded-full object-cover border-2 border-white/20"
                  />

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-white font-medium truncate">
                        {member.user?.name || 'Unknown User'}
                      </span>
                      {member.user?._id === currentUserId && (
                        <span className="text-xs text-slate-400">(You)</span>
                      )}
                      {member.user?.isOnline && (
                        <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`text-xs px-2 py-0.5 rounded-full text-white ${getRoleBadgeColor(member.role)}`}>
                        {member.role}
                      </span>
                      {member.isMuted && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-orange-500 text-white">
                          Muted
                        </span>
                      )}
                      {member.isBanned && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-red-500 text-white">
                          Banned
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  {member.user?._id !== currentUserId && (
                    <div className="flex items-center gap-2">
                      {/* View Profile */}
                      <button
                        onClick={() => handleViewProfile(member.user._id)}
                        className="p-2 rounded-full hover:bg-white/10 transition-colors"
                        title="View Profile"
                      >
                        <span className="material-symbols-outlined text-sm text-blue-400">
                          person
                        </span>
                      </button>

                      {/* Direct Message */}
                      <button
                        onClick={() => handleDirectMessage(member.user._id)}
                        className="p-2 rounded-full hover:bg-white/10 transition-colors"
                        title="Send Message"
                      >
                        <span className="material-symbols-outlined text-sm text-green-400">
                          chat
                        </span>
                      </button>

                      {canManageMember(member.role) && (
                        <>
                          {/* Role Dropdown */}
                          {(currentUserRole === 'owner' || (currentUserRole === 'admin' && member.role !== 'owner')) && (
                            <select
                              value={member.role}
                              onChange={(e) => handleChangeRole(member.user._id, e.target.value)}
                              className="px-3 py-1 bg-white/10 border border-white/20 rounded text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary"
                            >
                              {currentUserRole === 'owner' && <option value="owner">Owner</option>}
                              <option value="admin">Admin</option>
                              <option value="moderator">Moderator</option>
                              <option value="member">Member</option>
                              <option value="guest">Guest</option>
                            </select>
                          )}

                          {/* Mute/Unmute */}
                          {member.isMuted ? (
                            <button
                              onClick={() => handleUnmuteMember(member.user._id)}
                              className="p-2 rounded-full hover:bg-white/10 transition-colors"
                              title="Unmute"
                            >
                              <span className="material-symbols-outlined text-sm text-green-400">
                                volume_up
                              </span>
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                setSelectedMember(member)
                                setShowMuteModal(true)
                              }}
                              className="p-2 rounded-full hover:bg-white/10 transition-colors"
                              title="Mute"
                            >
                              <span className="material-symbols-outlined text-sm text-orange-400">
                                volume_off
                              </span>
                            </button>
                          )}

                          {/* Ban/Unban */}
                          {member.isBanned ? (
                            <button
                              onClick={() => handleUnbanMember(member.user._id)}
                              className="p-2 rounded-full hover:bg-white/10 transition-colors"
                              title="Unban"
                            >
                              <span className="material-symbols-outlined text-sm text-green-400">
                                check_circle
                              </span>
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                setSelectedMember(member)
                                setShowBanModal(true)
                              }}
                              className="p-2 rounded-full hover:bg-white/10 transition-colors"
                              title="Ban"
                            >
                              <span className="material-symbols-outlined text-sm text-red-400">
                                block
                              </span>
                            </button>
                          )}

                          {/* Remove */}
                          <button
                            onClick={() => {
                              setSelectedMember(member)
                              setShowRemoveConfirm(true)
                            }}
                            className="p-2 rounded-full hover:bg-white/10 transition-colors"
                            title="Remove"
                          >
                            <span className="material-symbols-outlined text-sm text-red-400">
                              person_remove
                            </span>
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </GlassModal>

      {/* Remove Confirmation */}
      <GlassModal
        isOpen={showRemoveConfirm}
        onClose={() => {
          setShowRemoveConfirm(false)
          setSelectedMember(null)
        }}
        title="Remove Member"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-slate-300">
            Are you sure you want to remove {selectedMember?.user?.name} from this group?
          </p>
          <div className="flex gap-3">
            <Button
              onClick={() => {
                setShowRemoveConfirm(false)
                setSelectedMember(null)
              }}
              variant="secondary"
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleRemoveMember}
              className="flex-1 bg-red-500 hover:bg-red-600"
            >
              Remove
            </Button>
          </div>
        </div>
      </GlassModal>

      {/* Mute Modal */}
      <GlassModal
        isOpen={showMuteModal}
        onClose={() => {
          setShowMuteModal(false)
          setSelectedMember(null)
        }}
        title="Mute Member"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-slate-300">
            Mute {selectedMember?.user?.name} for:
          </p>
          <select
            value={muteDuration}
            onChange={(e) => setMuteDuration(parseInt(e.target.value))}
            className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value={3600}>1 hour</option>
            <option value={21600}>6 hours</option>
            <option value={86400}>24 hours</option>
            <option value={604800}>7 days</option>
            <option value={2592000}>30 days</option>
          </select>
          <div className="flex gap-3">
            <Button
              onClick={() => {
                setShowMuteModal(false)
                setSelectedMember(null)
              }}
              variant="secondary"
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleMuteMember}
              className="flex-1"
            >
              Mute
            </Button>
          </div>
        </div>
      </GlassModal>

      {/* Ban Modal */}
      <GlassModal
        isOpen={showBanModal}
        onClose={() => {
          setShowBanModal(false)
          setSelectedMember(null)
          setBanReason('')
        }}
        title="Ban Member"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-slate-300">
            Ban {selectedMember?.user?.name} from this group?
          </p>
          <textarea
            value={banReason}
            onChange={(e) => setBanReason(e.target.value)}
            placeholder="Reason for ban (optional)"
            rows={3}
            className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary resize-none"
          />
          <div className="flex gap-3">
            <Button
              onClick={() => {
                setShowBanModal(false)
                setSelectedMember(null)
                setBanReason('')
              }}
              variant="secondary"
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleBanMember}
              className="flex-1 bg-red-500 hover:bg-red-600"
            >
              Ban
            </Button>
          </div>
        </div>
      </GlassModal>
    </>
  )
}
