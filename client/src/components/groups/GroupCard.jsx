import { useNavigate } from 'react-router-dom'
import GlassCard from '../ui/GlassCard'
import { getAvatarUrl } from '../../utils/avatarUtils'
import { UserIdentity } from '../common/UserIdentity'

/**
 * GroupCard Component
 * Displays a group in a card format with glassmorphism design
 */
export default function GroupCard({ group, showJoinButton = false, onJoin }) {
  const navigate = useNavigate()

  const handleClick = () => {
    if (!showJoinButton && group._id) {
      navigate(`/groups/${group._id}`)
    }
  }

  const handleJoinClick = (e) => {
    e.stopPropagation()
    if (onJoin) {
      onJoin(group._id)
    }
  }

  // Get group avatar
  const getGroupAvatar = () => {
    if (group.avatar) {
      return group.avatar.startsWith('http') 
        ? group.avatar 
        : getAvatarUrl(group.avatar)
    }
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(group.name || 'Group')}&background=667eea&color=fff&size=128`
  }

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

  // Get type icon
  const getTypeIcon = () => {
    const icons = {
      private: 'lock',
      public: 'public',
      announcement: 'campaign',
      community: 'groups',
    }
    return icons[group.type] || 'group'
  }

  return (
    <GlassCard 
      onClick={handleClick}
      hover={!showJoinButton}
      className="p-4"
    >
      <div className="flex items-center gap-4">
        {/* Group Avatar */}
        <div className="relative flex-shrink-0">
          <img
            src={getGroupAvatar()}
            alt={group.name}
            className="w-14 h-14 rounded-full object-cover border-2 border-white/20"
          />
          {/* Type Badge */}
          <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-primary/90 flex items-center justify-center border-2 border-white/20">
            <span className="material-symbols-outlined text-white text-xs">
              {getTypeIcon()}
            </span>
          </div>
        </div>

        {/* Group Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-white font-semibold text-lg truncate">
              {group.name}
            </h3>
            {/* Type Badge */}
            <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${
              group.type === 'public' 
                ? 'bg-green-500/20 text-green-400 border-green-500/30' 
                : 'bg-orange-500/20 text-orange-400 border-orange-500/30'
            }`}>
              {group.type === 'public' ? 'Public' : 'Private'}
            </span>
          </div>

          {group.description && (
            <p className="text-slate-400 text-sm truncate mb-2">
              {group.description}
            </p>
          )}

          <div className="flex items-center gap-3 text-slate-400 text-sm flex-wrap">
            {/* Owner/Admin Info (for discovery) */}
            {showJoinButton && group.owner && (
              <>
                <div className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-xs">admin_panel_settings</span>
                  <span className="text-xs">Admin:</span>
                  <UserIdentity user={group.owner} />
                </div>
                <span>•</span>
              </>
            )}

            {/* Member Count */}
            <div className="flex items-center gap-1">
              <span className="material-symbols-outlined text-xs">group</span>
              <span>{group.memberCount || 0} members</span>
            </div>

            {/* User Role (if not join button) */}
            {!showJoinButton && group.userRole && (
              <>
                <span>•</span>
                <span className={`px-2 py-0.5 rounded-full text-xs border ${getRoleBadgeColor(group.userRole)}`}>
                  {group.userRole}
                </span>
              </>
            )}

            {/* Last Activity */}
            {group.lastActivity && (
              <>
                <span>•</span>
                <span className="text-xs">
                  {new Date(group.lastActivity).toLocaleDateString()}
                </span>
              </>
            )}
          </div>

          {/* Tags (for discovery) */}
          {showJoinButton && group.tags && group.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {group.tags.slice(0, 3).map((tag, index) => (
                <span key={index} className="px-2 py-0.5 bg-primary/20 text-primary text-xs rounded-full">
                  {tag}
                </span>
              ))}
              {group.tags.length > 3 && (
                <span className="px-2 py-0.5 bg-white/10 text-slate-400 text-xs rounded-full">
                  +{group.tags.length - 3}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Action Button */}
        {showJoinButton ? (
          <button
            onClick={handleJoinClick}
            className="flex-shrink-0 px-4 py-2 bg-primary hover:bg-primary/80 text-white rounded-lg transition-colors font-medium flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-sm">
              {group.joinMethod === 'direct' ? 'login' : 'how_to_reg'}
            </span>
            {group.joinMethod === 'direct' ? 'Join Now' : 'Request to Join'}
          </button>
        ) : (
          <button 
            className="flex-shrink-0 h-10 w-10 flex items-center justify-center rounded-full text-white bg-primary hover:bg-primary/80 transition-colors"
            onClick={handleClick}
            aria-label="Open group"
          >
            <span className="material-symbols-outlined">arrow_forward</span>
          </button>
        )}
      </div>
    </GlassCard>
  )
}
