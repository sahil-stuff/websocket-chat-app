import { useState, useRef, useEffect } from 'react'
import FilterSelector from './filters/FilterSelector'

export default function CameraCapture({ onCapture, onClose }) {
  const [stream, setStream] = useState(null)
  const [facingMode, setFacingMode] = useState('user')
  const [error, setError] = useState(null)
  const [isCapturing, setIsCapturing] = useState(false)
  const [selectedFilter, setSelectedFilter] = useState('none')
  const [cameraReady, setCameraReady] = useState(false)
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const animationFrameRef = useRef(null)

  useEffect(() => {
    startCamera()
    return () => {
      stopCamera()
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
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
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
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

  const capturePhoto = () => {
    if (!videoRef.current) return

    setIsCapturing(true)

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

    captureCanvas.toBlob((blob) => {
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
      setIsCapturing(false)
    }, 'image/jpeg', 0.95)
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
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={selectedFilter === 'none' ? 'w-full h-full object-cover' : 'hidden'}
            />
            
            <canvas
              ref={canvasRef}
              className={selectedFilter !== 'none' ? 'w-full h-full object-cover' : 'hidden'}
            />

            <div className="absolute inset-0 pointer-events-none opacity-30">
              <div className="w-full h-full grid grid-cols-3 grid-rows-3">
                {[...Array(9)].map((_, i) => (
                  <div key={i} className="border border-white/20" />
                ))}
              </div>
            </div>

            {cameraReady && (
              <div className="absolute bottom-24 left-0 right-0 px-4">
                <FilterSelector
                  selectedFilter={selectedFilter}
                  onFilterChange={setSelectedFilter}
                />
              </div>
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
            {selectedFilter !== 'none' ? 'Filter applied! Tap to capture' : 'Tap the white button to capture'}
          </p>
        </div>
      )}
    </div>
  )
}
