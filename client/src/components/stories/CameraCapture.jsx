import { useState, useRef, useEffect } from 'react'
import toast from 'react-hot-toast'
import FilterSelector from './filters/FilterSelector'
import arFilterManager from '../../utils/ARFilterManager'
import useARFilters from '../../hooks/useARFilters'

export default function CameraCapture({ onCapture, onClose }) {
  const [stream, setStream] = useState(null)
  const [facingMode, setFacingMode] = useState('user')
  const [error, setError] = useState(null)
  const [isCapturing, setIsCapturing] = useState(false)
  const [selectedFilter, setSelectedFilter] = useState('none')
  const [cameraReady, setCameraReady] = useState(false)
  const [showARFilters, setShowARFilters] = useState(false)
  const [isBackgroundBlurActive, setIsBackgroundBlurActive] = useState(false)
  const [blurIntensity, setBlurIntensity] = useState(10)
  const [show3DFilters, setShow3DFilters] = useState(false)
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const arContainerRef = useRef(null)
  const animationFrameRef = useRef(null)
  const processedStreamRef = useRef(null)

  // Initialize AR filters hook
  const {
    isInitialized: arInitialized,
    isRunning: arRunning,
    activeFilter: active3DFilter,
    availableFilters: available3DFilters,
    faceDetected,
    error: arError,
    initialize: initializeAR,
    start: startAR,
    stop: stopAR,
    selectFilter: select3DFilter,
    getCanvas: getARCanvas,
    captureSnapshot: captureARSnapshot
  } = useARFilters(videoRef)

  useEffect(() => {
    startCamera()
    return () => {
      stopCamera()
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
      // Cleanup AR Filter Manager
      if (arFilterManager.isReady()) {
        arFilterManager.destroy()
      }
      // Cleanup 3D AR filters
      if (arRunning) {
        stopAR()
      }
    }
  }, [facingMode])

  useEffect(() => {
    if (cameraReady && selectedFilter !== 'none') {
      applyFilterLoop()
    } else if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
    }
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [selectedFilter, cameraReady])

  // Initialize 3D AR when camera is ready
  useEffect(() => {
    if (cameraReady && videoRef.current && !arInitialized) {
      console.log('[CameraCapture] Initializing AR filters...');
      initializeAR();
    }
  }, [cameraReady, arInitialized, initializeAR]);

  // Start AR when initialized
  useEffect(() => {
    if (arInitialized && !arRunning) {
      console.log('[CameraCapture] Starting AR engine...');
      startAR();
    }
  }, [arInitialized, arRunning, startAR]);

  // Append AR canvas when initialized
  useEffect(() => {
    if (arInitialized && arContainerRef.current) {
      const arCanvas = getARCanvas()
      console.log('[CameraCapture] AR Canvas:', arCanvas)
      console.log('[CameraCapture] AR Container:', arContainerRef.current)
      
      if (arCanvas && !arContainerRef.current.contains(arCanvas)) {
        console.log('[CameraCapture] Appending AR canvas to container')
        // CRITICAL: Hide canvas by default until filter is selected
        arCanvas.style.display = 'none'
        arContainerRef.current.appendChild(arCanvas)
        console.log('[CameraCapture] AR canvas appended successfully (hidden by default)')
      } else if (arCanvas) {
        console.log('[CameraCapture] AR canvas already in container')
      } else {
        console.error('[CameraCapture] AR canvas is null!')
      }
    }
  }, [arInitialized, getARCanvas])

  // Hide/show AR canvas based on active filter
  useEffect(() => {
    const arCanvas = getARCanvas()
    if (arCanvas) {
      // Hide canvas when no filter is active
      arCanvas.style.display = active3DFilter ? 'block' : 'none'
      console.log('[CameraCapture] AR canvas visibility:', active3DFilter ? 'visible' : 'hidden')
    }
  }, [active3DFilter, getARCanvas])

  const startCamera = async () => {
    try {
      setError(null)
      setCameraReady(false)
      
      if (stream) {
        stream.getTracks().forEach(track => track.stop())
      }

      const constraints = {
        video: {
          facingMode: facingMode,
          width: { ideal: 1920, max: 1920 },
          height: { ideal: 1080, max: 1080 }
        },
        audio: false
      }

      let mediaStream
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia(constraints)
      } catch (err) {
        console.warn('Failed with facingMode, trying without:', err)
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false
        })
      }

      setStream(mediaStream)
      
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream
        videoRef.current.onloadedmetadata = () => {
          videoRef.current.play()
          setCameraReady(true)
        }
      }
    } catch (err) {
      console.error('Camera access error:', err)
      let errorMessage = 'Unable to access camera. '
      
      if (err.name === 'NotAllowedError') {
        errorMessage += 'Please allow camera permissions.'
      } else if (err.name === 'NotFoundError') {
        errorMessage += 'No camera found.'
      } else if (err.name === 'NotReadableError') {
        errorMessage += 'Camera is in use.'
      } else {
        errorMessage += 'Check camera settings.'
      }
      
      setError(errorMessage)
      setCameraReady(false)
    }
  }

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop())
      setStream(null)
    }
    if (processedStreamRef.current) {
      processedStreamRef.current.getTracks().forEach(track => track.stop())
      processedStreamRef.current = null
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
    }
    // Cleanup AR Filter Manager
    if (arFilterManager.isReady()) {
      arFilterManager.destroy()
    }
  }

  const switchCamera = () => {
    setFacingMode(prev => prev === 'user' ? 'environment' : 'user')
  }

  const applyFilterLoop = () => {
    if (!videoRef.current || !canvasRef.current || selectedFilter === 'none') return

    const video = videoRef.current
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')

    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
    }

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

    const centerX = canvas.width / 2
    const centerY = canvas.height / 2
    const size = Math.min(canvas.width, canvas.height) * 0.4

    applySimpleFilter(ctx, centerX, centerY, size)

    animationFrameRef.current = requestAnimationFrame(applyFilterLoop)
  }

  const applySimpleFilter = (ctx, x, y, size) => {
    ctx.save()

    switch (selectedFilter) {
      case 'dog':
        ctx.fillStyle = '#8B4513'
        ctx.beginPath()
        ctx.ellipse(x - size * 0.6, y - size * 0.3, size * 0.2, size * 0.3, -0.3, 0, Math.PI * 2)
        ctx.fill()
        ctx.beginPath()
        ctx.ellipse(x + size * 0.6, y - size * 0.3, size * 0.2, size * 0.3, 0.3, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#000000'
        ctx.beginPath()
        ctx.ellipse(x, y + size * 0.2, size * 0.1, size * 0.08, 0, 0, Math.PI * 2)
        ctx.fill()
        break

      case 'cat':
        ctx.fillStyle = '#FFA500'
        ctx.beginPath()
        ctx.moveTo(x - size * 0.4, y - size * 0.4)
        ctx.lineTo(x - size * 0.6, y - size * 0.8)
        ctx.lineTo(x - size * 0.2, y - size * 0.5)
        ctx.closePath()
        ctx.fill()
        ctx.beginPath()
        ctx.moveTo(x + size * 0.4, y - size * 0.4)
        ctx.lineTo(x + size * 0.6, y - size * 0.8)
        ctx.lineTo(x + size * 0.2, y - size * 0.5)
        ctx.closePath()
        ctx.fill()
        ctx.strokeStyle = '#000000'
        ctx.lineWidth = 2
        for (let i = 0; i < 3; i++) {
          ctx.beginPath()
          ctx.moveTo(x - size * 0.2, y + i * size * 0.05)
          ctx.lineTo(x - size * 0.6, y + i * size * 0.05)
          ctx.stroke()
          ctx.beginPath()
          ctx.moveTo(x + size * 0.2, y + i * size * 0.05)
          ctx.lineTo(x + size * 0.6, y + i * size * 0.05)
          ctx.stroke()
        }
        break

      case 'glasses':
        ctx.strokeStyle = '#000000'
        ctx.lineWidth = 4
        ctx.fillStyle = 'rgba(100, 100, 100, 0.3)'
        ctx.beginPath()
        ctx.ellipse(x - size * 0.3, y, size * 0.2, size * 0.15, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
        ctx.beginPath()
        ctx.ellipse(x + size * 0.3, y, size * 0.2, size * 0.15, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(x - size * 0.1, y)
        ctx.lineTo(x + size * 0.1, y)
        ctx.stroke()
        break

      case 'crown':
        ctx.fillStyle = '#FFD700'
        ctx.strokeStyle = '#FFA500'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(x - size * 0.4, y - size * 0.5)
        ctx.lineTo(x - size * 0.3, y - size * 0.7)
        ctx.lineTo(x - size * 0.1, y - size * 0.6)
        ctx.lineTo(x, y - size * 0.8)
        ctx.lineTo(x + size * 0.1, y - size * 0.6)
        ctx.lineTo(x + size * 0.3, y - size * 0.7)
        ctx.lineTo(x + size * 0.4, y - size * 0.5)
        ctx.lineTo(x + size * 0.4, y - size * 0.4)
        ctx.lineTo(x - size * 0.4, y - size * 0.4)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        break

      case 'sparkles':
        const sparkles = [
          { x: -0.5, y: -0.5, s: 0.08 },
          { x: 0.5, y: -0.4, s: 0.06 },
          { x: 0, y: -0.7, s: 0.1 },
          { x: -0.3, y: 0.3, s: 0.07 },
          { x: 0.4, y: 0.2, s: 0.08 },
        ]
        sparkles.forEach(sparkle => {
          const sx = x + size * sparkle.x
          const sy = y + size * sparkle.y
          const s = size * sparkle.s
          ctx.fillStyle = '#FFD700'
          ctx.beginPath()
          ctx.moveTo(sx, sy - s)
          ctx.lineTo(sx + s * 0.3, sy - s * 0.3)
          ctx.lineTo(sx + s, sy)
          ctx.lineTo(sx + s * 0.3, sy + s * 0.3)
          ctx.lineTo(sx, sy + s)
          ctx.lineTo(sx - s * 0.3, sy + s * 0.3)
          ctx.lineTo(sx - s, sy)
          ctx.lineTo(sx - s * 0.3, sy - s * 0.3)
          ctx.closePath()
          ctx.fill()
        })
        break

      case 'hearts':
        const hearts = [
          { x: -0.4, y: -0.3, s: 0.12 },
          { x: 0.4, y: -0.2, s: 0.1 },
          { x: 0, y: -0.5, s: 0.14 },
        ]
        hearts.forEach(heart => {
          const hx = x + size * heart.x
          const hy = y + size * heart.y
          const s = size * heart.s
          ctx.fillStyle = '#FF69B4'
          ctx.beginPath()
          ctx.moveTo(hx, hy + s * 0.3)
          ctx.bezierCurveTo(hx, hy, hx - s * 0.5, hy - s * 0.5, hx - s * 0.5, hy)
          ctx.bezierCurveTo(hx - s * 0.5, hy + s * 0.3, hx, hy + s * 0.7, hx, hy + s)
          ctx.bezierCurveTo(hx, hy + s * 0.7, hx + s * 0.5, hy + s * 0.3, hx + s * 0.5, hy)
          ctx.bezierCurveTo(hx + s * 0.5, hy - s * 0.5, hx, hy, hx, hy + s * 0.3)
          ctx.closePath()
          ctx.fill()
        })
        break

      case 'bunny':
        ctx.fillStyle = '#FFB6C1'
        ctx.beginPath()
        ctx.ellipse(x - size * 0.3, y - size * 0.6, size * 0.1, size * 0.4, -0.2, 0, Math.PI * 2)
        ctx.fill()
        ctx.beginPath()
        ctx.ellipse(x + size * 0.3, y - size * 0.6, size * 0.1, size * 0.4, 0.2, 0, Math.PI * 2)
        ctx.fill()
        break
    }

    ctx.restore()
  }

  const toggleBackgroundBlur = async () => {
    try {
      if (isBackgroundBlurActive) {
        // Disable blur
        arFilterManager.disableBackgroundBlur()
        setIsBackgroundBlurActive(false)
        
        // Switch back to original stream
        if (videoRef.current && stream) {
          videoRef.current.srcObject = stream
        }
        
        toast.success('Background blur disabled')
      } else {
        // Initialize ARFilterManager if needed
        if (!arFilterManager.isReady() && stream) {
          console.log('[CameraCapture] Initializing ARFilterManager for blur...')
          const processedStream = await arFilterManager.initialize(stream)
          processedStreamRef.current = processedStream
          
          // Switch video to processed stream
          if (videoRef.current) {
            videoRef.current.srcObject = processedStream
          }
        }
        
        // Enable blur
        await arFilterManager.enableBackgroundBlur(blurIntensity)
        setIsBackgroundBlurActive(true)
        
        // Check if using fallback mode
        const blurFilter = arFilterManager.activeFilters?.get('background-blur')
        if (blurFilter?.useFallback) {
          toast('Background blur enabled (simple mode)', {
            icon: 'ℹ️',
            duration: 3000
          })
        } else {
          toast.success('Background blur enabled')
        }
      }
    } catch (error) {
      console.error('Error toggling blur:', error)
      toast.error(`Failed to toggle background blur: ${error.message}`)
      setIsBackgroundBlurActive(false)
    }
  }

  const handleBlurIntensityChange = (value) => {
    setBlurIntensity(value)
    if (isBackgroundBlurActive) {
      arFilterManager.setBlurIntensity(value)
    }
  }

  const capturePhoto = async () => {
    if (!videoRef.current) return

    setIsCapturing(true)

    try {
      let blob

      // Priority 1: Capture from 3D AR filters if active
      if (active3DFilter && arInitialized) {
        blob = await captureARSnapshot()
      }
      // Priority 2: Capture from background blur if active
      else if (isBackgroundBlurActive && arFilterManager.isReady()) {
        blob = await arFilterManager.captureSnapshot()
      }
      // Priority 3: Capture from 2D canvas filters
      else {
        const captureCanvas = document.createElement('canvas')
        const video = videoRef.current
        
        captureCanvas.width = video.videoWidth
        captureCanvas.height = video.videoHeight

        const ctx = captureCanvas.getContext('2d')
        
        if (selectedFilter !== 'none' && canvasRef.current) {
          ctx.drawImage(canvasRef.current, 0, 0, captureCanvas.width, captureCanvas.height)
        } else {
          ctx.drawImage(video, 0, 0, captureCanvas.width, captureCanvas.height)
        }

        blob = await new Promise(resolve => {
          captureCanvas.toBlob(resolve, 'image/jpeg', 0.95)
        })
      }

      if (blob) {
        const file = new File([blob], 'camera-capture.jpg', { type: 'image/jpeg' })
        const url = URL.createObjectURL(blob)
        
        onCapture({
          file,
          url,
          type: 'image'
        })
        
        stopCamera()
      }
    } catch (error) {
      console.error('Error capturing photo:', error)
      toast.error('Failed to capture photo')
    } finally {
      setIsCapturing(false)
    }
  }

  const handleRetry = () => {
    setError(null)
    setCameraReady(false)
    startCamera()
  }

  return (
    <div className="fixed inset-0 z-[10050] bg-black flex flex-col">
      <div className="flex-1 relative overflow-hidden">
        {error ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center p-6 max-w-md">
              <span className="material-symbols-outlined text-red-500 text-6xl mb-4">error</span>
              <p className="text-white text-lg mb-4">{error}</p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={handleRetry}
                  className="px-6 py-3 bg-[#0d59f2] text-white rounded-full font-semibold hover:bg-[#0d59f2]/90"
                >
                  Try Again
                </button>
                <button
                  onClick={onClose}
                  className="px-6 py-3 bg-white/10 text-white rounded-full font-semibold hover:bg-white/20"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Video with AR overlay container */}
            <div ref={arContainerRef} className="relative w-full h-full">
              {/* Video element - ALWAYS VISIBLE */}
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              
              {/* 2D canvas filters */}
              <canvas
                ref={canvasRef}
                className={selectedFilter !== 'none' && !active3DFilter ? 'absolute inset-0 w-full h-full object-cover' : 'hidden'}
              />
              {/* AR canvas will overlay here */}
              
              {/* Debug info */}
              {arInitialized && (
                <div className="absolute bottom-4 left-4 bg-black/70 backdrop-blur-sm rounded-lg px-3 py-2 text-xs text-white font-mono z-20">
                  <div>AR: {arRunning ? '✅ Running' : '❌ Stopped'}</div>
                  <div>Face: {faceDetected ? '✅ Detected' : '❌ Not detected'}</div>
                  <div>Filter: {active3DFilter || 'None'}</div>
                </div>
              )}
            </div>

            <div className="absolute inset-0 pointer-events-none opacity-30">
              <div className="w-full h-full grid grid-cols-3 grid-rows-3">
                {[...Array(9)].map((_, i) => (
                  <div key={i} className="border border-white/20" />
                ))}
              </div>
            </div>

            {cameraReady && (
              <>
                <div className="absolute bottom-24 left-0 right-0 px-4">
                  <FilterSelector
                    selectedFilter={selectedFilter}
                    onFilterChange={setSelectedFilter}
                  />
                </div>

                {/* AR Filters Button - HIGH CONTRAST */}
                <div className="absolute top-20 right-4 z-50">
                  <button
                    onClick={() => {
                      console.log('[CameraCapture] Blur button clicked');
                      setShowARFilters(!showARFilters);
                    }}
                    className={`w-14 h-14 rounded-full flex items-center justify-center transition-all shadow-2xl border-2 ${
                      isBackgroundBlurActive
                        ? 'bg-primary text-white border-white ring-4 ring-white/30'
                        : 'bg-gray-900/95 backdrop-blur-md text-white border-white/40 hover:bg-gray-800 hover:border-white/60 hover:scale-105'
                    }`}
                    title="AR Filters"
                  >
                    <span className="material-symbols-outlined text-2xl">auto_fix_high</span>
                  </button>
                </div>

                {/* AR Filters Panel */}
                {showARFilters && (
                  <div className="absolute top-20 right-20 bg-black/80 backdrop-blur-md rounded-2xl p-4 w-64 border border-white/10 z-[100] pointer-events-auto">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-white font-semibold">AR Effects</h3>
                        <button
                          onClick={() => setShowARFilters(false)}
                          className="text-white/60 hover:text-white"
                        >
                          <span className="material-symbols-outlined text-sm">close</span>
                        </button>
                      </div>

                      {/* Background Blur */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-white text-sm">blur_on</span>
                            <span className="text-white text-sm">Background Blur</span>
                          </div>
                          <button
                            onClick={toggleBackgroundBlur}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                              isBackgroundBlurActive ? 'bg-primary' : 'bg-white/20'
                            }`}
                          >
                            <span
                              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                isBackgroundBlurActive ? 'translate-x-6' : 'translate-x-1'
                              }`}
                            />
                          </button>
                        </div>

                        {/* Blur Intensity Slider */}
                        {isBackgroundBlurActive && (
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-white/60">Intensity</span>
                              <span className="text-white">{blurIntensity}</span>
                            </div>
                            <input
                              type="range"
                              min="5"
                              max="20"
                              value={blurIntensity}
                              onChange={(e) => handleBlurIntensityChange(parseInt(e.target.value))}
                              className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer accent-primary"
                            />
                          </div>
                        )}
                      </div>

                      {/* Coming Soon */}
                      <div className="pt-2 border-t border-white/10">
                        <p className="text-white/40 text-xs text-center">
                          More AR filters coming soon!
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3D AR Filters Button - Glassmorphism Design */}
                {arInitialized && (
                  <div className="absolute top-[120px] right-4 z-[100] pointer-events-auto">
                    <button
                      onClick={() => {
                        console.log('[CameraCapture] 3D AR button clicked, current state:', show3DFilters);
                        setShow3DFilters(!show3DFilters);
                      }}
                      className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg border ${
                        active3DFilter
                          ? 'bg-gradient-to-br from-purple-600 to-blue-600 text-white ring-2 ring-white/50 shadow-purple-600/50 border-white/30 scale-110'
                          : 'bg-white/20 backdrop-blur-md text-white border-white/20 hover:bg-white/30 hover:border-white/40 hover:scale-105'
                      }`}
                      title="3D AR Filters"
                    >
                      <span className="text-3xl">✨</span>
                    </button>
                  </div>
                )}

                {/* AR Error Display */}
                {arError && (
                  <div className="absolute top-4 left-4 right-4 bg-red-500/90 backdrop-blur-sm rounded-lg px-4 py-3 flex items-start gap-3">
                    <span className="material-symbols-outlined text-white">error</span>
                    <div className="flex-1">
                      <p className="text-white font-semibold text-sm">AR Filter Error</p>
                      <p className="text-white/90 text-xs mt-1">{arError}</p>
                    </div>
                    <button
                      onClick={() => window.location.reload()}
                      className="text-white/80 hover:text-white text-xs underline"
                    >
                      Reload
                    </button>
                  </div>
                )}

                {/* 3D AR Filters Panel */}
                {show3DFilters && arInitialized && (
                  <div className="absolute top-[120px] right-20 bg-black/80 backdrop-blur-md rounded-2xl p-4 w-72 border border-white/10 z-[100] pointer-events-auto">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-white font-semibold">3D AR Filters</h3>
                        <button
                          onClick={() => setShow3DFilters(false)}
                          className="text-white/60 hover:text-white"
                        >
                          <span className="material-symbols-outlined text-sm">close</span>
                        </button>
                      </div>

                      {/* Face detection status */}
                      <div className="flex items-center gap-2 bg-white/5 rounded-lg px-3 py-2">
                        <div className={`w-2 h-2 rounded-full ${faceDetected ? 'bg-green-500' : 'bg-red-500'}`} />
                        <span className="text-white text-xs">
                          {faceDetected ? 'Face detected' : 'Looking for face...'}
                        </span>
                      </div>

                      {/* Filter grid */}
                      <div className="grid grid-cols-3 gap-2">
                        {/* None option */}
                        <button
                          onClick={() => select3DFilter(null)}
                          className={`aspect-square rounded-xl flex flex-col items-center justify-center transition-all ${
                            !active3DFilter
                              ? 'bg-primary text-white ring-2 ring-white'
                              : 'bg-white/10 text-white hover:bg-white/20'
                          }`}
                          title="No filter"
                        >
                          <span className="text-2xl">🚫</span>
                          <span className="text-xs mt-1">None</span>
                        </button>

                        {/* 3D filter options */}
                        {available3DFilters.map((filter) => (
                          <button
                            key={filter.id}
                            onClick={() => select3DFilter(filter.id)}
                            className={`aspect-square rounded-xl flex flex-col items-center justify-center transition-all ${
                              active3DFilter === filter.id
                                ? 'bg-primary text-white ring-2 ring-white'
                                : 'bg-white/10 text-white hover:bg-white/20'
                            }`}
                            title={filter.description}
                          >
                            <span className="text-2xl">{filter.icon}</span>
                            <span className="text-xs mt-1 text-center px-1 truncate max-w-full">
                              {filter.name}
                            </span>
                          </button>
                        ))}
                      </div>

                      {/* AR error display */}
                      {arError && (
                        <div className="bg-red-500/20 border border-red-500/50 rounded-lg px-3 py-2">
                          <p className="text-red-200 text-xs">{arError}</p>
                        </div>
                      )}

                      {/* Info */}
                      <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg px-3 py-2">
                        <p className="text-blue-200 text-xs">
                          💡 Position your face in frame for best results
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {!cameraReady && !error && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                <div className="text-center">
                  <span className="material-symbols-outlined text-white text-6xl animate-spin">refresh</span>
                  <p className="text-white mt-4">Starting camera...</p>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <div className="bg-black/80 backdrop-blur-sm p-6 flex items-center justify-between">
        <button
          onClick={onClose}
          disabled={isCapturing}
          className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-white">close</span>
        </button>

        <button
          onClick={capturePhoto}
          disabled={isCapturing || error || !cameraReady}
          className="w-20 h-20 rounded-full bg-white border-4 border-white/30 hover:scale-110 transition-transform disabled:opacity-50 disabled:cursor-not-allowed relative"
        >
          {isCapturing && (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="material-symbols-outlined text-black animate-spin">refresh</span>
            </div>
          )}
        </button>

        <button
          onClick={switchCamera}
          disabled={error || !cameraReady || isCapturing}
          className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-white">flip_camera_ios</span>
        </button>
      </div>

      {!error && cameraReady && (
        <div className="absolute top-6 left-0 right-0 text-center">
          <p className="text-white text-sm bg-black/50 backdrop-blur-sm px-4 py-2 rounded-full inline-block">
            {active3DFilter 
              ? '3D filter active! Tap to capture'
              : selectedFilter !== 'none' 
                ? 'Filter applied! Tap to capture' 
                : 'Tap the white button to capture'}
          </p>
        </div>
      )}
    </div>
  )
}
