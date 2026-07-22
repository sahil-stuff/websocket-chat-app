import { useState, useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import GlassModal from '../ui/GlassModal'
import Button from '../ui/Button'
import { getAvatarUrl } from '../../utils/avatarUtils'
import socketService from '../../services/socketService'
import toast from 'react-hot-toast'

/**
 * GroupCallModal Component
 * Handles group voice and video calls with WebRTC
 */
export default function GroupCallModal({
  groupId,
  groupName,
  callType, // 'voice' or 'video'
  callId,   // assigned by backend when call was initiated
  members = [],
  currentUser,
  onClose
}) {
  const [callStatus, setCallStatus] = useState('waiting') // waiting, active, ended, error
  const [participants, setParticipants] = useState([])
  const [isMuted, setIsMuted] = useState(false)
  const [isVideoOff, setIsVideoOff] = useState(callType === 'voice')
  const [callDuration, setCallDuration] = useState(0)
  const [localStream, setLocalStream] = useState(null)
  const [remoteStreams, setRemoteStreams] = useState({})
  
  const localVideoRef = useRef(null)
  const peerConnectionsRef = useRef(new Map())
  const callStartTimeRef = useRef(null)
  const durationIntervalRef = useRef(null)
  const callListenersCleanupRef = useRef(null)

  // Wire localStream to the video element whenever it changes
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream
    }
  }, [localStream])

  // Initialize call
  useEffect(() => {
    initializeCall()
    
    return () => {
      cleanupCall()
    }
  }, [])

  // Transition to active when the first participant joins
  useEffect(() => {
    if (callStatus === 'waiting' && participants.length > 0) {
      setCallStatus('active')
      toast.success(`${callType === 'video' ? 'Video' : 'Voice'} call started`)
    }
  }, [callStatus, participants.length, callType])

  // Start/stop duration timer — independent from participant changes
  useEffect(() => {
    if (callStatus !== 'active') return
    if (durationIntervalRef.current) return // already running
    callStartTimeRef.current = Date.now()
    durationIntervalRef.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - callStartTimeRef.current) / 1000)
      setCallDuration(elapsed)
    }, 1000)
    return () => {
      clearInterval(durationIntervalRef.current)
      durationIntervalRef.current = null
    }
  }, [callStatus])

  const initializeCall = async () => {
    try {
      // Get user media
      const constraints = {
        audio: true,
        video: callType === 'video' ? {
          width: { ideal: 1280 },
          height: { ideal: 720 }
        } : false
      }

      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      setLocalStream(stream)

      // Display local video — will also be applied via the useEffect below
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream
      }

      // Persist call state so page refresh can rejoin
      sessionStorage.setItem('activeGroupCall', JSON.stringify({ callId, groupId, callType }))

      // Set up WebSocket listeners FIRST to avoid race condition with backend response
      callListenersCleanupRef.current = setupCallListeners(stream)

      // Join call room (backend will send roster + notify others)
      socketService.emit('group:call:join', {
        groupId,
        callId,
        callType,
      })

    } catch (error) {
      console.error('Error initializing call:', error)
      toast.error('Failed to access camera/microphone: ' + error.message)
      setCallStatus('error')
    }
  }

  const setupCallListeners = (stream) => {
    // Helper to create WebRTC peer connection
    const createPeerConnection = (remoteUserId) => {
      const pc = new RTCPeerConnection({
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' }
        ]
      })
      
      if (stream) {
        stream.getTracks().forEach(track => pc.addTrack(track, stream))
      }
      
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socketService.emit('group:call:ice-candidate', { groupId, to: remoteUserId, candidate: event.candidate })
        }
      }
      
      pc.ontrack = (event) => {
        setRemoteStreams(prev => {
          const stream = prev[remoteUserId] || new MediaStream();
          if (!stream.getTracks().includes(event.track)) {
             // Create a new stream to force React/DOM to detect the change and re-assign srcObject
             const newStream = new MediaStream([...stream.getTracks(), event.track]);
             return { ...prev, [remoteUserId]: newStream };
          }
          return prev;
        })
      }
      
      peerConnectionsRef.current.set(remoteUserId, pc)
      return pc
    }

    // User joined call
    const onUserJoined = (e) => {
      const data = e.detail
      if (data.groupId !== groupId) return
      setParticipants(prev => {
        if (prev.find(p => p.userId === data.userId)) return prev
        return [...prev, {
          userId: data.userId,
          userName: data.userName,
          isMuted: false,
          isVideoOff: false
        }]
      })
      // When a NEW user joins, they will send us an offer. We just wait for it.
    }

    // User left call
    const onUserLeft = (e) => {
      const data = e.detail
      if (data.groupId !== groupId) return
      setParticipants(prev => prev.filter(p => p.userId !== data.userId))
      toast(`${data.userName} left the call`, { icon: '👋' })
      const pc = peerConnectionsRef.current.get(data.userId)
      if (pc) { pc.close(); peerConnectionsRef.current.delete(data.userId) }
      setRemoteStreams(prev => {
        const copy = { ...prev }
        delete copy[data.userId]
        return copy
      })
    }

    // Audio toggled
    const onAudioToggled = (e) => {
      const data = e.detail
      if (data.groupId !== groupId) return
      setParticipants(prev => prev.map(p =>
        p.userId === data.userId ? { ...p, isMuted: !data.enabled } : p
      ))
    }

    // Video toggled
    const onVideoToggled = (e) => {
      const data = e.detail
      if (data.groupId !== groupId) return
      setParticipants(prev => prev.map(p =>
        p.userId === data.userId ? { ...p, isVideoOff: !data.enabled } : p
      ))
    }

    // Call ended by owner
    const onCallEnded = (e) => {
      const data = e.detail
      if (data.groupId !== groupId) return
      setCallStatus('ended')
      toast('Call ended')
      setTimeout(() => onClose(), 2000)
    }

    // Roster received on join/rejoin — populate all current participants
    const onParticipants = async (e) => {
      const data = e.detail
      if (data.groupId !== groupId) return
      console.log('[GroupCallModal] 👥 Received participants:', data.participants)
      setParticipants(
        (data.participants || []).map(p => ({
          userId: p.userId,
          userName: p.userName,
          isMuted: false,
          isVideoOff: false
        }))
      )
      
      // We are the new joiner. Initiate offer to all existing participants.
      for (const p of (data.participants || [])) {
         console.log(`[GroupCallModal] 📤 Creating offer for ${p.userName} (${p.userId})`)
         const pc = createPeerConnection(p.userId)
         const offer = await pc.createOffer()
         await pc.setLocalDescription(offer)
         socketService.emit('group:call:offer', {
            groupId,
            to: p.userId,
            offer
         })
      }
    }

    const onOffer = async (e) => {
      const { groupId: gId, offer, from } = e.detail
      if (gId !== groupId) return
      console.log(`[GroupCallModal] 📥 Received offer from ${from}`)
      const pc = createPeerConnection(from)
      await pc.setRemoteDescription(new RTCSessionDescription(offer))
      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)
      console.log(`[GroupCallModal] 📤 Sending answer to ${from}`)
      socketService.emit('group:call:answer', {
        groupId,
        to: from,
        answer
      })
    }

    const onAnswer = async (e) => {
      const { groupId: gId, answer, from } = e.detail
      if (gId !== groupId) return
      console.log(`[GroupCallModal] 📥 Received answer from ${from}`)
      const pc = peerConnectionsRef.current.get(from)
      if (pc) {
        await pc.setRemoteDescription(new RTCSessionDescription(answer))
      } else {
        console.warn(`[GroupCallModal] ⚠️ No PC found for answer from ${from}`)
      }
    }

    const onIceCandidate = async (e) => {
      const { groupId: gId, candidate, from } = e.detail
      if (gId !== groupId) return
      const pc = peerConnectionsRef.current.get(from)
      if (pc) {
        await pc.addIceCandidate(new RTCIceCandidate(candidate))
      }
    }

    window.addEventListener('group:call:user-joined', onUserJoined)
    window.addEventListener('group:call:user-left', onUserLeft)
    window.addEventListener('group:call:audio-toggled', onAudioToggled)
    window.addEventListener('group:call:video-toggled', onVideoToggled)
    window.addEventListener('group:call:ended', onCallEnded)
    window.addEventListener('group:call:participants', onParticipants)
    window.addEventListener('group:call:offer', onOffer)
    window.addEventListener('group:call:answer', onAnswer)
    window.addEventListener('group:call:ice-candidate', onIceCandidate)

    // Return cleanup
    return () => {
      window.removeEventListener('group:call:user-joined', onUserJoined)
      window.removeEventListener('group:call:user-left', onUserLeft)
      window.removeEventListener('group:call:audio-toggled', onAudioToggled)
      window.removeEventListener('group:call:video-toggled', onVideoToggled)
      window.removeEventListener('group:call:ended', onCallEnded)
      window.removeEventListener('group:call:participants', onParticipants)
      window.removeEventListener('group:call:offer', onOffer)
      window.removeEventListener('group:call:answer', onAnswer)
      window.removeEventListener('group:call:ice-candidate', onIceCandidate)
    }
  }

  const toggleMute = () => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0]
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled
        setIsMuted(!audioTrack.enabled)
        
        // Notify others
        socketService.emit('group:call:toggle-audio', {
          groupId,
          enabled: audioTrack.enabled
        })
      }
    }
  }

  const toggleVideo = () => {
    if (localStream && callType === 'video') {
      const videoTrack = localStream.getVideoTracks()[0]
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled
        setIsVideoOff(!videoTrack.enabled)
        
        // Notify others
        socketService.emit('group:call:toggle-video', {
          groupId,
          enabled: videoTrack.enabled
        })
      }
    }
  }

  const cleanupCall = () => {
    // Clear persisted call state on intentional cleanup
    sessionStorage.removeItem('activeGroupCall')

    // Stop local stream
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop())
    }

    // Close all peer connections
    peerConnectionsRef.current.forEach(pc => pc.close())
    peerConnectionsRef.current.clear()

    // Leave call room
    socketService.emit('group:call:leave', { groupId, callId })

    // Clean up window event listeners
    if (callListenersCleanupRef.current) {
      callListenersCleanupRef.current()
      callListenersCleanupRef.current = null
    }
  }

  const endCall = () => {
    if (callStatus === 'ended') return
    cleanupCall()
    setCallStatus('ended')
    onClose()
  }

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const getUserAvatar = (userId) => {
    const member = members.find(m => m.user?._id === userId)
    if (!member?.user) return null
    
    if (member.user.avatar) {
      return member.user.avatar.startsWith('http')
        ? member.user.avatar
        : getAvatarUrl(member.user.avatar)
    }
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(member.user.name || 'User')}&background=667eea&color=fff&size=128`
  }

  return (
    <GlassModal
      isOpen={true}
      onClose={endCall}
      title={`${groupName} - ${callType === 'video' ? 'Video' : 'Voice'} Call`}
      size="xl"
    >
      <div className="space-y-4">
        {/* Call Status */}
        <div className="text-center">
          <div className="text-2xl font-bold text-white mb-2">
            {(callStatus === 'connecting' || callStatus === 'waiting') && 'Waiting for others...'}
            {callStatus === 'active' && formatDuration(callDuration)}
            {callStatus === 'error' && 'Media Access Failed'}
            {callStatus === 'ended' && 'Call Ended'}
          </div>
          <div className="text-sm text-slate-400">
            {callStatus === 'error' ? 'Please grant camera/microphone permissions.' : `${participants.length + 1} participant${participants.length !== 0 ? 's' : ''}`}
          </div>
        </div>

        {/* Video Grid */}
        {callType === 'video' && (
          <div className="grid grid-cols-2 gap-4 min-h-[400px]">
            {/* Local Video */}
            <div className="relative bg-black rounded-lg overflow-hidden">
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className="w-full h-full object-cover"
              />
              {isVideoOff && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-800">
                  <div className="text-center">
                    <img
                      src={getAvatarUrl(currentUser.avatar)}
                      alt={currentUser.name}
                      className="w-24 h-24 rounded-full mx-auto mb-2 border-4 border-white/20"
                    />
                    <div className="text-white font-medium">{currentUser.name} (You)</div>
                  </div>
                </div>
              )}
              <div className="absolute bottom-2 left-2 bg-black/50 px-2 py-1 rounded text-white text-sm">
                You {isMuted && '(Muted)'}
              </div>
            </div>

            {/* Remote Videos */}
            {participants.map(participant => (
              <div key={participant.userId} className="relative bg-black rounded-lg overflow-hidden">
                {participant.isVideoOff ? (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-800">
                    <div className="text-center">
                      <img
                        src={getUserAvatar(participant.userId)}
                        alt={participant.userName}
                        className="w-24 h-24 rounded-full mx-auto mb-2 border-4 border-white/20"
                      />
                      <div className="text-white font-medium">{participant.userName}</div>
                    </div>
                  </div>
                ) : (
                  <video
                    autoPlay
                    playsInline
                    ref={el => {
                      if (el && remoteStreams[participant.userId]) {
                        if (el.srcObject !== remoteStreams[participant.userId]) {
                          el.srcObject = remoteStreams[participant.userId];
                        }
                      }
                    }}
                    className="w-full h-full object-cover"
                  />
                )}
                <div className="absolute bottom-2 left-2 bg-black/50 px-2 py-1 rounded text-white text-sm">
                  {participant.userName} {participant.isMuted && '(Muted)'}
                </div>
                {/* Audio for video call participants */}
                <audio
                  autoPlay
                  ref={el => {
                    if (el && remoteStreams[participant.userId]) {
                      if (el.srcObject !== remoteStreams[participant.userId]) {
                        el.srcObject = remoteStreams[participant.userId];
                      }
                    }
                  }}
                />
              </div>
            ))}
          </div>
        )}

        {/* Voice Call Participants */}
        {callType === 'voice' && (
          <div className="grid grid-cols-3 gap-4 py-8">
            {/* Local User */}
            <div className="flex flex-col items-center">
              <div className="relative">
                <img
                  src={getAvatarUrl(currentUser.avatar)}
                  alt={currentUser.name}
                  className="w-20 h-20 rounded-full border-4 border-primary"
                />
                {isMuted && (
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                    <span className="material-symbols-outlined text-white text-sm">
                      mic_off
                    </span>
                  </div>
                )}
              </div>
              <div className="text-white font-medium mt-2">You</div>
            </div>

            {/* Remote Participants */}
            {participants.map(participant => (
              <div key={participant.userId} className="flex flex-col items-center">
                <div className="relative">
                  <img
                    src={getUserAvatar(participant.userId)}
                    alt={participant.userName}
                    className="w-20 h-20 rounded-full border-4 border-white/20"
                  />
                  {participant.isMuted && (
                    <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                      <span className="material-symbols-outlined text-white text-sm">
                        mic_off
                      </span>
                    </div>
                  )}
                </div>
                <div className="text-white font-medium mt-2">{participant.userName}</div>
                {/* Hidden audio element to play the remote voice stream */}
                <audio
                  autoPlay
                  ref={el => {
                    if (el && remoteStreams[participant.userId]) {
                      if (el.srcObject !== remoteStreams[participant.userId]) {
                        el.srcObject = remoteStreams[participant.userId];
                      }
                    }
                  }}
                />
              </div>
            ))}
          </div>
        )}

        {/* Call Controls */}
        <div className="flex items-center justify-center gap-4 pt-4 border-t border-white/10">
          {/* Mute/Unmute */}
          <button
            onClick={toggleMute}
            className={`p-4 rounded-full transition-colors ${
              isMuted
                ? 'bg-red-500 hover:bg-red-600'
                : 'bg-white/10 hover:bg-white/20'
            }`}
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            <span className="material-symbols-outlined text-white text-2xl">
              {isMuted ? 'mic_off' : 'mic'}
            </span>
          </button>

          {/* Video Toggle (only for video calls) */}
          {callType === 'video' && (
            <button
              onClick={toggleVideo}
              className={`p-4 rounded-full transition-colors ${
                isVideoOff
                  ? 'bg-red-500 hover:bg-red-600'
                  : 'bg-white/10 hover:bg-white/20'
              }`}
              title={isVideoOff ? 'Turn on camera' : 'Turn off camera'}
            >
              <span className="material-symbols-outlined text-white text-2xl">
                {isVideoOff ? 'videocam_off' : 'videocam'}
              </span>
            </button>
          )}

          {/* End Call */}
          <button
            onClick={endCall}
            className="p-4 rounded-full bg-red-500 hover:bg-red-600 transition-colors"
            title="End call"
          >
            <span className="material-symbols-outlined text-white text-2xl">
              call_end
            </span>
          </button>
        </div>

        {/* Info Banner */}
        <div className="flex items-start gap-2 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
          <span className="material-symbols-outlined text-blue-400 text-sm mt-0.5">
            info
          </span>
          <p className="text-blue-300 text-xs">
            {callType === 'video' 
              ? 'Group video calls support up to 8 participants. Make sure you have a stable internet connection.'
              : 'Group voice calls support up to 20 participants. Your microphone is being used.'
            }
          </p>
        </div>
      </div>
    </GlassModal>
  )
}

GroupCallModal.propTypes = {
  groupId: PropTypes.string.isRequired,
  groupName: PropTypes.string.isRequired,
  callType: PropTypes.oneOf(['voice', 'video']).isRequired,
  members: PropTypes.array,
  currentUser: PropTypes.object.isRequired,
  onClose: PropTypes.func.isRequired
}
