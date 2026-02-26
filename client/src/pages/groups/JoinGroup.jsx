import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import groupService from '../../services/groupService'
import Button from '../../components/ui/Button'
import { getAvatarUrl } from '../../utils/avatarUtils'
import toast from 'react-hot-toast'

/**
 * JoinGroup Page
 * Join a group via invite link
 */
export default function JoinGroup() {
  const { code } = useParams()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [joining, setJoining] = useState(false)
  const [inviteData, setInviteData] = useState(null)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (code) {
      validateInvite()
    }
  }, [code])

  const validateInvite = async () => {
    setLoading(true)
    setError(null)

    try {
      const response = await groupService.validateInvite(code)

      if (response.data?.success && response.data.data?.isValid) {
        setInviteData(response.data.data)
      } else {
        setError('This invite link is invalid or has expired')
      }
    } catch (error) {
      console.error('Error validating invite:', error)
      setError(error.response?.data?.error?.message || 'Invalid invite link')
    } finally {
      setLoading(false)
    }
  }

  const handleJoin = async () => {
    setJoining(true)

    try {
      const response = await groupService.joinViaInvite(code)

      if (response.data?.success) {
        const groupId = response.data.data?.group?._id || inviteData.group._id

        if (inviteData.requireApproval) {
          toast.success('Join request sent! Waiting for approval.')
          navigate('/groups')
        } else {
          toast.success('Successfully joined the group!')
          navigate(`/groups/${groupId}`)
        }
      }
    } catch (error) {
      console.error('Error joining group:', error)
      const errorMessage = error.response?.data?.error?.message || 'Failed to join group'
      toast.error(errorMessage)
      setError(errorMessage)
    } finally {
      setJoining(false)
    }
  }

  const handleRequestJoin = async () => {
    if (!message.trim()) {
      toast.error('Please enter a message')
      return
    }

    setJoining(true)

    try {
      const groupId = inviteData.group._id
      await groupService.createJoinRequest(groupId, message.trim())

      toast.success('Join request sent! Waiting for approval.')
      navigate('/groups')
    } catch (error) {
      console.error('Error requesting to join:', error)
      toast.error('Failed to send join request')
    } finally {
      setJoining(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background-dark flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-slate-400">Validating invite...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background-dark flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <div className="bg-white/5 backdrop-blur-lg border border-white/20 rounded-2xl p-8 text-center">
            <span className="material-symbols-outlined text-6xl text-red-400 mb-4 block">
              error
            </span>
            <h2 className="text-2xl font-bold text-white mb-2">Invalid Invite</h2>
            <p className="text-slate-400 mb-6">{error}</p>
            <Button
              onClick={() => navigate('/groups')}
              className="w-full"
            >
              Go to Groups
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (!inviteData) {
    return null
  }

  const { group, requireApproval } = inviteData

  return (
    <div className="min-h-screen bg-background-dark flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="bg-white/5 backdrop-blur-lg border border-white/20 rounded-2xl p-8">
          {/* Group Info */}
          <div className="text-center mb-6">
            <img
              src={group.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(group.name)}&background=667eea&color=fff&size=128`}
              alt={group.name}
              className="w-24 h-24 rounded-full mx-auto mb-4 border-4 border-white/20 object-cover"
            />
            <h2 className="text-2xl font-bold text-white mb-2">{group.name}</h2>
            {group.description && (
              <p className="text-slate-400 mb-4">{group.description}</p>
            )}
            <div className="flex items-center justify-center gap-4 text-sm text-slate-400">
              <div className="flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">group</span>
                <span>{group.memberCount} members</span>
              </div>
              {group.type && (
                <div className="flex items-center gap-1">
                  <span className={`w-2 h-2 rounded-full ${
                    group.type === 'public' ? 'bg-green-500' : 'bg-blue-500'
                  }`}></span>
                  <span className="capitalize">{group.type}</span>
                </div>
              )}
            </div>
          </div>

          {/* Join Method */}
          {requireApproval ? (
            <div className="space-y-4">
              <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-blue-400">info</span>
                  <div>
                    <div className="text-white font-medium mb-1">Approval Required</div>
                    <div className="text-sm text-slate-400">
                      Your request to join will be reviewed by the group admins.
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-white mb-2">
                  Message to Admins (Optional)
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Why do you want to join this group?"
                  rows={4}
                  maxLength={500}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                />
                <div className="text-xs text-slate-400 mt-1 text-right">
                  {message.length}/500
                </div>
              </div>

              <Button
                onClick={handleRequestJoin}
                loading={joining}
                className="w-full"
              >
                <span className="material-symbols-outlined mr-2">send</span>
                Request to Join
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-green-400">check_circle</span>
                  <div>
                    <div className="text-white font-medium mb-1">Direct Join</div>
                    <div className="text-sm text-slate-400">
                      You can join this group immediately.
                    </div>
                  </div>
                </div>
              </div>

              <Button
                onClick={handleJoin}
                loading={joining}
                className="w-full"
              >
                <span className="material-symbols-outlined mr-2">group_add</span>
                Join Group
              </Button>
            </div>
          )}

          {/* Cancel */}
          <Button
            onClick={() => navigate('/groups')}
            variant="secondary"
            className="w-full mt-3"
          >
            Cancel
          </Button>
        </div>
      </div>
    </div>
  )
}
