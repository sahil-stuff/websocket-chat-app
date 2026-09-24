import React, { useState, useEffect, useRef } from 'react';
import { Shield, Mic, MicOff, Volume2, Sparkles, Move, Compass, Radio } from 'lucide-react';

/**
 * SpatialRoomCanvas Component
 * 
 * 2D Spatial Audio Canvas powered by Euler Spatial Acoustics:
 * - Euclidean Distance: r = sqrt(dx^2 + dy^2)
 * - Euler Complex Vector Angle: theta = atan2(dy, dx) -> e^(i*theta) = cos(theta) + i*sin(theta)
 * - Stereo Panning: Pan = cos(theta) = dx / r
 * - Distance Attenuation Gain: G(r) = clamp(1 - r / R_max, 0.05, 1.0)
 */
export default function SpatialRoomCanvas({
  participants,
  currentUserId,
  socket,
  roomId
}) {
  const [positions, setPositions] = useState({});
  const [activeSpatialMetrics, setActiveSpatialMetrics] = useState({});
  const containerRef = useRef(null);
  const draggingUserRef = useRef(null);
  const audioCtxRef = useRef(null);
  const spatialNodesRef = useRef(new Map());

  // Initialize avatar positions in grid if not set
  useEffect(() => {
    setPositions((prev) => {
      const updated = { ...prev };
      participants.forEach((p, idx) => {
        const uid = p.userId || p._id || p.id;
        if (!updated[uid]) {
          const row = Math.floor(idx / 4);
          const col = idx % 4;
          updated[uid] = {
            x: 120 + col * 160,
            y: 120 + row * 160
          };
        }
      });
      return updated;
    });
  }, [participants]);

  // Handle incoming spatial movements from peers
  useEffect(() => {
    if (!socket) return;

    const handlePeerMove = (data) => {
      if (data.userId && data.x !== undefined && data.y !== undefined) {
        setPositions((prev) => ({
          ...prev,
          [data.userId]: { x: data.x, y: data.y }
        }));
      }
    };

    socket.on('voice-room:spatial-move', handlePeerMove);
    return () => {
      socket.off('voice-room:spatial-move', handlePeerMove);
    };
  }, [socket]);

  // WebAudio Spatial Processing Engine using Euler Formula
  useEffect(() => {
    const myPos = positions[currentUserId] || { x: 200, y: 200 };
    const maxSpatialRadius = 600; // max audio range in pixels
    const metricsAcc = {};

    participants.forEach((p) => {
      const uid = p.userId || p._id || p.id;
      if (uid === currentUserId) return;

      const peerPos = positions[uid] || { x: 200, y: 200 };
      const dx = peerPos.x - myPos.x;
      const dy = peerPos.y - myPos.y;

      // 1. Euler/Euclidean Distance r
      const r = Math.sqrt(dx * dx + dy * dy);

      // 2. Euler Spatial Angle theta: e^(i*theta) = cos(theta) + i*sin(theta)
      const thetaRad = Math.atan2(dy, dx);
      const thetaDeg = Math.round((thetaRad * 180) / Math.PI);

      // 3. Stereo Panning factor from Euler Cosine: Pan = cos(theta) = dx / r
      const eulerCos = r > 0 ? dx / r : 0;
      const pan = Math.max(-1.0, Math.min(1.0, eulerCos));

      // 4. Distance Attenuation Gain G(r)
      const gain = Math.max(0.05, Math.min(1.0, 1 - r / maxSpatialRadius));

      metricsAcc[uid] = {
        distance: Math.round(r),
        angle: thetaDeg,
        pan: pan.toFixed(2),
        gainPercent: Math.round(gain * 100)
      };

      // Apply to WebAudio pipeline if audio stream is attached
      if (p.stream) {
        try {
          if (!audioCtxRef.current) {
            audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
          }
          const audioCtx = audioCtxRef.current;

          let nodes = spatialNodesRef.current.get(uid);
          if (!nodes) {
            const source = audioCtx.createMediaStreamSource(p.stream);
            const panner = audioCtx.createStereoPanner ? audioCtx.createStereoPanner() : null;
            const gainNode = audioCtx.createGain();

            if (panner) {
              source.connect(panner);
              panner.connect(gainNode);
            } else {
              source.connect(gainNode);
            }
            gainNode.connect(audioCtx.destination);

            nodes = { source, panner, gainNode };
            spatialNodesRef.current.set(uid, nodes);
          }

          // Smooth real-time update using Euler parameters
          const now = audioCtx.currentTime;
          if (nodes.panner) {
            nodes.panner.pan.setValueAtTime(pan, now);
          }
          nodes.gainNode.gain.setValueAtTime(gain, now);
        } catch (err) {
          console.warn('[SpatialCanvas] WebAudio node init warning:', err);
        }
      }
    });

    setActiveSpatialMetrics(metricsAcc);
  }, [positions, participants, currentUserId]);

  const handleMouseDown = (e, uid) => {
    if (uid !== currentUserId) return;
    draggingUserRef.current = uid;
  };

  const handleTouchStart = (e, uid) => {
    if (uid !== currentUserId) return;
    draggingUserRef.current = uid;
  };

  const updatePositionFromClientCoords = (clientX, clientY) => {
    if (!draggingUserRef.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.min(Math.max(clientX - rect.left - 30, 20), rect.width - 80);
    const y = Math.min(Math.max(clientY - rect.top - 30, 20), rect.height - 80);

    const uid = draggingUserRef.current;
    setPositions((prev) => ({
      ...prev,
      [uid]: { x, y }
    }));

    if (socket) {
      socket.emit('voice-room:spatial-move', {
        roomId,
        userId: uid,
        x,
        y
      });
    }
  };

  const handleMouseMove = (e) => {
    if (draggingUserRef.current) {
      updatePositionFromClientCoords(e.clientX, e.clientY);
    }
  };

  const handleTouchMove = (e) => {
    if (draggingUserRef.current && e.touches && e.touches[0]) {
      updatePositionFromClientCoords(e.touches[0].clientX, e.touches[0].clientY);
    }
  };

  const handleMouseUp = () => {
    draggingUserRef.current = null;
  };

  const handleTouchEnd = () => {
    draggingUserRef.current = null;
  };

  const myPos = positions[currentUserId] || { x: 200, y: 200 };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="relative w-full h-[380px] sm:h-[540px] bg-slate-950/90 rounded-3xl border border-indigo-500/30 overflow-hidden select-none cursor-crosshair shadow-2xl backdrop-blur-2xl touch-none"
    >
      {/* Background Spatial Radar & Euler Grid */}
      <div className="absolute inset-0 bg-[radial-gradient(#4f46e5_1.2px,transparent_1.2px)] [background-size:28px_28px] opacity-20" />
      
      {/* User Sound Attenuation Range Rings */}
      <div
        style={{
          left: `${myPos.x + 28}px`,
          top: `${myPos.y + 28}px`
        }}
        className="absolute -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full border border-indigo-400/20 bg-indigo-500/5 pointer-events-none transition-all duration-75 animate-pulse"
      />
      <div
        style={{
          left: `${myPos.x + 28}px`,
          top: `${myPos.y + 28}px`
        }}
        className="absolute -translate-x-1/2 -translate-y-1/2 w-[480px] h-[480px] rounded-full border border-dashed border-violet-500/10 pointer-events-none transition-all duration-75"
      />

      {/* Header Info Pill */}
      <div className="absolute top-4 left-4 z-20 flex items-center space-x-3 bg-slate-900/90 px-4 py-2 rounded-2xl border border-indigo-500/30 text-xs font-bold text-white shadow-xl backdrop-blur-xl">
        <Compass className="w-4 h-4 text-amber-400 animate-spin" style={{ animationDuration: '10s' }} />
        <div className="flex items-center space-x-2">
          <span className="bg-gradient-to-r from-amber-300 via-indigo-200 to-violet-300 bg-clip-text text-transparent">
            Euler Spatial Voice Engine
          </span>
          <span className="bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded-full text-[10px] border border-indigo-500/30">
            r = √(Δx² + Δy²), Pan = cos(θ)
          </span>
        </div>
      </div>

      {/* Avatars */}
      {participants.map((p) => {
        const uid = p.userId || p._id || p.id;
        const pos = positions[uid] || { x: 120, y: 120 };
        const isMe = uid === currentUserId;
        const initials = (p.userName || p.name || 'User').substring(0, 2).toUpperCase();
        const metrics = activeSpatialMetrics[uid];

        return (
          <div
            key={uid}
            onMouseDown={(e) => handleMouseDown(e, uid)}
            onTouchStart={(e) => handleTouchStart(e, uid)}
            style={{
              transform: `translate(${pos.x}px, ${pos.y}px)`,
              transition: isMe ? 'none' : 'transform 0.15s ease-out'
            }}
            className={`absolute top-0 left-0 flex flex-col items-center group ${
              isMe ? 'cursor-grab active:cursor-grabbing z-30' : 'cursor-default z-10'
            }`}
          >
            {/* Avatar Circle */}
            <div
              className={`relative w-16 h-16 rounded-full flex items-center justify-center font-extrabold text-base shadow-2xl border-2 transition-all ${
                isMe
                  ? 'bg-gradient-to-br from-indigo-600 to-violet-700 border-indigo-300 text-white ring-4 ring-indigo-500/40 scale-105'
                  : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-indigo-400'
              }`}
            >
              {initials}

              {/* Mic / Audio Badge */}
              {p.isMuted ? (
                <div className="absolute -bottom-1 -right-1 bg-red-500 p-1 rounded-full border border-slate-900 shadow-md">
                  <MicOff className="w-3.5 h-3.5 text-white" />
                </div>
              ) : (
                <div className="absolute -bottom-1 -right-1 bg-emerald-500 p-1 rounded-full border border-slate-900 shadow-md animate-pulse">
                  <Mic className="w-3.5 h-3.5 text-white" />
                </div>
              )}
            </div>

            {/* Name & Euler Spatial Metrics Tooltip */}
            <div className="mt-2 flex flex-col items-center">
              <div className="px-2.5 py-0.5 bg-slate-900/90 rounded-md border border-slate-800 text-[11px] font-bold text-white shadow-lg max-w-[110px] truncate text-center">
                {p.userName || p.name || 'User'} {isMe && '(You)'}
              </div>
              
              {!isMe && metrics && (
                <div className="mt-1 px-2 py-0.5 bg-indigo-950/80 rounded border border-indigo-500/30 text-[9px] font-medium text-indigo-200 flex items-center space-x-1 shadow-md">
                  <span>{metrics.distance}px</span>
                  <span>•</span>
                  <span>{metrics.angle}°</span>
                  <span>•</span>
                  <span className="text-amber-300">{metrics.gainPercent}% vol</span>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
