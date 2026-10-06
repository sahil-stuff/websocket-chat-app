import React from 'react'
import Avatar from './Avatar'
import { useUserProfileNavigation } from '../../hooks/useUserProfileNavigation'

const HANDLE_REGEX = /^[a-z0-9_-]+$/
const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/

/**
 * Universal UserIdentity Primitive Component
 *
 * Props:
 * - user: User object ({ _id, id, handle, name, avatar, photo, isOnline })
 * - userId: Standalone MongoDB ObjectId string
 * - handle: Standalone public handle string
 * - name: Display name override
 * - avatar: Avatar URL override
 * - size: Avatar/Text size ('sm', 'md', 'lg') - default 'md'
 * - showAvatar: Show avatar element - default true
 * - showName: Show display name text - default true
 * - showHandle: Show @handle subtitle text - default false
 * - showOnlineStatus: Show green online dot - default false
 * - clickable: Enable pointer cursor, focus, and click actions - default true
 * - disableNavigation: Execute custom onClick without auto-navigating to profile - default false
 * - onClick: Custom click callback function
 * - className: Additional CSS container classes
 */
export const UserIdentity = ({
  user = null,
  userId = null,
  handle = null,
  name = null,
  avatar = null,
  size = 'md',
  showAvatar = true,
  showName = true,
  showHandle = false,
  showOnlineStatus = false,
  clickable = true,
  disableNavigation = false,
  onClick = null,
  className = ''
}) => {
  const { navigateToProfile } = useUserProfileNavigation()

  // 1. Build resolved identity fields
  const effectiveUserId = user?._id || user?.id || userId
  
  let rawHandle = user?.handle || handle
  let cleanHandle = rawHandle
  let isMultipleAt = false

  if (typeof rawHandle === 'string' && rawHandle.startsWith('@')) {
    cleanHandle = rawHandle.slice(1)
    if (cleanHandle.startsWith('@')) {
      isMultipleAt = true
    }
  }

  const isValidHandle = Boolean(
    cleanHandle && 
    typeof cleanHandle === 'string' && 
    !isMultipleAt && 
    HANDLE_REGEX.test(cleanHandle) && 
    !OBJECT_ID_REGEX.test(cleanHandle)
  )

  const isValidObjectId = Boolean(
    effectiveUserId && 
    typeof effectiveUserId === 'string' && 
    OBJECT_ID_REGEX.test(effectiveUserId)
  )

  const effectiveName = name || user?.name || (isValidHandle ? cleanHandle : 'User')
  const effectiveAvatar = avatar || user?.avatar || user?.photo

  const effectiveUser = {
    ...user,
    _id: effectiveUserId,
    handle: isValidHandle ? cleanHandle : user?.handle,
    name: effectiveName,
    avatar: effectiveAvatar,
    isOnline: user?.isOnline || false
  }

  // Determine if a valid navigation target exists
  const navigationTarget = isValidHandle ? cleanHandle : (isValidObjectId ? effectiveUserId : (user || null))
  const hasValidTarget = Boolean(isValidHandle || isValidObjectId || user)

  // 2. Click and Keyboard Handlers
  const handleClick = (e) => {
    if (!clickable) return

    if (onClick) {
      onClick(e)
    }

    if (!disableNavigation && !e.defaultPrevented && hasValidTarget) {
      navigateToProfile(navigationTarget)
    }
  }

  const handleKeyDown = (e) => {
    if (!clickable) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      handleClick(e)
    }
  }

  // Size mapping
  const textSizeMap = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base'
  }

  const handleSizeMap = {
    sm: 'text-[10px]',
    md: 'text-xs',
    lg: 'text-sm'
  }

  return (
    <div
      className={`inline-flex items-center gap-2 ${
        clickable && hasValidTarget ? 'cursor-pointer hover:opacity-90 transition-opacity' : ''
      } ${className}`}
      role={clickable && hasValidTarget ? 'button' : undefined}
      tabIndex={clickable && hasValidTarget ? 0 : undefined}
      onClick={clickable ? handleClick : undefined}
      onKeyDown={clickable ? handleKeyDown : undefined}
    >
      {/* Avatar */}
      {showAvatar && (
        <Avatar
          user={effectiveUser}
          size={size}
          showOnlineStatus={showOnlineStatus}
        />
      )}

      {/* Name and Handle */}
      {(showName || (showHandle && isValidHandle)) && (
        <div className="flex flex-col min-w-0">
          {showName && (
            <span className={`font-medium text-slate-900 dark:text-white truncate ${textSizeMap[size] || textSizeMap.md}`}>
              {effectiveName}
            </span>
          )}
          {showHandle && isValidHandle && (
            <span className={`text-slate-500 dark:text-slate-400 truncate ${handleSizeMap[size] || handleSizeMap.md}`}>
              @{cleanHandle}
            </span>
          )}
        </div>
      )}
    </div>
  )
}

export default UserIdentity
