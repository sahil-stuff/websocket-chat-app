import { useEffect, useRef, useState } from 'react'

// Available filters
export const FACE_FILTERS = [
  { id: 'none', name: 'None', icon: '❌' },
  { id: 'dog', name: 'Dog', icon: '🐶' },
  { id: 'cat', name: 'Cat', icon: '🐱' },
  { id: 'glasses', name: 'Glasses', icon: '🕶️' },
  { id: 'crown', name: 'Crown', icon: '👑' },
  { id: 'sparkles', name: 'Sparkles', icon: '✨' },
  { id: 'hearts', name: 'Hearts', icon: '💕' },
  { id: 'bunny', name: 'Bunny', icon: '🐰' },
]

export default function FaceFilters({ videoRef, canvasRef, selectedFilter, onFilterChange }) {
  const [isProcessing, setIsProcessing] = useState(false)
  const [faceDetected, setFaceDetected] = useState(false)
  const animationFrameRef = useRef(null)
  const faceDetectorRef = useRef(null)

  useEffect(() => {
    initializeFaceDetection()
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (selectedFilter !== 'none') {
      startProcessing()
    } else {
      stopProcessing()
    }
  }, [selectedFilter])

  const initializeFaceDetection = async () => {
    try {
      // Check if Face Detection API is available
      if ('FaceDetector' in window) {
        faceDetectorRef.current = new window.FaceDetector({
          fastMode: true,
          maxDetectedFaces: 1
        })
      } else {
        console.warn('Face Detection API not available, using fallback')
        // Fallback: Use simple center-face assumption
        faceDetectorRef.current = {
          detect: async () => [{
            boundingBox: {
              x: 0.3,
              y: 0.2,
              width: 0.4,
              height: 0.5
            }
          }]
        }
      }
    } catch (error) {
      console.error('Face detection initialization error:', error)
    }
  }

  const startProcessing = () => {
    if (!videoRef.current || !canvasRef.current) return
    setIsProcessing(true)
    processFrame()
  }

  const stopProcessing = () => {
    setIsProcessing(false)
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
    }
  }

  const processFrame = async () => {
    if (!isProcessing || !videoRef.current || !canvasRef.current) return

    const video = videoRef.current
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')

    // Set canvas size to match video
    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
    }

    // Draw video frame
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

    // Detect faces
    try {
      if (faceDetectorRef.current) {
        const faces = await faceDetectorRef.current.detect(video)
        
        if (faces && faces.length > 0) {
          setFaceDetected(true)
          const face = faces[0]
          
          // Apply selected filter
          applyFilter(ctx, face, canvas.width, canvas.height)
        } else {
          setFaceDetected(false)
        }
      }
    } catch (error) {
      console.error('Face detection error:', error)
    }

    // Continue processing
    animationFrameRef.current = requestAnimationFrame(processFrame)
  }

  const applyFilter = (ctx, face, width, height) => {
    const box = face.boundingBox
    const faceX = box.x * width
    const faceY = box.y * height
    const faceWidth = box.width * width
    const faceHeight = box.height * height

    ctx.save()

    switch (selectedFilter) {
      case 'dog':
        drawDogFilter(ctx, faceX, faceY, faceWidth, faceHeight)
        break
      case 'cat':
        drawCatFilter(ctx, faceX, faceY, faceWidth, faceHeight)
        break
      case 'glasses':
        drawGlassesFilter(ctx, faceX, faceY, faceWidth, faceHeight)
        break
      case 'crown':
        drawCrownFilter(ctx, faceX, faceY, faceWidth, faceHeight)
        break
      case 'sparkles':
        drawSparklesFilter(ctx, faceX, faceY, faceWidth, faceHeight)
        break
      case 'hearts':
        drawHeartsFilter(ctx, faceX, faceY, faceWidth, faceHeight)
        break
      case 'bunny':
        drawBunnyFilter(ctx, faceX, faceY, faceWidth, faceHeight)
        break
    }

    ctx.restore()
  }

  const drawDogFilter = (ctx, x, y, w, h) => {
    // Dog ears
    ctx.fillStyle = '#8B4513'
    // Left ear
    ctx.beginPath()
    ctx.ellipse(x + w * 0.2, y + h * 0.3, w * 0.15, h * 0.25, -0.3, 0, Math.PI * 2)
    ctx.fill()
    // Right ear
    ctx.beginPath()
    ctx.ellipse(x + w * 0.8, y + h * 0.3, w * 0.15, h * 0.25, 0.3, 0, Math.PI * 2)
    ctx.fill()

    // Dog nose
    ctx.fillStyle = '#000000'
    ctx.beginPath()
    ctx.ellipse(x + w * 0.5, y + h * 0.7, w * 0.08, h * 0.06, 0, 0, Math.PI * 2)
    ctx.fill()

    // Dog tongue
    ctx.fillStyle = '#FF69B4'
    ctx.beginPath()
    ctx.ellipse(x + w * 0.5, y + h * 0.85, w * 0.06, h * 0.1, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  const drawCatFilter = (ctx, x, y, w, h) => {
    // Cat ears
    ctx.fillStyle = '#FFA500'
    // Left ear
    ctx.beginPath()
    ctx.moveTo(x + w * 0.2, y + h * 0.1)
    ctx.lineTo(x + w * 0.1, y - h * 0.1)
    ctx.lineTo(x + w * 0.3, y + h * 0.2)
    ctx.closePath()
    ctx.fill()
    // Right ear
    ctx.beginPath()
    ctx.moveTo(x + w * 0.8, y + h * 0.1)
    ctx.lineTo(x + w * 0.9, y - h * 0.1)
    ctx.lineTo(x + w * 0.7, y + h * 0.2)
    ctx.closePath()
    ctx.fill()

    // Cat whiskers
    ctx.strokeStyle = '#000000'
    ctx.lineWidth = 2
    // Left whiskers
    for (let i = 0; i < 3; i++) {
      ctx.beginPath()
      ctx.moveTo(x + w * 0.3, y + h * (0.5 + i * 0.05))
      ctx.lineTo(x, y + h * (0.5 + i * 0.05))
      ctx.stroke()
    }
    // Right whiskers
    for (let i = 0; i < 3; i++) {
      ctx.beginPath()
      ctx.moveTo(x + w * 0.7, y + h * (0.5 + i * 0.05))
      ctx.lineTo(x + w, y + h * (0.5 + i * 0.05))
      ctx.stroke()
    }

    // Cat nose
    ctx.fillStyle = '#FFB6C1'
    ctx.beginPath()
    ctx.moveTo(x + w * 0.5, y + h * 0.65)
    ctx.lineTo(x + w * 0.45, y + h * 0.7)
    ctx.lineTo(x + w * 0.55, y + h * 0.7)
    ctx.closePath()
    ctx.fill()
  }

  const drawGlassesFilter = (ctx, x, y, w, h) => {
    ctx.strokeStyle = '#000000'
    ctx.lineWidth = 4
    ctx.fillStyle = 'rgba(100, 100, 100, 0.3)'

    // Left lens
    ctx.beginPath()
    ctx.ellipse(x + w * 0.3, y + h * 0.4, w * 0.15, h * 0.12, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    // Right lens
    ctx.beginPath()
    ctx.ellipse(x + w * 0.7, y + h * 0.4, w * 0.15, h * 0.12, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    // Bridge
    ctx.beginPath()
    ctx.moveTo(x + w * 0.45, y + h * 0.4)
    ctx.lineTo(x + w * 0.55, y + h * 0.4)
    ctx.stroke()
  }

  const drawCrownFilter = (ctx, x, y, w, h) => {
    ctx.fillStyle = '#FFD700'
    ctx.strokeStyle = '#FFA500'
    ctx.lineWidth = 2

    // Crown base
    ctx.beginPath()
    ctx.moveTo(x + w * 0.2, y - h * 0.1)
    ctx.lineTo(x + w * 0.3, y - h * 0.25)
    ctx.lineTo(x + w * 0.4, y - h * 0.15)
    ctx.lineTo(x + w * 0.5, y - h * 0.3)
    ctx.lineTo(x + w * 0.6, y - h * 0.15)
    ctx.lineTo(x + w * 0.7, y - h * 0.25)
    ctx.lineTo(x + w * 0.8, y - h * 0.1)
    ctx.lineTo(x + w * 0.8, y)
    ctx.lineTo(x + w * 0.2, y)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Jewels
    ctx.fillStyle = '#FF0000'
    ctx.beginPath()
    ctx.arc(x + w * 0.5, y - h * 0.25, w * 0.03, 0, Math.PI * 2)
    ctx.fill()
  }

  const drawSparklesFilter = (ctx, x, y, w, h) => {
    const sparkles = [
      { x: 0.2, y: 0.2, size: 0.05 },
      { x: 0.8, y: 0.3, size: 0.04 },
      { x: 0.5, y: 0.1, size: 0.06 },
      { x: 0.3, y: 0.8, size: 0.04 },
      { x: 0.7, y: 0.7, size: 0.05 },
    ]

    sparkles.forEach(sparkle => {
      const sx = x + w * sparkle.x
      const sy = y + h * sparkle.y
      const size = w * sparkle.size

      ctx.fillStyle = '#FFD700'
      ctx.beginPath()
      ctx.moveTo(sx, sy - size)
      ctx.lineTo(sx + size * 0.3, sy - size * 0.3)
      ctx.lineTo(sx + size, sy)
      ctx.lineTo(sx + size * 0.3, sy + size * 0.3)
      ctx.lineTo(sx, sy + size)
      ctx.lineTo(sx - size * 0.3, sy + size * 0.3)
      ctx.lineTo(sx - size, sy)
      ctx.lineTo(sx - size * 0.3, sy - size * 0.3)
      ctx.closePath()
      ctx.fill()
    })
  }

  const drawHeartsFilter = (ctx, x, y, w, h) => {
    const hearts = [
      { x: 0.2, y: 0.3, size: 0.08 },
      { x: 0.8, y: 0.4, size: 0.07 },
      { x: 0.5, y: 0.2, size: 0.09 },
    ]

    hearts.forEach(heart => {
      const hx = x + w * heart.x
      const hy = y + h * heart.y
      const size = w * heart.size

      ctx.fillStyle = '#FF69B4'
      ctx.beginPath()
      ctx.moveTo(hx, hy + size * 0.3)
      ctx.bezierCurveTo(hx, hy, hx - size * 0.5, hy - size * 0.5, hx - size * 0.5, hy)
      ctx.bezierCurveTo(hx - size * 0.5, hy + size * 0.3, hx, hy + size * 0.7, hx, hy + size)
      ctx.bezierCurveTo(hx, hy + size * 0.7, hx + size * 0.5, hy + size * 0.3, hx + size * 0.5, hy)
      ctx.bezierCurveTo(hx + size * 0.5, hy - size * 0.5, hx, hy, hx, hy + size * 0.3)
      ctx.closePath()
      ctx.fill()
    })
  }

  const drawBunnyFilter = (ctx, x, y, w, h) => {
    // Bunny ears
    ctx.fillStyle = '#FFB6C1'
    // Left ear
    ctx.beginPath()
    ctx.ellipse(x + w * 0.3, y - h * 0.1, w * 0.08, h * 0.3, -0.2, 0, Math.PI * 2)
    ctx.fill()
    // Right ear
    ctx.beginPath()
    ctx.ellipse(x + w * 0.7, y - h * 0.1, w * 0.08, h * 0.3, 0.2, 0, Math.PI * 2)
    ctx.fill()

    // Inner ears
    ctx.fillStyle = '#FFC0CB'
    ctx.beginPath()
    ctx.ellipse(x + w * 0.3, y - h * 0.05, w * 0.04, h * 0.15, -0.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(x + w * 0.7, y - h * 0.05, w * 0.04, h * 0.15, 0.2, 0, Math.PI * 2)
    ctx.fill()

    // Bunny nose
    ctx.fillStyle = '#FFB6C1'
    ctx.beginPath()
    ctx.ellipse(x + w * 0.5, y + h * 0.7, w * 0.05, h * 0.04, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  return null // This component doesn't render anything, it just processes the video
}
