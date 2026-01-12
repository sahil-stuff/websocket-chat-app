// Token validation utility
export const isTokenValid = (token) => {
  if (!token) return false
  
  try {
    // Decode JWT token (basic check)
    const parts = token.split('.')
    if (parts.length !== 3) return false
    
    // Decode payload
    const payload = JSON.parse(atob(parts[1]))
    
    // Check if token is expired
    if (payload.exp) {
      const currentTime = Math.floor(Date.now() / 1000)
      if (payload.exp < currentTime) {
        return false
      }
    }
    
    return true
  } catch (error) {
    console.error('Token validation error:', error)
    return false
  }
}

export const clearAuthData = () => {
  localStorage.removeItem('user')
  localStorage.removeItem('token')
}
