import { useState, useEffect } from 'react'
import GroupMemberCard from './GroupMemberCard'
import Input from '../ui/Input'
import toast from 'react-hot-toast'

/**
 * GroupMemberList Component
 * Displays list of group members with search and filtering
 */
export default function GroupMemberList({ 
  groupId, 
  members = [], 
  currentUserId,
  currentUserRole,
  onMemberAction,
  loading = false 
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')

  // Filter members
  const filteredMembers = members.filter(member => {
    const matchesSearch = member.user?.name?.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesRole = roleFilter === 'all' || member.role === roleFilter
    return matchesSearch && matchesRole
  })

  // Group members by role
  const membersByRole = {
    owner: filteredMembers.filter(m => m.role === 'owner'),
    admin: filteredMembers.filter(m => m.role === 'admin'),
    moderator: filteredMembers.filter(m => m.role === 'moderator'),
    member: filteredMembers.filter(m => m.role === 'member'),
    guest: filteredMembers.filter(m => m.role === 'guest'),
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-white/10">
        <h3 className="text-white font-semibold text-lg mb-3">
          Members ({members.length})
        </h3>

        {/* Search */}
        <Input
          type="text"
          placeholder="Search members..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          prefixIcon={() => <span className="material-symbols-outlined">search</span>}
        />

        {/* Role Filter */}
        <div className="flex gap-2 mt-3 overflow-x-auto">
          {['all', 'owner', 'admin', 'moderator', 'member', 'guest'].map(role => (
            <button
              key={role}
              onClick={() => setRoleFilter(role)}
              className={`px-3 py-1 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                roleFilter === role
                  ? 'bg-primary text-white'
                  : 'bg-white/5 text-slate-400 hover:bg-white/10'
              }`}
            >
              {role === 'all' ? 'All' : role.charAt(0).toUpperCase() + role.slice(1)}
              {role !== 'all' && ` (${membersByRole[role].length})`}
            </button>
          ))}
        </div>
      </div>

      {/* Members List */}
      <div className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="text-center py-8">
            <span className="material-symbols-outlined text-4xl text-slate-600 mb-2 block">
              person_off
            </span>
            <p className="text-slate-400">
              {searchQuery ? 'No members found' : 'No members yet'}
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {Object.entries(membersByRole).map(([role, roleMembers]) => {
              if (roleMembers.length === 0) return null
              
              return (
                <div key={role} className="mb-4">
                  <h4 className="text-slate-400 text-xs font-semibold uppercase mb-2 px-3">
                    {role} ({roleMembers.length})
                  </h4>
                  {roleMembers.map(member => (
                    <GroupMemberCard
                      key={member._id}
                      member={member}
                      currentUserRole={currentUserRole}
                      isCurrentUser={member.user?._id === currentUserId}
                      onRoleChange={onMemberAction}
                      onRemove={onMemberAction}
                      onMute={onMemberAction}
                      onBan={onMemberAction}
                    />
                  ))}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
