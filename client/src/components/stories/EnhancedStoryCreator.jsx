import { useState, useRef, useEffect } from 'react'
import { useSelector } from 'react-redux'
import toast from 'react-hot-toast'
import { storyService } from '../../services'
import { useLayout } from '../../contexts/LayoutContext'
import CameraCapture from './CameraCapture'
import MusicSelector from './MusicSelector'
import LocationPicker from './LocationPicker'
import StickerPicker from './StickerPicker'
import GIFPicker from './GIFPicker'
import DrawingCanvas from './DrawingCanvas'
import MentionPicker from './MentionPicker'

export default function StoryCreator({ onClose, onCreate }) {
  const { user } = useSelector((state) => state.auth)
  const { hideSidebar, showSidebar } = useLayout()
  const [activeTab, setActiveTab] = useState('story') // 'post', 'story', 'live'
  const [mediaFile, setMediaFile] = useState(null)
  const [mediaPreview, setMediaPreview] = useState(null)
  const [mediaType, setMediaType] = useState(null)
  const [textElements, setTextElements] = useState([]) // Array of text elements
  const [editingIndex, setEditingIndex] = useState(null) // Which text is being edited
  const [draggingIndex, setDraggingIndex] = useState(null) // Which text is being dragged
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 }) // Offset from element center
  const [draggingSticker, setDraggingSticker] = useState(null) // Which sticker is being dragged
  const [draggingGif, setDraggingGif] = useState(null) // Which GIF is being dragged
  const [backgroundColor, setBackgroundColor] = useState('linear-gradient(135deg, #667eea 0%, #764ba2 100%)')
  const [isTextMode, setIsTextMode] = useState(true) // Start with text mode
  const [privacy, setPrivacy] = useState('public')
  const [isCreating, setIsCreating] = useState(false)
  const [selectedFilter, setSelectedFilter] = useState('normal')
  const [showTextEditor, setShowTextEditor] = useState(false)
  const [currentTextColor, setCurrentTextColor] = useState('#FFFFFF')
  const [currentTextSize, setCurrentTextSize] = useState('medium')
  const [showCamera, setShowCamera] = useState(false)
  const [showMusicSelector, setShowMusicSelector] = useState(false)
  const [showLocationPicker, setShowLocationPicker] = useState(false)
  const [selectedMusic, setSelectedMusic] = useState(null)
  const [selectedLocation, setSelectedLocation] = useState(null)
  const [showStickerPicker, setShowStickerPicker] = useState(false)
  const [showGIFPicker, setShowGIFPicker] = useState(false)
  const [showDrawingCanvas, setShowDrawingCanvas] = useState(false)
  const [showMentionPicker, setShowMentionPicker] = useState(false)
  const [stickers, setStickers] = useState([])
  const [gifs, setGifs] = useState([])
  const [drawings, setDrawings] = useState([])
  const [mentions, setMentions] = useState([])
  
  const fileInputRef = useRef(null)
  const cameraInputRef = useRef(null)
  const canvasRef = useRef(null)
  const dragStartPos = useRef({ x: 0, y: 0 })
  const isDraggingRef = useRef(false)
  const lastTapRef = useRef({ time: 0, index: null, type: null })

  // Z-Index hierarchy - Set very high to ensure Story Creator is always on top
  const Z_INDEX = {
    BACKGROUND: 9999,
    CANVAS: 10000,
    TEXT_ELEMENTS: 10010,
    TOOL_BUTTONS: 10020,
    INDICATORS: 10030,
    MODALS: 10040,
  }

  // Hide sidebar when story creator opens, show when it closes
  useEffect(() => {
    hideSidebar()
    return () => {
      showSidebar()
    }
  }, [hideSidebar, showSidebar])

  // Handle tap on canvas to create text
  const handleCanvasTap = (e) => {
    // Don't create text if clicking on existing text or UI elements
    if (
      e.target.closest('.text-element') || 
      e.target.closest('button') || 
      e.target.closest('select') || 
      e.target.closest('.text-input-inline') ||
      e.target.closest('.tool-button') ||
      e.target.closest('.filter-button') ||
      e.target.closest('.indicator-badge')
    ) {
      return
    }

    if (!canvasRef.current) return

    const rect = canvasRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100

    // Create new text element
    const newElement = {
      id: Date.now(),
      content: '',
      x,
      y,
      color: currentTextColor,
      size: currentTextSize,
    }

    setTextElements([...textElements, newElement])
    setEditingIndex(textElements.length)
  }

  // Handle text element interaction - IMPROVED: Direct drag + double-tap to delete
  const handleTextMouseDown = (index, e) => {
    e.stopPropagation()
    
    // If already editing, don't start drag
    if (editingIndex === index) return
    
    // Check for double-tap to delete
    const now = Date.now()
    if (
      lastTapRef.current.type === 'text' &&
      lastTapRef.current.index === index &&
      now - lastTapRef.current.time < 300
    ) {
      // Double-tap detected - delete element
      setTextElements(prev => prev.filter((_, i) => i !== index))
      lastTapRef.current = { time: 0, index: null, type: null }
      return
    }
    lastTapRef.current = { time: now, index, type: 'text' }
    
    const rect = canvasRef.current.getBoundingClientRect()
    const element = textElements[index]
    
    // Calculate offset from element center
    const clientX = e.clientX || e.touches?.[0]?.clientX
    const clientY = e.clientY || e.touches?.[0]?.clientY
    
    const elementCenterX = (element.x / 100) * rect.width + rect.left
    const elementCenterY = (element.y / 100) * rect.height + rect.top
    
    setDragOffset({
      x: clientX - elementCenterX,
      y: clientY - elementCenterY
    })
    
    dragStartPos.current = { x: clientX, y: clientY }
    isDraggingRef.current = false
    
    const handleMove = (moveEvent) => {
      const moveX = moveEvent.clientX || moveEvent.touches?.[0]?.clientX
      const moveY = moveEvent.clientY || moveEvent.touches?.[0]?.clientY
      
      // Check if moved more than 5px to distinguish drag from click
      const deltaX = Math.abs(moveX - dragStartPos.current.x)
      const deltaY = Math.abs(moveY - dragStartPos.current.y)
      
      if (deltaX > 5 || deltaY > 5) {
        isDraggingRef.current = true
        setDraggingIndex(index)
      }
      
      if (isDraggingRef.current) {
        const rect = canvasRef.current.getBoundingClientRect()
        
        // Calculate new position with offset
        let newX = ((moveX - rect.left - dragOffset.x) / rect.width) * 100
        let newY = ((moveY - rect.top - dragOffset.y) / rect.height) * 100
        
        // Apply boundaries (5% margin)
        newX = Math.max(5, Math.min(95, newX))
        newY = Math.max(5, Math.min(95, newY))
        
        setTextElements(prev => prev.map((el, i) => 
          i === index ? { ...el, x: newX, y: newY } : el
        ))
      }
    }
    
    const handleEnd = () => {
      // If didn't drag (just clicked), enter edit mode
      if (!isDraggingRef.current) {
        setEditingIndex(index)
        setCurrentTextColor(textElements[index].color)
        setCurrentTextSize(textElements[index].size)
      }
      
      setDraggingIndex(null)
      isDraggingRef.current = false
      
      document.removeEventListener('mousemove', handleMove)
      document.removeEventListener('mouseup', handleEnd)
      document.removeEventListener('touchmove', handleMove)
      document.removeEventListener('touchend', handleEnd)
    }
    
    document.addEventListener('mousemove', handleMove)
    document.addEventListener('mouseup', handleEnd)
    document.addEventListener('touchmove', handleMove, { passive: false })
    document.addEventListener('touchend', handleEnd)
  }

  // Handle sticker drag + double-tap to delete
  const handleStickerMouseDown = (index, e) => {
    e.stopPropagation()
    
    // Check for double-tap to delete
    const now = Date.now()
    if (
      lastTapRef.current.type === 'sticker' &&
      lastTapRef.current.index === index &&
      now - lastTapRef.current.time < 300
    ) {
      setStickers(prev => prev.filter((_, i) => i !== index))
      lastTapRef.current = { time: 0, index: null, type: null }
      return
    }
    lastTapRef.current = { time: now, index, type: 'sticker' }
    
    const rect = canvasRef.current.getBoundingClientRect()
    const sticker = stickers[index]
    
    const clientX = e.clientX || e.touches?.[0]?.clientX
    const clientY = e.clientY || e.touches?.[0]?.clientY
    
    const elementCenterX = (sticker.x / 100) * rect.width + rect.left
    const elementCenterY = (sticker.y / 100) * rect.height + rect.top
    
    const offset = {
      x: clientX - elementCenterX,
      y: clientY - elementCenterY
    }
    
    setDraggingSticker(index)
    
    const handleMove = (moveEvent) => {
      const moveX = moveEvent.clientX || moveEvent.touches?.[0]?.clientX
      const moveY = moveEvent.clientY || moveEvent.touches?.[0]?.clientY
      
      const rect = canvasRef.current.getBoundingClientRect()
      
      let newX = ((moveX - rect.left - offset.x) / rect.width) * 100
      let newY = ((moveY - rect.top - offset.y) / rect.height) * 100
      
      newX = Math.max(5, Math.min(95, newX))
      newY = Math.max(5, Math.min(95, newY))
      
      setStickers(prev => prev.map((s, i) => 
        i === index ? { ...s, x: newX, y: newY } : s
      ))
    }
    
    const handleEnd = () => {
      setDraggingSticker(null)
      document.removeEventListener('mousemove', handleMove)
      document.removeEventListener('mouseup', handleEnd)
      document.removeEventListener('touchmove', handleMove)
      document.removeEventListener('touchend', handleEnd)
    }
    
    document.addEventListener('mousemove', handleMove)
    document.addEventListener('mouseup', handleEnd)
    document.addEventListener('touchmove', handleMove, { passive: false })
    document.addEventListener('touchend', handleEnd)
  }

  // Handle GIF drag + double-tap to delete
  const handleGifMouseDown = (index, e) => {
    e.stopPropagation()
    
    // Check for double-tap to delete
    const now = Date.now()
    if (
      lastTapRef.current.type === 'gif' &&
      lastTapRef.current.index === index &&
      now - lastTapRef.current.time < 300
    ) {
      setGifs(prev => prev.filter((_, i) => i !== index))
      lastTapRef.current = { time: 0, index: null, type: null }
      return
    }
    lastTapRef.current = { time: now, index, type: 'gif' }
    
    const rect = canvasRef.current.getBoundingClientRect()
    const gif = gifs[index]
    
    const clientX = e.clientX || e.touches?.[0]?.clientX
    const clientY = e.clientY || e.touches?.[0]?.clientY
    
    const elementCenterX = (gif.x / 100) * rect.width + rect.left
    const elementCenterY = (gif.y / 100) * rect.height + rect.top
    
    const offset = {
      x: clientX - elementCenterX,
      y: clientY - elementCenterY
    }
    
    setDraggingGif(index)
    
    const handleMove = (moveEvent) => {
      const moveX = moveEvent.clientX || moveEvent.touches?.[0]?.clientX
      const moveY = moveEvent.clientY || moveEvent.touches?.[0]?.clientY
      
      const rect = canvasRef.current.getBoundingClientRect()
      
      let newX = ((moveX - rect.left - offset.x) / rect.width) * 100
      let newY = ((moveY - rect.top - offset.y) / rect.height) * 100
      
      newX = Math.max(5, Math.min(95, newX))
      newY = Math.max(5, Math.min(95, newY))
      
      setGifs(prev => prev.map((g, i) => 
        i === index ? { ...g, x: newX, y: newY } : g
      ))
    }
    
    const handleEnd = () => {
      setDraggingGif(null)
      document.removeEventListener('mousemove', handleMove)
      document.removeEventListener('mouseup', handleEnd)
      document.removeEventListener('touchmove', handleMove)
      document.removeEventListener('touchend', handleEnd)
    }
    
    document.addEventListener('mousemove', handleMove)
    document.addEventListener('mouseup', handleEnd)
    document.addEventListener('touchmove', handleMove, { passive: false })
    document.addEventListener('touchend', handleEnd)
  }

  // Update text content
  const updateTextContent = (content) => {
    if (editingIndex !== null) {
      setTextElements(prev => prev.map((el, i) => 
        i === editingIndex ? { ...el, content } : el
      ))
    }
  }

  // Finish editing (when clicking outside or pressing Enter)
  const finishEditing = () => {
    // Remove empty text elements
    setTextElements(prev => prev.filter(el => el.content.trim() !== ''))
    setEditingIndex(null)
  }

  const handleFileSelect = (e) => {
    const file = e.target.files[0]
    if (!file) return

    setMediaFile(file)
    const reader = new FileReader()

    reader.onloadend = () => {
      setMediaPreview(reader.result)
      if (file.type.startsWith('image/')) {
        setMediaType('image')
      } else if (file.type.startsWith('video/')) {
        setMediaType('video')
      }
      setIsTextMode(false) // Switch to media mode to show the uploaded image
    }

    reader.readAsDataURL(file)
  }

  const handleCameraCapture = (captureData) => {
    setMediaFile(captureData.file)
    setMediaPreview(captureData.url)
    setMediaType(captureData.type)
    setIsTextMode(false)
    setShowCamera(false)
  }

  const handleStickerSelect = (sticker) => {
    const newSticker = {
      id: Date.now(),
      content: sticker,
      x: 50, // Center
      y: 50,
      size: 60
    }
    setStickers([...stickers, newSticker])
  }

  const handleGIFSelect = (gif) => {
    const newGIF = {
      id: Date.now(),
      url: gif.url,
      x: 50,
      y: 50,
      width: 200,
      height: 200
    }
    setGifs([...gifs, newGIF])
  }

  const handleDrawingSave = (drawingDataURL) => {
    const newDrawing = {
      id: Date.now(),
      dataURL: drawingDataURL,
      x: 0,
      y: 0,
      width: 100,
      height: 100
    }
    setDrawings([...drawings, newDrawing])
  }

  const handleMentionSelect = (mentionedUser) => {
    const newMention = {
      id: Date.now(),
      userId: mentionedUser.id,
      username: mentionedUser.username,
      handle: mentionedUser.handle,
      x: 50,
      y: 50
    }
    setMentions([...mentions, newMention])
    
    // Also add as text element
    const newElement = {
      id: Date.now(),
      content: `@${mentionedUser.handle || mentionedUser.username}`,
      x: 50,
      y: 50,
      color: '#0d59f2',
      size: 'medium',
    }
    setTextElements([...textElements, newElement])
  }

  const handleCreate = async () => {
    try {
      setIsCreating(true)
      
      // Validation: Must have either media or text
      if (!mediaFile && textElements.length === 0) {
        toast.error('Please add some text or media to your story')
        setIsCreating(false)
        return
      }
      
      const formData = new FormData()
      
      // Add media file if not text mode
      if (!isTextMode && mediaFile) {
        formData.append('media', mediaFile)
        formData.append('type', mediaType)
      } else {
        formData.append('type', 'text')
      }

      // Add text elements as JSON
      if (textElements.length > 0) {
        const textContent = textElements.map(el => el.content).join(' ')
        formData.append('content', textContent)
        formData.append('textElements', JSON.stringify(textElements))
      } else if (isTextMode) {
        // For text mode without text elements, add a default content
        formData.append('content', 'Story')
      }

      // Add privacy
      formData.append('privacy', privacy)

      // Add background color for text mode
      if (isTextMode) {
        formData.append('backgroundColor', backgroundColor)
      }

      // Add filter
      if (selectedFilter !== 'normal') {
        formData.append('filter', selectedFilter)
      }

      // Add music if selected
      if (selectedMusic) {
        formData.append('music', JSON.stringify(selectedMusic))
      }

      // Add location if selected
      if (selectedLocation) {
        formData.append('location', JSON.stringify(selectedLocation))
      }

      // Add stickers if any
      if (stickers.length > 0) {
        formData.append('stickers', JSON.stringify(stickers))
      }

      // Add GIFs if any
      if (gifs.length > 0) {
        formData.append('gifs', JSON.stringify(gifs))
      }

      // Add drawings if any
      if (drawings.length > 0) {
        formData.append('drawings', JSON.stringify(drawings))
      }

      // Add mentions if any
      if (mentions.length > 0) {
        formData.append('mentions', JSON.stringify(mentions))
      }

      console.log('Creating story with formData:', {
        type: formData.get('type'),
        content: formData.get('content'),
        privacy: formData.get('privacy'),
        hasMedia: !!mediaFile,
        textElementsCount: textElements.length
      })

      // Create story via service
      const response = await storyService.createStory(formData)
      
      console.log('Story creation response:', response)
      
      if (response.data.success && onCreate) {
        onCreate(response.data.story)
      }
      
      onClose()
    } catch (error) {
      console.error('Failed to create story:', error)
      console.error('Error details:', error.response?.data)
      toast.error(error.response?.data?.message || error.message || 'Failed to create story')
    } finally {
      setIsCreating(false)
    }
  }

  const bgGradients = [
    'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
  ]

  const filters = [
    { name: 'Normal', value: 'normal', color: '#FFFFFF' },
    { name: 'Vintage', value: 'vintage', color: '#D4A574' },
    { name: 'Vivid', value: 'vivid', color: '#FF6B6B' },
    { name: 'Mono', value: 'mono', color: '#808080' },
    { name: 'Warm', value: 'warm', color: '#FFD700' },
  ]

  const textSizes = {
    small: 'text-lg',
    medium: 'text-2xl',
    large: 'text-4xl'
  }

  return (
    <>
      <div className="fixed inset-0 bg-black flex flex-col" style={{ zIndex: Z_INDEX.BACKGROUND }}>
      {/* Header */}
      <div className="flex items-center justify-between p-3 sm:p-4 text-white" style={{ zIndex: Z_INDEX.TOOL_BUTTONS }}>
        <button
          onClick={onClose}
          className="text-white hover:bg-white/20 rounded-full p-2 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
          disabled={isCreating}
        >
          <span className="material-symbols-outlined">close</span>
        </button>
        
        <div className="flex items-center gap-1 sm:gap-2">
          {/* Privacy Selector */}
          <select
            value={privacy}
            onChange={(e) => setPrivacy(e.target.value)}
            className="bg-[#0d59f2] text-white px-3 sm:px-4 py-2 rounded-full text-xs sm:text-sm focus:outline-none hover:bg-[#0d59f2]/90 border-none min-h-[40px]"
          >
            <option value="public" className="text-black dark:text-slate-900">🌍 Public</option>
            <option value="friends" className="text-black dark:text-slate-900">👥 Friends</option>
            <option value="close_friends" className="text-black dark:text-slate-900">⭐ Close Friends</option>
          </select>

          {/* Share Button */}
          <button
            onClick={handleCreate}
            disabled={(!mediaPreview && textElements.length === 0) || isCreating}
            className={`px-3 sm:px-4 py-2 rounded-full font-semibold text-xs sm:text-sm transition-colors min-h-[40px] ${
              (mediaPreview || textElements.length > 0) && !isCreating
                ? 'bg-white text-black hover:bg-white/90'
                : 'bg-gray-600 cursor-not-allowed text-gray-400'
            }`}
          >
            {isCreating ? 'Sharing...' : 'Share'}
          </button>
        </div>
      </div>

      {/* Main Content Area with Gradient Background */}
      <div 
        ref={canvasRef}
        onClick={handleCanvasTap}
        className="flex-1 relative overflow-hidden cursor-crosshair"
        style={{ 
          zIndex: Z_INDEX.CANVAS,
          ...(mediaPreview && !isTextMode ? {
            backgroundColor: '#000',
            backgroundImage: `url(${mediaPreview})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center'
          } : isTextMode ? {
            backgroundImage: backgroundColor
          } : {
            backgroundColor: 'transparent'
          })
        }}
      >
        {/* Text Elements - IMPROVED: Direct drag without long-press or drag handle */}
        {textElements.map((element, index) => (
          <div
            key={element.id}
            className="text-element absolute select-none"
            style={{
              left: `${element.x}%`,
              top: `${element.y}%`,
              transform: `translate(-50%, -50%) ${draggingIndex === index ? 'scale(1.1)' : 'scale(1)'}`,
              transition: draggingIndex === index ? 'none' : 'transform 0.15s ease-out',
              filter: draggingIndex === index ? 'drop-shadow(0 8px 16px rgba(0,0,0,0.6))' : 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))',
              cursor: editingIndex === index ? 'text' : (draggingIndex === index ? 'grabbing' : 'grab'),
              zIndex: draggingIndex === index ? Z_INDEX.TEXT_ELEMENTS + 100 : Z_INDEX.TEXT_ELEMENTS,
              touchAction: 'none',
            }}
            onMouseDown={(e) => handleTextMouseDown(index, e)}
            onTouchStart={(e) => handleTextMouseDown(index, e)}
          >
            {editingIndex === index ? (
              /* Inline Editable Input - Only cursor visible */
              <input
                type="text"
                value={element.content}
                onChange={(e) => updateTextContent(e.target.value)}
                onBlur={finishEditing}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    finishEditing()
                  }
                }}
                autoFocus
                className={`text-input-inline bg-transparent border-none outline-none text-center font-bold ${
                  element.size === 'small' ? 'text-lg' :
                  element.size === 'medium' ? 'text-2xl' :
                  'text-4xl'
                }`}
                style={{
                  color: element.color,
                  textShadow: '0 2px 8px rgba(0,0,0,0.8), 0 0 20px rgba(0,0,0,0.5)',
                  minWidth: '20px',
                  width: `${Math.max(element.content.length * 0.6, 1)}em`,
                  caretColor: element.color,
                }}
                maxLength={280}
              />
            ) : (
              /* Display Text - Click to edit, drag to move */
              <p
                className={`font-bold text-center whitespace-nowrap ${
                  element.size === 'small' ? 'text-lg' :
                  element.size === 'medium' ? 'text-2xl' :
                  'text-4xl'
                }`}
                style={{
                  color: element.color,
                  textShadow: '0 2px 8px rgba(0,0,0,0.8), 0 0 20px rgba(0,0,0,0.5)',
                  userSelect: 'none',
                  WebkitUserSelect: 'none',
                }}
              >
                {element.content}
              </p>
            )}
          </div>
        ))}

        {/* Hint Text */}
        {textElements.length === 0 && isTextMode && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <p className="text-white/50 text-lg font-medium">Tap anywhere to add text</p>
          </div>
        )}

        {/* Stickers - Now draggable */}
        {stickers.map((sticker, index) => (
          <div
            key={sticker.id}
            className="absolute select-none"
            style={{
              left: `${sticker.x}%`,
              top: `${sticker.y}%`,
              transform: `translate(-50%, -50%) ${draggingSticker === index ? 'scale(1.1)' : 'scale(1)'}`,
              transition: draggingSticker === index ? 'none' : 'transform 0.15s ease-out',
              fontSize: `${sticker.size}px`,
              filter: draggingSticker === index ? 'drop-shadow(0 8px 16px rgba(0,0,0,0.6))' : 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))',
              cursor: draggingSticker === index ? 'grabbing' : 'grab',
              zIndex: draggingSticker === index ? Z_INDEX.TEXT_ELEMENTS + 100 : Z_INDEX.TEXT_ELEMENTS,
              touchAction: 'none',
            }}
            onMouseDown={(e) => handleStickerMouseDown(index, e)}
            onTouchStart={(e) => handleStickerMouseDown(index, e)}
          >
            {sticker.content}
          </div>
        ))}

        {/* GIFs - Now draggable */}
        {gifs.map((gif, index) => (
          <div
            key={gif.id}
            className="absolute select-none"
            style={{
              left: `${gif.x}%`,
              top: `${gif.y}%`,
              transform: `translate(-50%, -50%) ${draggingGif === index ? 'scale(1.1)' : 'scale(1)'}`,
              transition: draggingGif === index ? 'none' : 'transform 0.15s ease-out',
              filter: draggingGif === index ? 'drop-shadow(0 8px 16px rgba(0,0,0,0.6))' : 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))',
              cursor: draggingGif === index ? 'grabbing' : 'grab',
              zIndex: draggingGif === index ? Z_INDEX.TEXT_ELEMENTS + 100 : Z_INDEX.TEXT_ELEMENTS,
              touchAction: 'none',
            }}
            onMouseDown={(e) => handleGifMouseDown(index, e)}
            onTouchStart={(e) => handleGifMouseDown(index, e)}
          >
            <img
              src={gif.url}
              alt="GIF"
              style={{
                width: `${gif.width}px`,
                height: `${gif.height}px`,
                borderRadius: '8px',
                pointerEvents: 'none',
              }}
            />
          </div>
        ))}

        {/* Drawings */}
        {drawings.map((drawing) => (
          <div
            key={drawing.id}
            className="absolute pointer-events-none"
            style={{
              left: `${drawing.x}%`,
              top: `${drawing.y}%`,
              width: `${drawing.width}%`,
              height: `${drawing.height}%`,
              zIndex: Z_INDEX.TEXT_ELEMENTS
            }}
          >
            <img
              src={drawing.dataURL}
              alt="Drawing"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain'
              }}
            />
          </div>
        ))}

        {/* Music Indicator */}
        {selectedMusic && (
          <div className="indicator-badge absolute top-4 left-4 bg-black/60 backdrop-blur-sm rounded-full px-4 py-2 flex items-center gap-2">
            <span className="material-symbols-outlined text-white text-sm">music_note</span>
            <span className="text-white text-sm font-medium">{selectedMusic.name}</span>
            <button
              onClick={(e) => {
                e.stopPropagation()
                setSelectedMusic(null)
              }}
              className="ml-2 text-white/60 hover:text-white"
            >
              <span className="material-symbols-outlined text-sm">close</span>
            </button>
          </div>
        )}

        {/* Location Indicator */}
        {selectedLocation && (
          <div className="indicator-badge absolute top-16 left-4 bg-black/60 backdrop-blur-sm rounded-full px-4 py-2 flex items-center gap-2">
            <span className="material-symbols-outlined text-white text-sm">location_on</span>
            <span className="text-white text-sm font-medium truncate max-w-[200px]">
              {selectedLocation?.name ? selectedLocation.name.split(',')[0] : 'Location'}
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation()
                setSelectedLocation(null)
              }}
              className="ml-2 text-white/60 hover:text-white"
            >
              <span className="material-symbols-outlined text-sm">close</span>
            </button>
          </div>
        )}

        {/* Right Side Tools */}
        <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col gap-3" style={{ zIndex: Z_INDEX.TOOL_BUTTONS }}>
          {/* Text Color Picker */}
          <div className="relative group tool-button">
            <button 
              onClick={(e) => {
                e.stopPropagation()
                console.log('Color picker clicked')
              }}
              className="w-12 h-12 bg-purple-500 hover:bg-purple-600 rounded-full flex items-center justify-center transition-colors shadow-lg"
              title="Text Color"
            >
              <div className="w-6 h-6 rounded-full border-2 border-white" style={{ backgroundColor: currentTextColor }} />
            </button>
            {/* Color Palette Popup */}
            <div className="absolute right-14 top-0 hidden group-hover:flex flex-wrap w-48 bg-black/90 backdrop-blur-lg rounded-lg p-3 gap-2 z-20">
              {['#FFFFFF', '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', 
                '#F7B731', '#5F27CD', '#00D2D3', '#FF6348', '#1DD1A1', '#EE5A6F'].map((color) => (
                <button
                  key={color}
                  onClick={(e) => {
                    e.stopPropagation()
                    console.log('Color selected:', color)
                    setCurrentTextColor(color)
                    if (editingIndex !== null) {
                      setTextElements(prev => prev.map((el, i) => 
                        i === editingIndex ? { ...el, color } : el
                      ))
                    }
                  }}
                  className={`w-8 h-8 rounded-full transition-transform ${
                    currentTextColor === color ? 'ring-2 ring-white scale-110' : ''
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          {/* Text Size */}
          <div className="relative group tool-button">
            <button 
              onClick={(e) => {
                e.stopPropagation()
                console.log('Size picker clicked')
              }}
              className="w-12 h-12 bg-purple-500 hover:bg-purple-600 rounded-full flex items-center justify-center transition-colors shadow-lg"
              title="Text Size"
            >
              <span className="material-symbols-outlined text-white">format_size</span>
            </button>
            {/* Size Options Popup */}
            <div className="absolute right-14 top-0 hidden group-hover:flex flex-col bg-black/90 backdrop-blur-lg rounded-lg p-2 gap-1 z-20">
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  console.log('Small size selected')
                  setCurrentTextSize('small')
                  if (editingIndex !== null) {
                    setTextElements(prev => prev.map((el, i) => 
                      i === editingIndex ? { ...el, size: 'small' } : el
                    ))
                  }
                }}
                className={`px-4 py-2 rounded text-xs ${
                  currentTextSize === 'small' ? 'bg-white text-black' : 'text-white hover:bg-white/20'
                }`}
              >
                Small
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  console.log('Medium size selected')
                  setCurrentTextSize('medium')
                  if (editingIndex !== null) {
                    setTextElements(prev => prev.map((el, i) => 
                      i === editingIndex ? { ...el, size: 'medium' } : el
                    ))
                  }
                }}
                className={`px-4 py-2 rounded text-sm ${
                  currentTextSize === 'medium' ? 'bg-white text-black' : 'text-white hover:bg-white/20'
                }`}
              >
                Medium
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  console.log('Large size selected')
                  setCurrentTextSize('large')
                  if (editingIndex !== null) {
                    setTextElements(prev => prev.map((el, i) => 
                      i === editingIndex ? { ...el, size: 'large' } : el
                    ))
                  }
                }}
                className={`px-4 py-2 rounded text-base ${
                  currentTextSize === 'large' ? 'bg-white text-black' : 'text-white hover:bg-white/20'
                }`}
              >
                Large
              </button>
            </div>
          </div>

          <button 
            onClick={(e) => {
              e.stopPropagation()
              console.log('Background button clicked')
              const currentIndex = bgGradients.indexOf(backgroundColor)
              const nextIndex = (currentIndex + 1) % bgGradients.length
              setBackgroundColor(bgGradients[nextIndex])
            }}
            className="tool-button w-12 h-12 bg-purple-500 hover:bg-purple-600 rounded-full flex items-center justify-center transition-colors shadow-lg"
            title="Change Background"
          >
            <span className="material-symbols-outlined text-white">palette</span>
          </button>
          <button 
            onClick={(e) => {
              e.stopPropagation()
              console.log('Camera button clicked, current state:', showCamera)
              setShowCamera(true)
              console.log('Camera state set to true')
            }}
            className="tool-button w-12 h-12 bg-purple-500 hover:bg-purple-600 rounded-full flex items-center justify-center transition-colors shadow-lg"
            title="Take Photo"
          >
            <span className="material-symbols-outlined text-white">photo_camera</span>
          </button>
          <button 
            onClick={(e) => {
              e.stopPropagation()
              console.log('Gallery button clicked')
              fileInputRef.current?.click()
            }}
            className="tool-button w-12 h-12 bg-purple-500 hover:bg-purple-600 rounded-full flex items-center justify-center transition-colors shadow-lg"
            title="Choose from Gallery"
          >
            <span className="material-symbols-outlined text-white">photo_library</span>
          </button>
          <button 
            onClick={(e) => {
              e.stopPropagation()
              console.log('Music button clicked, current state:', showMusicSelector)
              setShowMusicSelector(true)
              console.log('Music state set to true')
            }}
            className={`tool-button w-12 h-12 rounded-full flex items-center justify-center transition-colors shadow-lg ${
              selectedMusic ? 'bg-[#0d59f2] ring-2 ring-white' : 'bg-purple-500 hover:bg-purple-600'
            }`}
            title="Add Music"
          >
            <span className="material-symbols-outlined text-white">music_note</span>
          </button>
          <button 
            onClick={(e) => {
              e.stopPropagation()
              console.log('🎨 Sticker button clicked')
              setShowStickerPicker(true)
            }}
            className="tool-button w-12 h-12 bg-purple-500 hover:bg-purple-600 rounded-full flex items-center justify-center transition-colors shadow-lg"
            title="Add Sticker"
          >
            <span className="material-symbols-outlined text-white">sentiment_satisfied</span>
          </button>
          <button 
            onClick={(e) => {
              e.stopPropagation()
              console.log('🎬 GIF button clicked')
              setShowGIFPicker(true)
            }}
            className="tool-button w-12 h-12 bg-purple-500 hover:bg-purple-600 rounded-full flex items-center justify-center transition-colors shadow-lg"
            title="Add GIF"
          >
            <span className="material-symbols-outlined text-white">gif_box</span>
          </button>
          <button 
            onClick={(e) => {
              e.stopPropagation()
              console.log('✏️ Drawing button clicked')
              setShowDrawingCanvas(true)
            }}
            className="tool-button w-12 h-12 bg-purple-500 hover:bg-purple-600 rounded-full flex items-center justify-center transition-colors shadow-lg"
            title="Draw"
          >
            <span className="material-symbols-outlined text-white">draw</span>
          </button>
          <button 
            onClick={(e) => {
              e.stopPropagation()
              console.log('📍 Location button clicked')
              setShowLocationPicker(true)
            }}
            className={`tool-button w-12 h-12 rounded-full flex items-center justify-center transition-colors shadow-lg ${
              selectedLocation ? 'bg-[#0d59f2] ring-2 ring-white' : 'bg-purple-500 hover:bg-purple-600'
            }`}
            title="Add Location"
          >
            <span className="material-symbols-outlined text-white">location_on</span>
          </button>
          <button 
            onClick={(e) => {
              e.stopPropagation()
              console.log('👤 Mention button clicked')
              setShowMentionPicker(true)
            }}
            className="tool-button w-12 h-12 bg-purple-500 hover:bg-purple-600 rounded-full flex items-center justify-center transition-colors shadow-lg"
            title="Mention Someone"
          >
            <span className="material-symbols-outlined text-white">alternate_email</span>
          </button>
        </div>

        {/* Bottom Section */}
        <div className="absolute bottom-0 left-0 right-0 p-6 flex flex-col items-center gap-6">
          {/* Filter Circles */}
          <div className="flex gap-4 items-center">
            {filters.map((filter) => (
              <button
                key={filter.value}
                onClick={(e) => {
                  e.stopPropagation()
                  console.log('Filter selected:', filter.value)
                  setSelectedFilter(filter.value)
                }}
                className="filter-button flex flex-col items-center gap-2"
              >
                <div 
                  className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
                    selectedFilter === filter.value 
                      ? 'ring-4 ring-white scale-110' 
                      : 'ring-2 ring-white/50'
                  }`}
                  style={{ backgroundColor: filter.color }}
                />
                <span className="text-white text-xs font-medium">{filter.name.toUpperCase()}</span>
              </button>
            ))}
          </div>

          {/* Capture Button */}
          <button
            onClick={(e) => {
              e.stopPropagation()
              console.log('Capture button clicked')
              setShowCamera(true)
            }}
            className="filter-button w-20 h-20 bg-white rounded-full flex items-center justify-center hover:scale-105 transition-transform shadow-2xl"
          >
            <div className="w-16 h-16 border-4 border-black rounded-full" />
          </button>

          {/* Tabs */}
          <div className="flex gap-8">
            <button
              onClick={() => setActiveTab('post')}
              className={`text-sm font-medium transition-colors ${
                activeTab === 'post' ? 'text-white' : 'text-white/50'
              }`}
            >
              Post
            </button>
            <button
              onClick={() => setActiveTab('story')}
              className={`text-sm font-medium transition-colors ${
                activeTab === 'story' ? 'text-white' : 'text-white/50'
              }`}
            >
              Story
            </button>
            <button
              onClick={() => setActiveTab('live')}
              className={`text-sm font-medium transition-colors ${
                activeTab === 'live' ? 'text-white' : 'text-white/50'
              }`}
              disabled
            >
              Live
            </button>
          </div>

          {/* Share Story Button */}
          <button
            onClick={handleCreate}
            disabled={(!mediaPreview && textElements.length === 0) || isCreating}
            className={`px-8 py-3 rounded-full font-semibold text-sm transition-all flex items-center gap-2 ${
              (mediaPreview || textElements.length > 0) && !isCreating
                ? 'bg-purple-500 hover:bg-purple-600 text-white'
                : 'bg-gray-600 cursor-not-allowed text-gray-400'
            }`}
          >
            <span className="material-symbols-outlined">share</span>
            {isCreating ? 'Sharing...' : 'Share Story'}
          </button>
        </div>

        {/* Hidden File Inputs */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*,video/*"
          capture="environment"
          onChange={handleFileSelect}
          className="hidden"
        />
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>
    </div>

      {/* Camera Capture Modal - Render AFTER main content */}
      {showCamera && (
        <div style={{ zIndex: Z_INDEX.MODALS }}>
          <CameraCapture
            onCapture={handleCameraCapture}
            onClose={() => setShowCamera(false)}
          />
        </div>
      )}

      {/* Music Selector Modal - Render AFTER main content */}
      {showMusicSelector && (
        <div style={{ zIndex: Z_INDEX.MODALS }}>
          <MusicSelector
            selectedMusic={selectedMusic}
            onSelect={setSelectedMusic}
            onClose={() => setShowMusicSelector(false)}
          />
        </div>
      )}

      {/* Location Picker Modal - Render AFTER main content */}
      {showLocationPicker && (
        <div style={{ zIndex: Z_INDEX.MODALS }}>
          <LocationPicker
            selectedLocation={selectedLocation}
            onSelect={setSelectedLocation}
            onClose={() => setShowLocationPicker(false)}
          />
        </div>
      )}

      {/* Sticker Picker Modal */}
      {showStickerPicker && (
        <div style={{ zIndex: Z_INDEX.MODALS }}>
          <StickerPicker
            onSelect={handleStickerSelect}
            onClose={() => setShowStickerPicker(false)}
          />
        </div>
      )}

      {/* GIF Picker Modal */}
      {showGIFPicker && (
        <div style={{ zIndex: Z_INDEX.MODALS }}>
          <GIFPicker
            onSelect={handleGIFSelect}
            onClose={() => setShowGIFPicker(false)}
          />
        </div>
      )}

      {/* Drawing Canvas Modal */}
      {showDrawingCanvas && (
        <div style={{ zIndex: Z_INDEX.MODALS }}>
          <DrawingCanvas
            onSave={handleDrawingSave}
            onClose={() => setShowDrawingCanvas(false)}
          />
        </div>
      )}

      {/* Mention Picker Modal */}
      {showMentionPicker && (
        <div style={{ zIndex: Z_INDEX.MODALS }}>
          <MentionPicker
            onSelect={handleMentionSelect}
            onClose={() => setShowMentionPicker(false)}
          />
        </div>
      )}
    </>
  )
}
