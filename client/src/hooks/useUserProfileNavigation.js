import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'

const HANDLE_REGEX = /^[a-z0-9_-]+$/
const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/

/**
 * Custom hook providing canonical profile navigation logic.
 * 
 * Rules:
 * 1. Missing target -> NO-OP (never navigates to /profile).
 * 2. Self user (matching currentUser handle/_id or 'self') -> /profile
 * 3. Valid handle (/^[a-z0-9_-]+$/) -> /@handle (supports 1 leading '@')
 * 4. Raw ObjectId (/^[0-9a-fA-F]{24}$/) -> /profile/:objectId (delegates to ProfileHandleResolver)
 * 5. Invalid handle (e.g. uppercase, multiple '@', special chars) -> NO-OP
 */
export function useUserProfileNavigation() {
  const navigate = useNavigate()
  const currentUser = useSelector((state) => state.auth?.user)

  const navigateToProfile = (target, options = {}) => {
    if (!target) return

    let rawHandle = typeof target === 'string' ? target : target?.handle
    let targetId = typeof target === 'object' ? (target?._id || target?.id) : target

    let cleanHandle = rawHandle
    if (typeof rawHandle === 'string' && rawHandle.startsWith('@')) {
      cleanHandle = rawHandle.slice(1)
      if (cleanHandle.startsWith('@')) {
        // Reject multiple leading '@' (e.g. @@alex_dev) -> NO-OP
        return
      }
    }

    // 1. Check Self User
    const isSelfByHandle = Boolean(cleanHandle && currentUser?.handle && cleanHandle === currentUser.handle)
    const isSelfById = Boolean(targetId && currentUser?._id && String(targetId) === String(currentUser._id))
    
    if (isSelfByHandle || isSelfById || target === 'self') {
      return navigate('/profile', options)
    }

    // 2. Check Canonical Handle Route
    if (cleanHandle && typeof cleanHandle === 'string' && HANDLE_REGEX.test(cleanHandle) && !OBJECT_ID_REGEX.test(cleanHandle)) {
      return navigate(`/@${cleanHandle}`, options)
    }

    // 3. Check Legacy ObjectId Route
    if (targetId && typeof targetId === 'string' && OBJECT_ID_REGEX.test(targetId)) {
      return navigate(`/profile/${targetId}`, options)
    }

    // 4. Invalid Target -> NO-OP
  }

  return { navigateToProfile }
}

export default useUserProfileNavigation
