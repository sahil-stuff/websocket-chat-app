import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import api from '../../services/api'

const IS_OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/

export default function ProfileHandleResolver() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const { user: currentUser } = useSelector((state) => state.auth)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true

    async function resolveRoute() {
      // 1. Missing identifier (e.g. /social-profile) -> redirect to own canonical handle
      if (!userId) {
        const ownHandle = currentUser?.handle || currentUser?.username
        if (ownHandle) {
          navigate(`/@${ownHandle}`, { replace: true })
        } else {
          navigate('/', { replace: true })
        }
        return
      }

      const cleanIdentifier = userId.trim()

      // 2. Already starts with @ (e.g. /profile/@alex_dev)
      if (cleanIdentifier.startsWith('@')) {
        const handle = cleanIdentifier.slice(1)
        navigate(`/@${handle}`, { replace: true })
        return
      }

      // 3. Raw handle string (NOT a 24-character hex ObjectId) -> direct redirect without API call
      if (!IS_OBJECT_ID_REGEX.test(cleanIdentifier)) {
        navigate(`/@${cleanIdentifier}`, { replace: true })
        return
      }

      // 4. Hexadecimal 24-character ObjectId -> issue API lookup to discover canonical handle
      try {
        const response = await api.get(`/users/${cleanIdentifier}`)
        if (isMounted) {
          const userObj = response?.data?.user || response?.user || response?.data
          const resolvedHandle = userObj?.handle || cleanIdentifier
          navigate(`/@${resolvedHandle}`, { replace: true })
        }
      } catch (error) {
        console.error('Failed to resolve user handle for ObjectId:', error)
        if (isMounted) {
          // Fallback to navigating to @cleanIdentifier on API error
          navigate(`/@${cleanIdentifier}`, { replace: true })
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    resolveRoute()

    return () => {
      isMounted = false
    }
  }, [userId, currentUser, navigate])

  if (loading) {
    return (
      <div 
        data-testid="profile-resolver-loading"
        style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          minHeight: '60vh', 
          color: '#94a3b8' 
        }}
      >
        <span>Resolving profile...</span>
      </div>
    )
  }

  return null
}
