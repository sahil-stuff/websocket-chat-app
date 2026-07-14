import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import groupService from '../../services/groupService'
import GroupCard from '../../components/groups/GroupCard'
import CreateGroupModal from '../../components/groups/CreateGroupModal'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import toast from 'react-hot-toast'

const Groups = () => {
  const navigate = useNavigate()
  
  // Local state
  const [activeTab, setActiveTab] = useState('my-groups')
  const [searchQuery, setSearchQuery] = useState('')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [loading, setLoading] = useState(false)
  const [groups, setGroups] = useState([])
  const [publicGroups, setPublicGroups] = useState([])
  const [discoverLoading, setDiscoverLoading] = useState(false)
  
  // Fetch user's groups on mount
  useEffect(() => {
    fetchGroups()
  }, [])
  
  // Fetch groups
  const fetchGroups = async () => {
    setLoading(true)
    try {
      // Note: api.js has response interceptor that returns response.data
      // So 'response' here is already the unwrapped data: { success: true, data: {...} }
      const response = await groupService.getUserGroups()
      console.log('[fetchGroups] Response (already unwrapped by interceptor):', response)
      
      // Backend returns: { success: true, data: { groups: [...], pagination: {...} } }
      // After interceptor: response = { success: true, data: { groups: [...], pagination: {...} } }
      if (response.data?.groups) {
        const groupsArray = response.data.groups
        console.log('[fetchGroups] Setting groups:', groupsArray)
        setGroups(groupsArray)
      }
    } catch (error) {
      console.error('Error fetching groups:', error)
      toast.error('Failed to load groups')
    } finally {
      setLoading(false)
    }
  }
  
  // Search public groups
  const searchPublicGroups = async (query) => {
    if (!query.trim()) {
      setPublicGroups([])
      return
    }
    
    try {
      const response = await groupService.searchGroups(query)
      if (response.data?.success) {
        setPublicGroups(response.data.data.groups || [])
      }
    } catch (error) {
      console.error('Error searching groups:', error)
      toast.error('Failed to search groups')
    }
  }
  
  // Fetch discoverable public groups
  const fetchDiscoverGroups = async () => {
    setDiscoverLoading(true)
    try {
      const response = await groupService.discoverGroups({
        search: searchQuery,
        sortBy: 'activity'
      })
      console.log('[fetchDiscoverGroups] Response:', response)
      
      if (response.data?.groups) {
        setPublicGroups(response.data.groups)
      }
    } catch (error) {
      console.error('Error fetching discover groups:', error)
      toast.error('Failed to load public groups')
    } finally {
      setDiscoverLoading(false)
    }
  }
  
  // Handle search with debounce
  useEffect(() => {
    if (activeTab === 'discover') {
      const timer = setTimeout(() => {
        fetchDiscoverGroups()
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [searchQuery, activeTab])
  
  // Load discover groups when tab changes
  useEffect(() => {
    if (activeTab === 'discover' && publicGroups.length === 0) {
      fetchDiscoverGroups()
    }
  }, [activeTab])
  
  // Filter groups based on search query
  const filteredGroups = groups.filter(group => 
    group.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    group.description?.toLowerCase().includes(searchQuery.toLowerCase())
  )
  
  // Handle create group
  const handleCreateGroup = async (formData) => {
    setIsCreating(true)
    
    try {
      // Note: api.js has response interceptor that returns response.data
      // So 'response' here is already the unwrapped data: { success: true, data: {...} }
      const response = await groupService.createGroup(formData)
      console.log('[Groups] Create response (already unwrapped by interceptor):', response)
      
      // Backend returns: { success: true, data: { group: <group_object> } }
      // After interceptor: response = { success: true, data: { group: <group_object> } }
      // The actual group is in response.data.group (or response.data if structure varies)
      const newGroup = response.data?.group || response.data
      console.log('[Groups] Extracted group:', newGroup)
      
      // Close modal immediately
      setIsCreateModalOpen(false)
      toast.success('Group created successfully!')
      
      // Add to list immediately for instant feedback
      setGroups(prev => [newGroup, ...prev])
      
      // Also refresh to ensure consistency
      await fetchGroups()
    } catch (error) {
      console.error('Error creating group:', error)
      toast.error(error.response?.data?.error?.message || 'Failed to create group')
      throw error
    } finally {
      setIsCreating(false)
    }
  }
  
  // Handle join group
  const handleJoinGroup = async (groupId) => {
    try {
      const response = await groupService.joinGroup(groupId)
      
      if (response.data?.success) {
        toast.success('Joined group successfully!')
        fetchGroups()
        navigate(`/groups/${groupId}`)
      }
    } catch (error) {
      console.error('Error joining group:', error)
      const errorMsg = error.response?.data?.message || error.response?.data?.error?.message || 'Failed to join group'
      toast.error(errorMsg)
    }
  }
  
  // Render loading skeleton
  const renderSkeleton = () => (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="bg-white/5 backdrop-blur-lg rounded-2xl p-4 border border-white/10 animate-pulse">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-white/10"></div>
            <div className="flex-1 space-y-2">
              <div className="h-5 bg-white/10 rounded w-1/3"></div>
              <div className="h-4 bg-white/10 rounded w-1/2"></div>
            </div>
            <div className="h-10 w-10 rounded-full bg-white/10"></div>
          </div>
        </div>
      ))}
    </div>
  )
  
  // Render empty state
  const renderEmptyState = (message, icon = 'group') => (
    <div className="text-center py-16">
      <span className="material-symbols-outlined text-6xl text-slate-600 mb-4 block">{icon}</span>
      <p className="text-slate-400 text-lg">{message}</p>
    </div>
  )
  
  return (
    <div className="min-h-screen bg-background-dark">
      <div className="max-w-4xl mx-auto p-4 sm:p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors"
              aria-label="Go back"
            >
              <span className="material-symbols-outlined">arrow_back</span>
            </button>
            <h1 className="text-2xl font-bold text-white">Groups</h1>
          </div>
          
          <Button
            variant="primary"
            leftIcon={() => <span className="material-symbols-outlined">add</span>}
            onClick={() => setIsCreateModalOpen(true)}
          >
            Create Group
          </Button>
        </div>
        
        {/* Search Bar */}
        <div className="mb-6">
          <Input
            type="text"
            placeholder="Search groups..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            prefixIcon={() => <span className="material-symbols-outlined">search</span>}
            className="w-full"
            aria-label="Search groups"
          />
        </div>
        
        {/* Tab Navigation */}
        <div className="flex gap-2 mb-6 overflow-x-auto">
          <button
            onClick={() => setActiveTab('my-groups')}
            className={`px-6 py-2 rounded-xl font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'my-groups'
                ? 'bg-primary text-white'
                : 'bg-white/5 text-slate-400 hover:bg-white/10'
            }`}
            aria-label="View my groups"
          >
            My Groups
          </button>
          <button
            onClick={() => setActiveTab('discover')}
            className={`px-6 py-2 rounded-xl font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'discover'
                ? 'bg-primary text-white'
                : 'bg-white/5 text-slate-400 hover:bg-white/10'
            }`}
            aria-label="Discover new groups"
          >
            Discover
          </button>
        </div>
        
        {/* Content Area */}
        <div className="bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-white/10">
          {/* My Groups Tab */}
          {activeTab === 'my-groups' && (
            <>
              <div className="flex items-center gap-2 mb-4">
                <span className="material-symbols-outlined text-primary">group</span>
                <h2 className="text-xl font-bold text-white">My Groups</h2>
              </div>
              
              {loading ? (
                renderSkeleton()
              ) : filteredGroups.length === 0 ? (
                searchQuery ? (
                  renderEmptyState('No groups found matching your search', 'search_off')
                ) : (
                  renderEmptyState('No groups yet. Create one to get started!', 'group_add')
                )
              ) : (
                <div className="space-y-3">
                  {filteredGroups.map((group) => (
                    <GroupCard key={group._id} group={group} />
                  ))}
                </div>
              )}
            </>
          )}
          
          {/* Discover Tab */}
          {activeTab === 'discover' && (
            <>
              <div className="flex items-center gap-2 mb-4">
                <span className="material-symbols-outlined text-primary">explore</span>
                <h2 className="text-xl font-bold text-white">Discover Public Groups</h2>
              </div>
              
              {discoverLoading ? (
                renderSkeleton()
              ) : publicGroups.length === 0 ? (
                searchQuery ? (
                  renderEmptyState('No public groups found matching your search', 'search_off')
                ) : (
                  renderEmptyState('No public groups available to discover', 'explore')
                )
              ) : (
                <div className="space-y-3">
                  {publicGroups.map((group) => (
                    <GroupCard 
                      key={group._id} 
                      group={group} 
                      showJoinButton={true}
                      onJoin={handleJoinGroup}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
      
      {/* Create Group Modal */}
      <CreateGroupModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateGroup}
        isLoading={isCreating}
      />
    </div>
  )
}

export default Groups
