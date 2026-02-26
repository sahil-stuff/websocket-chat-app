import { useState } from 'react'
import PropTypes from 'prop-types'
import GlassModal from '../ui/GlassModal'
import Button from '../ui/Button'
import toast from 'react-hot-toast'

/**
 * MuteGroupModal Component
 * Modal for muting group notifications with time options
 */
export default function MuteGroupModal({ groupId, groupName, currentMuteStatus, onClose, onMute }) {
  const [selectedDuration, setSelectedDuration] = useState(3600) // Default 1 hour
  const [loading, setLoading] = useState(false)

  const muteOptions = [
    { label: '1 hour', value: 3600, icon: 'schedule' },
    { label: '6 hours', value: 21600, icon: 'schedule' },
    { label: '24 hours', value: 86400, icon: 'today' },
    { label: '1 week', value: 604800, icon: 'date_range' },
    { label: 'Forever', value: -1, icon: 'notifications_off' }
  ]

  const handleMute = async () => {
    setLoading(true)
    try {
      // Calculate mute until timestamp
      const mutedUntil = selectedDuration === -1
        ? new Date('2099-12-31') // Far future date for "forever"
        : new Date(Date.now() + selectedDuration * 1000)

      await onMute(mutedUntil)
      
      const durationLabel = muteOptions.find(opt => opt.value === selectedDuration)?.label
      toast.success(`${groupName} muted for ${durationLabel}`)
      onClose()
    } catch (error) {
      console.error('Error muting group:', error)
      toast.error('Failed to mute group')
    } finally {
      setLoading(false)
    }
  }

  const handleUnmute = async () => {
    setLoading(true)
    try {
      await onMute(null) // null means unmute
      toast.success(`${groupName} unmuted`)
      onClose()
    } catch (error) {
      console.error('Error unmuting group:', error)
      toast.error('Failed to unmute group')
    } finally {
      setLoading(false)
    }
  }

  return (
    <GlassModal
      isOpen={true}
      onClose={onClose}
      title={currentMuteStatus ? 'Unmute Group' : 'Mute Notifications'}
      size="sm"
    >
      <div className="space-y-4">
        {currentMuteStatus ? (
          <>
            {/* Currently Muted */}
            <div className="text-center py-4">
              <span className="material-symbols-outlined text-6xl text-orange-400 mb-3 block">
                notifications_off
              </span>
              <p className="text-white font-medium mb-2">{groupName}</p>
              <p className="text-slate-400 text-sm">
                Notifications are currently muted
              </p>
              {currentMuteStatus !== 'forever' && (
                <p className="text-slate-500 text-xs mt-1">
                  Until {new Date(currentMuteStatus).toLocaleString()}
                </p>
              )}
            </div>

            {/* Unmute Button */}
            <div className="flex gap-3">
              <Button
                onClick={onClose}
                variant="secondary"
                className="flex-1"
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                onClick={handleUnmute}
                className="flex-1"
                loading={loading}
                leftIcon={() => <span className="material-symbols-outlined">notifications_active</span>}
              >
                Unmute
              </Button>
            </div>
          </>
        ) : (
          <>
            {/* Mute Options */}
            <div className="space-y-2">
              <p className="text-slate-300 text-sm mb-3">
                Mute notifications from {groupName} for:
              </p>
              
              {muteOptions.map(option => (
                <button
                  key={option.value}
                  onClick={() => setSelectedDuration(option.value)}
                  className={`
                    w-full flex items-center gap-3 p-3 rounded-lg
                    transition-all text-left
                    ${selectedDuration === option.value
                      ? 'bg-primary/20 border-2 border-primary'
                      : 'bg-white/5 hover:bg-white/10 border-2 border-transparent'
                    }
                  `}
                >
                  <span className={`material-symbols-outlined ${
                    selectedDuration === option.value ? 'text-primary' : 'text-slate-400'
                  }`}>
                    {option.icon}
                  </span>
                  <span className="text-white font-medium flex-1">
                    {option.label}
                  </span>
                  {selectedDuration === option.value && (
                    <span className="material-symbols-outlined text-primary">
                      check_circle
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Info */}
            <div className="flex items-start gap-2 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
              <span className="material-symbols-outlined text-blue-400 text-sm mt-0.5">
                info
              </span>
              <p className="text-blue-300 text-xs">
                You'll still receive messages, but won't get notifications
              </p>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <Button
                onClick={onClose}
                variant="secondary"
                className="flex-1"
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                onClick={handleMute}
                className="flex-1"
                loading={loading}
                leftIcon={() => <span className="material-symbols-outlined">notifications_off</span>}
              >
                Mute
              </Button>
            </div>
          </>
        )}
      </div>
    </GlassModal>
  )
}

MuteGroupModal.propTypes = {
  groupId: PropTypes.string.isRequired,
  groupName: PropTypes.string.isRequired,
  currentMuteStatus: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
  onClose: PropTypes.func.isRequired,
  onMute: PropTypes.func.isRequired
}
