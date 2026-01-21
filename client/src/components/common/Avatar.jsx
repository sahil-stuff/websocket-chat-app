import { useState } from 'react'

/**
 * Unified Avatar Component
 * Handles both 'photo' and 'avatar' field names with proper fallbacks
 */
const Avatar = ({ 
  user, 
  size = 'md', 
  className = '', 
  showOnlineStatus = false,
  onClick = null 
}) => {
  const [imageError, setImageError] = useState(false)
  
  // Size configurations
  const sizeClasses = {
    xs: 'w-6 h-6 text-xs',
    sm: 'w-8 h-8 text-sm', 
    md: 'w-10 h-10 text-base',
    lg: 'w-12 h-12 text-lg',
    xl: 'w-16 h-16 text-xl',
    '2xl': 'w-20 h-20 text-2xl',
    '3xl': 'w-24 h-24 text-3xl'
  }
  
  // Get avatar URL - handle both 'photo' and 'avatar' fields
  const getAvatarUrl = () => {
    if (!user) return null
    
    // Try different possible field names
    const avatarUrl = user.avatar || user.photo || user.profilePhoto || user.image
    
    if (!avatarUrl || imageError) return null
    
    // Handle relative URLs
    if (avatarUrl.startsWith('/')) {
      return `${import.meta.env.VITE_API_URL || 'http://localhost:4000'}${avatarUrl}`
    }
    
    return avatarUrl
  }
  
  // Get user initials for fallback
  const getInitials = () => {
    if (!user) return '?'
    
    const name = user.name || user.displayName || user.handle || 'User'
    const words = name.trim().split(' ')
    
    if (words.length >= 2) {
      return (words[0][0] + words[1][0]).toUpperCase()
    }
    
    return name[0]?.toUpperCase() || '?'
  }
  
  // Get background color based on user ID or handle
  const getBackgroundColor = () => {
    if (!user) return 'bg-slate-500'
    
    const id = user._id || user.id || user.handle || 'default'
    const colors = [
      'bg-red-500', 'bg-blue-500', 'bg-green-500', 'bg-yellow-500',
      'bg-purple-500', 'bg-pink-500', 'bg-indigo-500', 'bg-teal-500',
      'bg-orange-500', 'bg-cyan-500'
    ]
    
    // Simple hash function to get consistent color
    let hash = 0
    for (let i = 0; i < id.length; i++) {
      hash = id.charCodeAt(i) + ((hash << 5) - hash)
    }
    
    return colors[Math.abs(hash) % colors.length]
  }
  
  const avatarUrl = getAvatarUrl()
  const sizeClass = sizeClasses[size] || sizeClasses.md
  
  return (
    <div className={`relative ${className}`}>
      <div 
        className={`
          ${sizeClass} 
          rounded-full 
          flex 
          items-center 
          justify-center 
          overflow-hidden 
          ${onClick ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}
          ${!avatarUrl ? `${getBackgroundColor()} text-white font-semibold` : 'bg-slate-200 dark:bg-slate-700'}
        `}
        onClick={onClick}
      >
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={user?.name || user?.handle || 'User'}
            className="w-full h-full object-cover"
            onError={() => setImageError(true)}
            onLoad={() => setImageError(false)}
          />
        ) : (
          <span className="select-none">
            {getInitials()}
          </span>
        )}
      </div>
      
      {/* Online status indicator */}
      {showOnlineStatus && user?.isOnline && (
        <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white dark:border-slate-800 rounded-full"></div>
      )}
    </div>
  )
}

export default Avatar