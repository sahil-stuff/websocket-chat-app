import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import voiceChannelService from '../../services/voiceChannelService'
import { getAvatarUrl, getFallbackAvatarUrl } from '../../utils/avatarUtils'

export default function InvitationsModal({ isOpen, onClose, onInvitationAccepted }) {
  const navigate = useNavigate()
  const [invitations, setInvitations] = useState([])
  const [loading, setLoading] = useState(true)
  const [processingId, setProcessingId] = useState(null)

  useEffect(() => {
    if (isOpen) {
      loadInvitations()
    }
  }, [isOpen])

  const loadInvitations = async () => {
    setLoading(true)
    try {
      const response = await voiceChannelService.getUserInvitations()
      if (response.success) {
        setInvitations(response.data.invitations || [])
      }
    } catch (error) {
      console.error('Failed to load invitations:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAccept = async (invitationId, channelId) => {
    setProcessingId(invitationId)
    try {
      const response = await voiceChannelService.acceptInvitation(invitationId)
      if (response.success) {
        // Remove from list
        setInvitations(prev => prev.filter(inv => inv._id !== invitationId))
        
        // Notify parent
        if (onInvitationAccepted) {
          onInvitationAccepted()
        }
        
        // Navigate to channel
        navigate(`/voice/${channelId}`)
        onClose()
      }
    } catch (error) {
      console.error('Failed to accept invitation:', error)
      alert(error.response?.data?.message || 'Failed to accept invitation')
    } finally {
      setProcessingId(null)
    }
  }

  const handleDecline = async (invitationId) => {
    setProcessingId(invitationId)
    try {
      const response = await voiceChannelService.declineInvitation(invitationId)
      if (response.success) {
        // Remove from list
        setInvitations(prev => prev.filter(inv => inv._id !== invitationId))
      }
    } catch (error) {
      console.error('Failed to decline invitation:', error)
      alert('Failed to decline invitation')
    } finally {
      setProcessingId(null)
    }
  }

  const getCategoryColor = (category) => {
    const colors = {
      Gaming: 'purple',
      Study: 'blue',
      Music: 'pink',
      Social: 'green',
      Work: 'orange',
      Other: 'slate'
    }
    return colors[category] || 'slate'
  }

  const getCategoryIcon = (category) => {
    const icons = {
      Gaming: 'sports_esports',
      Study: 'school',
      Music: 'music_note',
      Social: 'diversity_3',
      Work: 'business',
      Other: 'call'
    }
    return icons[category] || 'call'
  }

  const formatTimeAgo = (timestamp) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffMs = now - date
    const diffMinutes = Math.floor(diffMs / (1000 * 60))
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
    
    if (diffMinutes < 1) return 'just now'
    if (diffMinutes < 60) return `${diffMinutes}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    return date.toLocaleDateString()
  }

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-700">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span className="material-symbols-outlined text-blue-500">mail</span>
                Channel Invitations
              </h2>
              {invitations.length > 0 && (
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  You have {invitations.length} pending invitation{invitations.length !== 1 ? 's' : ''}
                </p>
              )}
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors"
            >
              <span className="material-symbols-outlined text-slate-600 dark:text-slate-400">close</span>
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {loading ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-blue-500/20 flex items-center justify-center">
                  <span className="material-symbols-outlined text-blue-500 text-2xl animate-spin">refresh</span>
                </div>
                <p className="text-slate-400">Loading invitations...</p>
              </div>
            ) : invitations.length > 0 ? (
              <div className="space-y-4">
                {invitations.map(invitation => {
                  const color = getCategoryColor(invitation.channel?.category)
                  const icon = getCategoryIcon(invitation.channel?.category)
                  const isProcessing = processingId === invitation._id

                  return (
                    <div
                      key={invitation._id}
                      className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4 border border-slate-200 dark:border-slate-600"
                    >
                      <div className="flex items-start gap-4">
                        {/* Inviter Avatar */}
                        <div
                          className="w-12 h-12 rounded-full bg-cover bg-center flex-shrink-0"
                          style={{ backgroundImage: `url(${getAvatarUrl(invitation.inviter) || getFallbackAvatarUrl(invitation.inviter)})` }}
                        />

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <p className="text-sm text-slate-600 dark:text-slate-400">
                                <span className="font-semibold text-slate-900 dark:text-white">
                                  {invitation.inviter?.name || invitation.inviter?.handle}
                                </span>
                                {' '}invited you to join
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                {formatTimeAgo(invitation.createdAt)}
                              </p>
                            </div>
                          </div>

                          {/* Channel Info */}
                          <div className="flex items-center gap-3 mb-3 p-3 bg-white dark:bg-slate-800 rounded-lg">
                            <div className={`w-10 h-10 rounded-lg bg-${color}-500/20 flex items-center justify-center flex-shrink-0`}>
                              <span className={`material-symbols-outlined text-${color}-500`}>{icon}</span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="font-semibold text-slate-900 dark:text-white truncate">
                                {invitation.channel?.name}
                              </h3>
                              <div className="flex items-center gap-2 mt-1">
                                <span className={`px-2 py-0.5 rounded-full bg-${color}-500/20 text-${color}-500 text-xs font-medium`}>
                                  {invitation.channel?.category}
                                </span>
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                  {invitation.channel?.memberCount || 0}/{invitation.channel?.maxParticipants} members
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleAccept(invitation._id, invitation.channel._id)}
                              disabled={isProcessing}
                              className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-slate-300 dark:disabled:bg-slate-600 text-white rounded-lg font-semibold transition-colors disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                              {isProcessing ? (
                                <>
                                  <span className="material-symbols-outlined animate-spin text-sm">refresh</span>
                                  Processing...
                                </>
                              ) : (
                                <>
                                  <span className="material-symbols-outlined text-sm">check</span>
                                  Accept
                                </>
                              )}
                            </button>
                            <button
                              onClick={() => handleDecline(invitation._id)}
                              disabled={isProcessing}
                              className="flex-1 px-4 py-2 bg-slate-200 dark:bg-slate-600 hover:bg-slate-300 dark:hover:bg-slate-500 disabled:bg-slate-100 dark:disabled:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg font-semibold transition-colors disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                              <span className="material-symbols-outlined text-sm">close</span>
                              Decline
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-500/20 flex items-center justify-center">
                  <span className="material-symbols-outlined text-slate-400 text-2xl">mail</span>
                </div>
                <p className="text-slate-400 mb-2">No pending invitations</p>
                <p className="text-sm text-slate-500">
                  When someone invites you to a channel, it will appear here
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
