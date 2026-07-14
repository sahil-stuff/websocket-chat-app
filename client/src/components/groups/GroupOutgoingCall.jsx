import { useState, useEffect } from 'react'

/**
 * GroupOutgoingCall Component
 * Small floating overlay shown to the caller while waiting for members to accept.
 * Shows "Ringing…", member accept count, and a Cancel button.
 */
export default function GroupOutgoingCall({ groupName, callType, joinedCount = 0, onCancel }) {
  const [dots, setDots] = useState('.')

  // Animated dots for "Ringing..."
  useEffect(() => {
    const interval = setInterval(() => {
      setDots(prev => prev.length >= 3 ? '.' : prev + '.')
    }, 500)
    return () => clearInterval(interval)
  }, [])

  const isVideo = callType === 'video'

  return (
    <div className="fixed bottom-6 right-6 z-[90] animate-slideUp">
      <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-white/10 rounded-2xl shadow-2xl p-5 w-72">
        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
            isVideo ? 'bg-purple-500/20' : 'bg-green-500/20'
          }`}>
            <span className="material-symbols-outlined text-white">
              {isVideo ? 'videocam' : 'call'}
            </span>
          </div>
          <div>
            <p className="text-white font-semibold text-sm truncate">{groupName}</p>
            <p className={`text-xs ${isVideo ? 'text-purple-400' : 'text-green-400'}`}>
              {isVideo ? 'Video' : 'Voice'} Call
            </p>
          </div>
        </div>

        {/* Status */}
        <div className="flex items-center gap-2 mb-4">
          {/* Pulsing indicator */}
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <p className="text-slate-300 text-sm">
            Ringing members{dots}
          </p>
        </div>

        {/* Joined count */}
        {joinedCount > 0 && (
          <div className="flex items-center gap-2 mb-4 px-3 py-2 bg-green-500/10 rounded-lg border border-green-500/20">
            <span className="material-symbols-outlined text-green-400 text-base">group</span>
            <p className="text-green-300 text-xs">
              {joinedCount} member{joinedCount > 1 ? 's' : ''} joined
            </p>
          </div>
        )}

        {/* Cancel button */}
        <button
          onClick={onCancel}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 transition-colors text-white text-sm font-medium"
        >
          <span className="material-symbols-outlined text-base">call_end</span>
          Cancel Call
        </button>
      </div>
    </div>
  )
}
