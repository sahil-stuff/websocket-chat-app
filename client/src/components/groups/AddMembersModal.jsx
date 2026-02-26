import { useState, useEffect } from 'react'
import GlassModal from '../ui/GlassModal'
import Button from '../ui/Button'
import Input from '../ui/Input'
import api from '../../services/api'
import groupService from '../../services/groupService'
import { getAvatarUrl } from '../../utils/avatarUtils'
import toast from 'react-hot-toast'

/**
 * AddMembersModal Component
 * Modal for adding friends to a group
 */
export default function AddMembersModal({ groupId, onClose, onMembersAdded }) {
  const [friends, setFriends] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedUsers, setSelectedUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const [activeTab, setActiveTab] = useState('friends') // 'friends' or 'search'
  const [searchResults, setSearchResults] = useState([])
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    fetchFriends()
  }, [])

  const fetchFriends = async () => {
    setLoading(true)
    try {
      const response = await api.get('/friends')
      console.log('[AddMembersModal] Friends response:', response)
      
      // Get current group members to filter them out
      const membersRes = await groupService.getGroupMembers(groupId)
      const memberIds = membersRes.data?.members?.map(m => m.user?._id || m.user) || []
      
      // Filter out users already in group
      const friendsList = response.data?.friends || response.data || []
      const availableFriends = friendsList.filter(
        f => !memberIds.includes(f._id)
      )
      
      setFriends(availableFriends)
    } catch (error) {
      console.error('Error fetching friends:', error)
      toast.error('Failed to load friends')
    } finally {
      setLoading(false)
    }
  }

  const handleSearchUsers = async (query) => {
    if (!query.trim()) {
      setSearchResults([])
      return
    }

    setSearching(true)
    try {
      const response = await api.get('/users/search', { params: { q: query } })
      console.log('[AddMembersModal] Search response:', response)
      
      // Get current group members to filter them out
      const membersRes = await groupService.getGroupMembers(groupId)
      const memberIds = membersRes.data?.members?.map(m => m.user?._id || m.user) || []
      
      // Filter out users already in group
      const users = response.data?.users || response.data || []
      const availableUsers = users.filter(
        u => !memberIds.includes(u._id)
      )
      
      setSearchResults(availableUsers)
    } catch (error) {
      console.error('Error searching users:', error)
      toast.error('Failed to search users')
    } finally {
      setSearching(false)
    }
  }

  const handleAddMembers = async () => {
    if (selectedUsers.length === 0) {
      toast.error('Please select at least one member')
      return
    }

    setAdding(true)
    try {
      // Add each selected user
      const results = await Promise.allSettled(
        selectedUsers.map(userId =>
          groupService.addMember(groupId, userId, 'member')
        )
      )
      
      const successful = results.filter(r => r.status === 'fulfilled').length
      const failed = results.filter(r => r.status === 'rejected').length
      
      if (successful > 0) {
        toast.success(`Added ${successful} member(s)`)
      }
      if (failed > 0) {
        toast.error(`Failed to add ${failed} member(s)`)
      }
      
      onMembersAdded?.()
      onClose()
    } catch (error) {
      console.error('Error adding members:', error)
      toast.error('Failed to add members')
    } finally {
      setAdding(false)
    }
  }

  const toggleUser = (userId) => {
    setSelectedUsers(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    )
  }

  const filteredFriends = friends.filter(friend =>
    friend.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    friend.handle?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const displayList = activeTab === 'friends' ? filteredFriends : searchResults

  return (
    <GlassModal
      isOpen={true}
      onClose={onClose}
      title="Add Members"
      size="md"
    >
      <div className="flex flex-col h-[600px]">
        {/* Tabs */}
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setActiveTab('friends')}
            className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'friends'
                ? 'bg-primary text-white'
                : 'bg-white/5 text-slate-400 hover:bg-white/10'
            }`}
          >
            Friends
          </button>
          <button
            onClick={() => setActiveTab('search')}
            className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'search'
                ? 'bg-primary text-white'
                : 'bg-white/5 text-slate-400 hover:bg-white/10'
            }`}
          >
            Search Users
          </button>
        </div>

        {/* Search */}
        <Input
          type="text"
          placeholder={activeTab === 'friends' ? 'Search friends...' : 'Search by username...'}
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value)
            if (activeTab === 'search') {
              handleSearchUsers(e.target.value)
            }
          }}
          prefixIcon={() => <span className="material-symbols-outlined">search</span>}
          className="mb-4"
        />

        {/* Users List */}
        <div className="flex-1 overflow-y-auto space-y-2 mb-4">
          {(loading || searching) ? (
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
          ) : displayList.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <span className="material-symbols-outlined text-6xl text-slate-600 mb-4">
                {activeTab === 'friends' ? 'person_off' : 'search_off'}
              </span>
              <p className="text-slate-400">
                {activeTab === 'friends' 
                  ? 'No friends available to add' 
                  : searchQuery 
                    ? 'No users found' 
                    : 'Search for users by username'}
              </p>
            </div>
          ) : (
            displayList.map(user => (
              <div
                key={user._id}
                onClick={() => toggleUser(user._id)}
                className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                  selectedUsers.includes(user._id)
                    ? 'bg-primary/20 border-2 border-primary'
                    : 'bg-white/5 border-2 border-transparent hover:bg-white/10'
                }`}
              >
                <img
                  src={getAvatarUrl(user)}
                  alt={user.name}
                  className="w-10 h-10 rounded-full object-cover border-2 border-white/20"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-white font-medium truncate">{user.name}</div>
                  <div className="text-slate-400 text-sm truncate">@{user.handle}</div>
                </div>
                {selectedUsers.includes(user._id) && (
                  <span className="material-symbols-outlined text-primary">
                    check_circle
                  </span>
                )}
              </div>
            ))
          )}
        </div>

        {/* Selected Count */}
        {selectedUsers.length > 0 && (
          <div className="text-sm text-slate-400 mb-4">
            {selectedUsers.length} member(s) selected
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          <Button
            onClick={onClose}
            variant="secondary"
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            onClick={handleAddMembers}
            loading={adding}
            disabled={selectedUsers.length === 0}
            className="flex-1"
            leftIcon={() => <span className="material-symbols-outlined">person_add</span>}
          >
            Add Members
          </Button>
        </div>
      </div>
    </GlassModal>
  )
}
