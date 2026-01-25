import { useRef, useState, useEffect } from 'react'

const COLORS = ['#FFFFFF', '#000000', '#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF', '#00FFFF']
const BRUSH_SIZES = { small: 2, medium: 5, large: 10 }

export default function DrawingCanvas({ onSave, onClose }) {
  const canvasRef = useRef(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [color, setColor] = useState('#FFFFFF')
  const [brushSize, setBrushSize] = useState('medium')
  const [tool, setTool] = useState('brush') // 'brush' or 'eraser'
  const [history, setHistory] = useState([])
  const [historyStep, setHistoryStep] = useState(-1)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    // Set canvas size
    canvas.width = canvas.offsetWidth
    canvas.height = canvas.offsetHeight

    // Set initial background
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = 'transparent'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Save initial state
    saveToHistory()
  }, [])

  const saveToHistory = () => {
    const canvas = canvasRef.current
    if (!canvas) return

    const imageData = canvas.toDataURL()
    const newHistory = history.slice(0, historyStep + 1)
    newHistory.push(imageData)
    setHistory(newHistory)
    setHistoryStep(newHistory.length - 1)
  }

  const undo = () => {
    if (historyStep > 0) {
      const canvas = canvasRef.current
      const ctx = canvas.getContext('2d')
      const img = new Image()
      img.src = history[historyStep - 1]
      img.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(img, 0, 0)
        setHistoryStep(historyStep - 1)
      }
    }
  }

  const clear = () => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    saveToHistory()
  }

  const startDrawing = (e) => {
    setIsDrawing(true)
    draw(e)
  }

  const stopDrawing = () => {
    if (isDrawing) {
      setIsDrawing(false)
      saveToHistory()
    }
  }

  const draw = (e) => {
    if (!isDrawing && e.type !== 'mousedown' && e.type !== 'touchstart') return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const rect = canvas.getBoundingClientRect()

    let x, y
    if (e.type.includes('touch')) {
      x = e.touches[0].clientX - rect.left
      y = e.touches[0].clientY - rect.top
    } else {
      x = e.clientX - rect.left
      y = e.clientY - rect.top
    }

    ctx.lineWidth = BRUSH_SIZES[brushSize]
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out'
      ctx.strokeStyle = 'rgba(0,0,0,1)'
    } else {
      ctx.globalCompositeOperation = 'source-over'
      ctx.strokeStyle = color
    }

    ctx.lineTo(x, y)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(x, y)
  }

  const handleSave = () => {
    const canvas = canvasRef.current
    const dataURL = canvas.toDataURL('image/png')
    onSave(dataURL)
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/95 backdrop-blur-sm flex flex-col" style={{ zIndex: 10050 }}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/10">
        <h2 className="text-white text-xl font-semibold">Draw</h2>
        <div className="flex gap-2">
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-[#0d59f2] text-white rounded-full font-medium hover:bg-[#0d59f2]/90"
          >
            Save
          </button>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
          >
            <span className="material-symbols-outlined text-white">close</span>
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div className="flex-1 relative overflow-hidden">
        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          className="w-full h-full cursor-crosshair"
          style={{ touchAction: 'none' }}
        />
      </div>

      {/* Tools */}
      <div className="p-4 border-t border-white/10 space-y-4">
        {/* Tool Selection */}
        <div className="flex gap-2 justify-center">
          <button
            onClick={() => setTool('brush')}
            className={`px-4 py-2 rounded-full font-medium transition-colors ${
              tool === 'brush'
                ? 'bg-[#0d59f2] text-white'
                : 'bg-white/10 text-white/70 hover:bg-white/20'
            }`}
          >
            <span className="material-symbols-outlined">brush</span>
          </button>
          <button
            onClick={() => setTool('eraser')}
            className={`px-4 py-2 rounded-full font-medium transition-colors ${
              tool === 'eraser'
                ? 'bg-[#0d59f2] text-white'
                : 'bg-white/10 text-white/70 hover:bg-white/20'
            }`}
          >
            <span className="material-symbols-outlined">ink_eraser</span>
          </button>
          <button
            onClick={undo}
            disabled={historyStep <= 0}
            className="px-4 py-2 rounded-full font-medium bg-white/10 text-white/70 hover:bg-white/20 disabled:opacity-30"
          >
            <span className="material-symbols-outlined">undo</span>
          </button>
          <button
            onClick={clear}
            className="px-4 py-2 rounded-full font-medium bg-white/10 text-white/70 hover:bg-white/20"
          >
            <span className="material-symbols-outlined">delete</span>
          </button>
        </div>

        {/* Color Palette */}
        {tool === 'brush' && (
          <div className="flex gap-2 justify-center flex-wrap">
            {COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`w-10 h-10 rounded-full transition-transform ${
                  color === c ? 'ring-2 ring-white scale-110' : ''
                }`}
                style={{ backgroundColor: c, border: c === '#FFFFFF' ? '1px solid #666' : 'none' }}
              />
            ))}
          </div>
        )}

        {/* Brush Size */}
        <div className="flex gap-2 justify-center">
          {Object.keys(BRUSH_SIZES).map((size) => (
            <button
              key={size}
              onClick={() => setBrushSize(size)}
              className={`px-4 py-2 rounded-full font-medium transition-colors capitalize ${
                brushSize === size
                  ? 'bg-[#0d59f2] text-white'
                  : 'bg-white/10 text-white/70 hover:bg-white/20'
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
