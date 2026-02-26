import { useState, useEffect } from 'react'
import groupService from '../../services/groupService'
import Button from '../ui/Button'
import Input from '../ui/Input'
import GlassModal from '../ui/GlassModal'
import toast from 'react-hot-toast'

/**
 * GroupInviteModal Component
 * Generate and manage group invite links
 */
export default function GroupInviteModal({ groupId, onClose }) {
  const [invites, setInvites] = useState([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [showCreateForm, setShowCreateForm] = useState(false)

  // Create form state
  const [maxUses, setMaxUses] = useState(0)
  const [expiresIn, setExpiresIn] = useState(0)
  const [requireApproval, setRequireApproval] = useState(false)

  useEffect(() => {
    fetchInvites()
  }, [groupId])

  const fetchInvites = async () => {
    setLoading(true)
    try {
      const response = await groupService.getInvites(groupId)
      console.log('[GroupInviteModal] Invites response:', response)

      // Response is already unwrapped: { success: true, data: { invites: [...] } }
      if (response.data?.invites) {
        setInvites(response.data.invites)
      } else if (Array.isArray(response.data)) {
        setInvites(response.data)
      }
    } catch (error) {
      console.error('Error fetching invites:', error)
      toast.error('Failed to load invites')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateInvite = async () => {
    setCreating(true)
    try {
      const options = {
        maxUses: maxUses || undefined,
        requireApproval
      }

      if (expiresIn > 0) {
        const expiresAt = new Date()
        expiresAt.setHours(expiresAt.getHours() + expiresIn)
        options.expiresAt = expiresAt.toISOString()
      }

      const response = await groupService.createInvite(groupId, options)
      console.log('[GroupInviteModal] Create invite response:', response)

      // Response is already unwrapped: { success: true, data: <invite> }
      if (response.data) {
        toast.success('Invite created successfully')
        setShowCreateForm(false)
        setMaxUses(0)
        setExpiresIn(0)
        setRequireApproval(false)
        fetchInvites()
      }
    } catch (error) {
      console.error('Error creating invite:', error)
      toast.error('Failed to create invite')
    } finally {
      setCreating(false)
    }
  }

  const handleCopyLink = (code) => {
    const url = `${window.location.origin}/invite/${code}`
    navigator.clipboard.writeText(url)
    toast.success('Invite link copied to clipboard')
  }

  const handleRevokeInvite = async (inviteId) => {
    try {
      await groupService.revokeInvite(groupId, inviteId)
      toast.success('Invite revoked successfully')
      fetchInvites()
    } catch (error) {
      console.error('Error revoking invite:', error)
      toast.error('Failed to revoke invite')
    }
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'Never'
    const date = new Date(dateString)
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const isExpired = (invite) => {
    if (!invite.expiresAt) return false
    return new Date(invite.expiresAt) < new Date()
  }

  const isMaxUsesReached = (invite) => {
    if (!invite.maxUses) return false
    return invite.usesCount >= invite.maxUses
  }

  return (
    <GlassModal
      isOpen={true}
      onClose={onClose}
      title="Invite Links"
      size="lg"
    >
      <div className="flex flex-col h-[600px]">
        {/* Create Button */}
        {!showCreateForm && (
          <Button
            onClick={() => setShowCreateForm(true)}
            className="mb-4"
          >
            <span className="material-symbols-outlined mr-2">add</span>
            Create Invite Link
          </Button>
        )}

        {/* Create Form */}
        {showCreateForm && (
          <div className="mb-4 p-4 bg-white/5 border border-white/20 rounded-lg space-y-4">
            <div>
              <label className="block text-sm font-medium text-white mb-2">
                Max Uses (0 = unlimited)
              </label>
              <Input
                type="number"
                value={maxUses}
                onChange={(e) => setMaxUses(parseInt(e.target.value) || 0)}
                min={0}
                placeholder="0"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-white mb-2">
                Expires In
              </label>
              <select
                value={expiresIn}
                onChange={(e) => setExpiresIn(parseInt(e.target.value))}
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value={0}>Never</option>
                <option value={1}>1 hour</option>
                <option value={6}>6 hours</option>
                <option value={24}>24 hours</option>
                <option value={168}>7 days</option>
                <option value={720}>30 days</option>
              </select>
            </div>

            <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
              <div>
                <div className="text-white font-medium">Require Approval</div>
                <div className="text-sm text-slate-400">New members need approval to join</div>
              </div>
              <button
                onClick={() => setRequireApproval(!requireApproval)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  requireApproval ? 'bg-primary' : 'bg-slate-600'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    requireApproval ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex gap-3">
              <Button
                onClick={() => {
                  setShowCreateForm(false)
                  setMaxUses(0)
                  setExpiresIn(0)
                  setRequireApproval(false)
                }}
                variant="secondary"
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreateInvite}
                loading={creating}
                className="flex-1"
              >
                Create
              </Button>
            </div>
          </div>
        )}

        {/* Invites List */}
        <div className="flex-1 overflow-y-auto space-y-3">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
          ) : invites.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <span className="material-symbols-outlined text-6xl text-slate-600 mb-4">
                link_off
              </span>
              <p className="text-slate-400">No invite links yet</p>
              <p className="text-sm text-slate-500 mt-2">
                Create an invite link to share with others
              </p>
            </div>
          ) : (
            invites.map((invite) => {
              const expired = isExpired(invite)
              const maxReached = isMaxUsesReached(invite)
              const isInactive = !invite.isActive || expired || maxReached

              return (
                <div
                  key={invite._id}
                  className={`p-4 rounded-lg border ${
                    isInactive
                      ? 'bg-white/5 border-white/10 opacity-60'
                      : 'bg-white/5 border-white/20'
                  }`}
                >
                  {/* Invite Code */}
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex-1 min-w-0">
                      <div className="text-xs text-slate-400 mb-1">Invite Link</div>
                      <div className="flex items-center gap-2">
                        <code className="text-sm text-white font-mono truncate">
                          {window.location.origin}/invite/{invite.code}
                        </code>
                        {!isInactive && (
                          <button
                            onClick={() => handleCopyLink(invite.code)}
                            className="flex-shrink-0 p-1 rounded hover:bg-white/10 transition-colors"
                            title="Copy link"
                          >
                            <span className="material-symbols-outlined text-sm text-primary">
                              content_copy
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-3 mb-3">
                    <div>
                      <div className="text-xs text-slate-400">Uses</div>
                      <div className="text-white font-medium">
                        {invite.usesCount} {invite.maxUses ? `/ ${invite.maxUses}` : '/ ∞'}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-400">Expires</div>
                      <div className="text-white font-medium">
                        {formatDate(invite.expiresAt)}
                      </div>
                    </div>
                  </div>

                  {/* Status Badges */}
                  <div className="flex items-center gap-2 mb-3">
                    {invite.requireApproval && (
                      <span className="text-xs px-2 py-1 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
                        Requires Approval
                      </span>
                    )}
                    {expired && (
                      <span className="text-xs px-2 py-1 rounded-full bg-red-500/20 text-red-400 border border-red-500/30">
                        Expired
                      </span>
                    )}
                    {maxReached && (
                      <span className="text-xs px-2 py-1 rounded-full bg-orange-500/20 text-orange-400 border border-orange-500/30">
                        Max Uses Reached
                      </span>
                    )}
                    {!invite.isActive && !expired && !maxReached && (
                      <span className="text-xs px-2 py-1 rounded-full bg-gray-500/20 text-gray-400 border border-gray-500/30">
                        Revoked
                      </span>
                    )}
                    {invite.isActive && !expired && !maxReached && (
                      <span className="text-xs px-2 py-1 rounded-full bg-green-500/20 text-green-400 border border-green-500/30">
                        Active
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <div>
                      Created {formatDate(invite.createdAt)}
                    </div>
                    {invite.isActive && !expired && !maxReached && (
                      <button
                        onClick={() => handleRevokeInvite(invite._id)}
                        className="text-red-400 hover:text-red-300 transition-colors"
                      >
                        Revoke
                      </button>
                    )}
                  </div>

                  {/* QR Code (if available) */}
                  {invite.qrCode && !isInactive && (
                    <div className="mt-3 pt-3 border-t border-white/10">
                      <div className="text-xs text-slate-400 mb-2">QR Code</div>
                      <img
                        src={invite.qrCode}
                        alt="QR Code"
                        className="w-32 h-32 bg-white p-2 rounded"
                      />
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>
    </GlassModal>
  )
}
