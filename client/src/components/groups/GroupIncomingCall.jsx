import { useState, useEffect, useRef } from 'react'
import { getAvatarUrl } from '../../utils/avatarUtils'

/**
 * GroupIncomingCall Component
 * Full-screen incoming call notification for group voice/video calls.
 * Shown to all group members when someone initiates a call.
 */
export default function GroupIncomingCall({ call, onAccept, onDecline }) {
  const [elapsed, setElapsed] = useState(0)
  const audioRef = useRef(null)

  // Ringtone + ring timer
  useEffect(() => {
    // Try to play ringtone
    try {
      const audio = new Audio('/sounds/ringtone.mp3')
      audio.loop = true
      audio.play().catch(() => {}) // Ignore permission errors
      audioRef.current = audio
    } catch (_) {}

    // Elapsed timer so the ring eventually auto-dismisses after 30s
    const interval = setInterval(() => setElapsed(prev => prev + 1), 1000)

    return () => {
      clearInterval(interval)
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
    }
  }, [])

  // Auto-dismiss (missed call) after 30 seconds
  useEffect(() => {
    if (elapsed >= 30) {
      onDecline(call, 'timeout')
    }
  }, [elapsed, call, onDecline])

  const callerAvatar = call.callerAvatar
    ? (call.callerAvatar.startsWith('http') ? call.callerAvatar : getAvatarUrl(call.callerAvatar))
    : `https://ui-avatars.com/api/?name=${encodeURIComponent(call.callerName || 'User')}&background=667eea&color=fff&size=256`

  const isVideo = call.callType === 'video'

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="relative bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-3xl shadow-2xl p-8 max-w-sm w-full mx-4 border border-white/10 overflow-hidden">

        {/* Animated background rings */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-64 h-64 rounded-full border border-primary/20 animate-ping" style={{ animationDuration: '2s' }} />
          <div className="absolute w-48 h-48 rounded-full border border-primary/30 animate-ping" style={{ animationDuration: '1.5s', animationDelay: '0.3s' }} />
        </div>

        {/* Call type badge */}
        <div className="relative flex justify-center mb-5">
          <div className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium ${
            isVideo ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' : 'bg-green-500/20 text-green-300 border border-green-500/30'
          }`}>
            <span className="material-symbols-outlined text-base">
              {isVideo ? 'videocam' : 'call'}
            </span>
            Incoming {isVideo ? 'Video' : 'Voice'} Call
          </div>
        </div>

        {/* Caller avatar with pulsing ring */}
        <div className="relative flex justify-center mb-5">
          <div className="relative">
            <img
              src={callerAvatar}
              alt={call.callerName}
              className="w-28 h-28 rounded-full object-cover border-4 border-white/20 shadow-xl"
            />
            <div className="absolute inset-0 rounded-full border-4 border-primary animate-pulse" />
          </div>
        </div>

        {/* Caller info */}
        <div className="relative text-center mb-6">
          <p className="text-slate-400 text-sm mb-1">Group {isVideo ? 'Video' : 'Voice'} Call</p>
          <h2 className="text-2xl font-bold text-white">{call.callerName}</h2>
          <p className="text-slate-400 text-sm mt-1">is calling the group…</p>
        </div>

        {/* Action buttons */}
        <div className="relative flex items-center justify-center gap-8">
          {/* Decline */}
          <button
            onClick={() => onDecline(call, 'declined')}
            className="group flex flex-col items-center gap-2 transition-transform hover:scale-110"
          >
            <div className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-500 flex items-center justify-center shadow-lg transition-colors">
              <span className="material-symbols-outlined text-white text-3xl">call_end</span>
            </div>
            <span className="text-sm text-slate-400 group-hover:text-white transition-colors">Decline</span>
          </button>

          {/* Accept */}
          <button
            onClick={() => onAccept(call)}
            className="group flex flex-col items-center gap-2 transition-transform hover:scale-110"
          >
            <div className="w-16 h-16 rounded-full bg-green-600 hover:bg-green-500 flex items-center justify-center shadow-lg transition-colors animate-bounce">
              <span className="material-symbols-outlined text-white text-3xl">
                {isVideo ? 'videocam' : 'call'}
              </span>
            </div>
            <span className="text-sm text-slate-400 group-hover:text-white transition-colors">Accept</span>
          </button>
        </div>

        {/* Dismiss timer bar */}
        <div className="relative mt-6 h-1 bg-white/10 rounded-full overflow-hidden">
          <div
            className="h-full bg-primary/60 rounded-full transition-all"
            style={{ width: `${(elapsed / 30) * 100}%`, transitionDuration: '1s' }}
          />
        </div>
      </div>
    </div>
  )
}
