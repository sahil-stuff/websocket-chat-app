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
  
  // Fetch user's groups on mount
  useEffect(() => {
    fetchGroups()
  }, [])
  
  // Fetch groups
  const fetchGroups = async () => {
    setLoading(true)
    try {
      const response = await groupService.getUserGroups()
      if (response.data?.success) {
        setGroups(response.data.data.groups || [])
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
  
  // Handle search with debounce
  useEffect(() => {
    if (activeTab === 'discover') {
      const timer = setTimeout(() => {
        searchPublicGroups(searchQuery)
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [searchQuery, activeTab])
  
  // Filter groups based on search query
  const filteredGroups = groups.filter(group => 
    group.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    group.description?.toLowerCase().includes(searchQuery.toLowerCase())
  )
  
  // Handle create group
  const handleCreateGroup = async (formData) => {
    setIsCreating(true)
    
    try {
      const response = await groupService.createGroup(formData)
      
      if (response.data?.success) {
        toast.success('Group created successfully!')
        setIsCreateModalOpen(false)
        
        // Navigate to the new group
        const newGroup = response.data.data
        if (newGroup?._id) {
          navigate(`/groups/${newGroup._id}`)
        } else {
          // Refresh groups list
          fetchGroups()
        }
      }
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
      const response = await groupService.joinViaInvite(groupId)
      
      if (response.data?.success) {
        toast.success('Joined group successfully!')
        fetchGroups()
        navigate(`/groups/${groupId}`)
      }
    } catch (error) {
      console.error('Error joining group:', error)
      toast.error(error.response?.data?.error?.message || 'Failed to join group')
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
                <h2 className="text-xl font-bold text-white">Discover Groups</h2>
              </div>
              
              {searchQuery ? (
                publicGroups.length === 0 ? (
                  renderEmptyState('No groups found matching your search', 'search_off')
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
                )
              ) : (
                renderEmptyState('Search for public groups to discover', 'explore')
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
