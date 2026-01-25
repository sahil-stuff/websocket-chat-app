import { useNavigate } from 'react-router-dom'
import { getAvatarUrl, getFallbackAvatarUrl } from '../../utils/avatarUtils'

/**
 * UserProfile Component - SINGLE SOURCE OF TRUTH for displaying users
 * 
 * Use this component EVERYWHERE you need to show a user's name/avatar
 * This ensures consistency across the entire application
 * 
 * @param {Object} user - User object with name, handle, avatar
 * @param {string} size - 'xs' | 'sm' | 'md' | 'lg' | 'xl'
 * @param {boolean} showName - Show user's name (default: true)
 * @param {boolean} showHandle - Show @handle (default: false)
 * @param {boolean} clickable - Make it clickable to profile (default: true)
 * @param {boolean} showAvatar - Show avatar (default: true)
 * @param {string} nameClassName - Additional classes for name
 * @param {string} handleClassName - Additional classes for handle
 */
export default function UserProfile({
  user,
  size = 'md',
  showName = true,
  showHandle = false,
  clickable = true,
  showAvatar = true,
  nameClassName = '',
  handleClassName = '',
  onClick
}) {
  const navigate = useNavigate()

  // Handle null/undefined user
  if (!user) {
    return null
  }
  
  // Handle if user is a string (legacy data - just a handle or name)
  if (typeof user === 'string') {
    const legacyUser = {
      name: user,
      handle: user,
      avatar: null
    }
    user = legacyUser
  }
  
  // Ensure user has required fields
  if (typeof user !== 'object') {
    return null
  }

  // Size mappings
  const sizeClasses = {
    xs: 'w-6 h-6',
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16'
  }

  const textSizes = {
    xs: 'text-xs',
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
    xl: 'text-xl'
  }

  // Get avatar URL
  const avatarUrl = user.avatar || user.photo || getAvatarUrl(user) || getFallbackAvatarUrl(user)

  // Handle click
  const handleClick = (e) => {
    if (onClick) {
      onClick(e)
    } else if (clickable && user.handle) {
      e.stopPropagation()
      navigate(`/profile/${user.handle}`)
    }
  }

  return (
    <div 
      className={`flex items-center gap-2 ${clickable ? 'cursor-pointer' : ''}`}
      onClick={handleClick}
    >
      {/* Avatar */}
      {showAvatar && (
        <div
          className={`${sizeClasses[size]} rounded-full bg-cover bg-center flex-shrink-0 ${
            clickable ? 'hover:ring-2 hover:ring-blue-500 transition-all' : ''
          }`}
          style={{
            backgroundImage: `url(${avatarUrl})`
          }}
        />
      )}

      {/* Name and Handle */}
      {(showName || showHandle) && (
        <div className="flex flex-col min-w-0">
          {showName && (
            <span
              className={`font-semibold ${textSizes[size]} ${
                clickable ? 'hover:underline' : ''
              } ${nameClassName} truncate`}
            >
              {user.name || 'Unknown User'}
            </span>
          )}
          {showHandle && (
            <span
              className={`text-slate-500 dark:text-slate-400 ${
                size === 'xs' || size === 'sm' ? 'text-xs' : 'text-sm'
              } ${clickable ? 'hover:underline' : ''} ${handleClassName} truncate`}
            >
              @{user.handle || 'unknown'}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
