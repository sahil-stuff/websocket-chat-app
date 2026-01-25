/**
 * Avatar Utilities
 * Helper functions for handling avatar URLs consistently across the app
 */

// Get base URL without /api suffix for static files
const getBaseURL = () => {
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'
  // Remove /api suffix if present
  return apiUrl.replace(/\/api$/, '')
}

/**
 * Get the full avatar URL from a user object or avatar path
 * 
 * @param {Object|String} userOrPath - User object with avatar field or direct avatar path
 * @returns {String|null} - Full avatar URL or null if no avatar
 */
export const getAvatarUrl = (userOrPath) => {
  if (!userOrPath) return null;
  
  // If it's a user object, extract the avatar path
  let avatarPath = typeof userOrPath === 'string' 
    ? userOrPath 
    : userOrPath.avatar || userOrPath.photo || userOrPath.profilePhoto || userOrPath.image
  
  if (!avatarPath) return null;
  
  // If it's already a full URL, return as is
  if (avatarPath.startsWith('http://') || avatarPath.startsWith('https://')) {
    return avatarPath;
  }
  
  // Remove 'public/' prefix if present
  // e.g., 'public/avatars/women/woman11.jpg' -> 'avatars/women/woman11.jpg'
  if (avatarPath.startsWith('public/')) {
    avatarPath = avatarPath.substring(7); // Remove 'public/'
  }
  
  // Ensure path starts with /
  if (!avatarPath.startsWith('/')) {
    avatarPath = '/' + avatarPath;
  }
  
  // Return full URL using base URL (without /api)
  return `${getBaseURL()}${avatarPath}`;
}

/**
 * Get user initials for fallback avatar
 * @param {Object} user - User object with name/handle
 * @returns {String} - User initials (e.g., "JB")
 */
export const getUserInitials = (user) => {
  if (!user) return '?'
  
  // Handle if user is a string (legacy data)
  if (typeof user === 'string') {
    const words = user.trim().split(' ')
    if (words.length >= 2) {
      return (words[0][0] + words[1][0]).toUpperCase()
    }
    return user[0]?.toUpperCase() || '?'
  }
  
  // Handle user object
  const name = user.name || user.displayName || user.handle || 'User'
  
  // Ensure name is a string
  if (typeof name !== 'string') return '?'
  
  const words = name.trim().split(' ')
  
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase()
  }
  
  return name[0]?.toUpperCase() || '?'
}

/**
 * Get fallback avatar URL (ui-avatars.com)
 * @param {Object} user - User object
 * @returns {String} - Fallback avatar URL
 */
export const getFallbackAvatarUrl = (user) => {
  // Handle if user is a string (legacy data)
  if (typeof user === 'string') {
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(user)}&size=128&background=random`
  }
  
  const name = user?.name || user?.handle || 'User'
  
  // Ensure name is a string
  const displayName = typeof name === 'string' ? name : 'User'
  
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&size=128&background=random`
}

/**
 * Get avatar URL with fallback
 * Returns the user's avatar if available, otherwise returns a generated avatar
 * @param {Object} user - User object
 * @returns {String} - Avatar URL (user's avatar or fallback)
 */
export const getAvatarUrlWithFallback = (user) => {
  const avatarUrl = getAvatarUrl(user)
  return avatarUrl || getFallbackAvatarUrl(user)
}
