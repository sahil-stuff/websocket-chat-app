import { getAvatarUrl } from '../../utils/avatarUtils'
import { UserIdentity } from '../common/UserIdentity'

/**
 * GroupMemberCard Component
 * Displays a single group member with role and actions
 */
export default function GroupMemberCard({ 
  member, 
  currentUserRole, 
  isCurrentUser = false,
  onRoleChange,
  onRemove,
  onMute,
  onBan
}) {
  // Get role badge color
  const getRoleBadgeColor = (role) => {
    const colors = {
      owner: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
      admin: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      moderator: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
      member: 'bg-green-500/20 text-green-400 border-green-500/30',
      guest: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
    }
    return colors[role] || colors.member
  }

  // Check if current user can manage this member
  const canManage = () => {
    if (isCurrentUser) return false
    if (member.role === 'owner') return false
    if (currentUserRole === 'owner') return true
    if (currentUserRole === 'admin' && ['moderator', 'member', 'guest'].includes(member.role)) return true
    if (currentUserRole === 'moderator' && ['member', 'guest'].includes(member.role)) return true
    return false
  }

  return (
    <div className="flex items-center gap-3 p-3 hover:bg-white/5 rounded-lg transition-colors">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          {member.user ? (
            <UserIdentity 
              user={member.user} 
              className="text-white font-medium hover:text-[#0d59f2] transition-colors" 
              showAvatar={true}
              avatarSize="md"
            />
          ) : (
            <p className="text-white font-medium truncate">Unknown User</p>
          )}
          {isCurrentUser && (
            <span className="text-xs text-slate-400">(You)</span>
          )}
        </div>
        <div className="flex items-center gap-2 mt-1 ml-14">
          <span className={`px-2 py-0.5 rounded-full text-xs border ${getRoleBadgeColor(member.role)}`}>
            {member.role}
          </span>
          {member.isMuted && (
            <span className="text-xs text-red-400 flex items-center gap-1">
              <span className="material-symbols-outlined text-xs">volume_off</span>
              Muted
            </span>
          )}
          {member.isBanned && (
            <span className="text-xs text-red-400 flex items-center gap-1">
              <span className="material-symbols-outlined text-xs">block</span>
              Banned
            </span>
          )}
        </div>
      </div>

      {/* Actions Menu */}
      {canManage() && (
        <div className="flex-shrink-0">
          <button
            className="p-2 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-colors"
            onClick={(e) => {
              e.stopPropagation()
              // Show actions menu
            }}
          >
            <span className="material-symbols-outlined">more_vert</span>
          </button>
        </div>
      )}
    </div>
  )
}
