import { useState, useRef, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { storyService } from '../../services'

export default function StoryCreator({ onClose, onCreate }) {
  const { user } = useSelector((state) => state.auth)
  const [activeTab, setActiveTab] = useState('story') // 'post', 'story', 'live'
  const [mediaFile, setMediaFile] = useState(null)
  const [mediaPreview, setMediaPreview] = useState(null)
  const [mediaType, setMediaType] = useState(null)
  const [textElements, setTextElements] = useState([]) // Array of text elements
  const [editingIndex, setEditingIndex] = useState(null) // Which text is being edited
  const [draggingIndex, setDraggingIndex] = useState(null) // Which text is being dragged
  const [showDragHandle, setShowDragHandle] = useState(null) // Which text shows drag handle
  const [backgroundColor, setBackgroundColor] = useState('linear-gradient(135deg, #667eea 0%, #764ba2 100%)')
  const [isTextMode, setIsTextMode] = useState(true) // Start with text mode
  const [privacy, setPrivacy] = useState('public')
  const [isCreating, setIsCreating] = useState(false)
  const [selectedFilter, setSelectedFilter] = useState('normal')
  const [showTextEditor, setShowTextEditor] = useState(false)
  const [currentTextColor, setCurrentTextColor] = useState('#FFFFFF')
  const [currentTextSize, setCurrentTextSize] = useState('medium')
  
  const fileInputRef = useRef(null)
  const cameraInputRef = useRef(null)
  const canvasRef = useRef(null)
  const longPressTimer = useRef(null)
  const dragStart = useRef({ x: 0, y: 0 })

  // Handle tap on canvas to create text
  const handleCanvasTap = (e) => {
    // Don't create text if clicking on existing text or UI elements
    if (e.target.closest('.text-element') || e.target.closest('button') || e.target.closest('select')) {
      return
    }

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
    setShowTextEditor(true)
  }

  // Handle text element click for editing
  const handleTextClick = (index, e) => {
    e.stopPropagation()
    clearTimeout(longPressTimer.current)
    setEditingIndex(index)
    setShowTextEditor(true)
    setCurrentTextColor(textElements[index].color)
    setCurrentTextSize(textElements[index].size)
  }

  // Handle long press to show drag handle
  const handleTextMouseDown = (index, e) => {
    e.stopPropagation()
    longPressTimer.current = setTimeout(() => {
      setShowDragHandle(index)
    }, 500)
  }

  const handleTextMouseUp = () => {
    clearTimeout(longPressTimer.current)
  }

  // Handle drag start
  const handleDragStart = (index, e) => {
    e.stopPropagation()
    setDraggingIndex(index)
    dragStart.current = { x: e.clientX, y: e.clientY }
    
    const handleMouseMove = (moveEvent) => {
      if (draggingIndex === null && index !== null) {
        const rect = canvasRef.current.getBoundingClientRect()
        const deltaX = ((moveEvent.clientX - dragStart.current.x) / rect.width) * 100
        const deltaY = ((moveEvent.clientY - dragStart.current.y) / rect.height) * 100

        setTextElements(prev => prev.map((el, i) => 
          i === index ? { ...el, x: el.x + deltaX, y: el.y + deltaY } : el
        ))

        dragStart.current = { x: moveEvent.clientX, y: moveEvent.clientY }
      }
    }

    const handleMouseUp = () => {
      setDraggingIndex(null)
      setShowDragHandle(null)
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }

  // Update text content
  const updateTextContent = (content) => {
    if (editingIndex !== null) {
      setTextElements(prev => prev.map((el, i) => 
        i === editingIndex ? { ...el, content } : el
      ))
    }
  }

  // Update text style
  const updateTextStyle = (updates) => {
    if (editingIndex !== null) {
      setTextElements(prev => prev.map((el, i) => 
        i === editingIndex ? { ...el, ...updates } : el
      ))
    }
  }

  // Delete text element
  const deleteTextElement = (index) => {
    setTextElements(prev => prev.filter((_, i) => i !== index))
    setEditingIndex(null)
    setShowTextEditor(false)
  }

  // Close text editor
  const closeTextEditor = () => {
    // Remove empty text elements
    setTextElements(prev => prev.filter(el => el.content.trim() !== ''))
    setEditingIndex(null)
    setShowTextEditor(false)
  }
  const canvasRef = useRef(null)
  const longPressTimer = useRef(null)
  const dragStart = useRef({ x: 0, y: 0 })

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
    }

    reader.readAsDataURL(file)
  }

  const handleCreate = async () => {
    try {
      setIsCreating(true)
      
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

      // Create story via service
      const response = await storyService.createStory(formData)
      
      if (response.data.success && onCreate) {
        onCreate(response.data.story)
      }
      
      onClose()
    } catch (error) {
      console.error('Failed to create story:', error)
      alert(error.response?.data?.message || 'Failed to create story')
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
    <div className="fixed inset-0 bg-black z-50 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-3 sm:p-4 text-white">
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
          background: isTextMode ? backgroundColor : '#000',
          backgroundImage: mediaPreview && !isTextMode ? `url(${mediaPreview})` : 'none',
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        {/* Text Elements */}
        {textElements.map((element, index) => (
          <div
            key={element.id}
            className="text-element absolute cursor-pointer select-none"
            style={{
              left: `${element.x}%`,
              top: `${element.y}%`,
              transform: `translate(-50%, -50%) ${draggingIndex === index ? 'scale(1.1)' : 'scale(1)'}`,
              transition: draggingIndex === index ? 'none' : 'transform 0.2s',
            }}
            onClick={(e) => handleTextClick(index, e)}
            onMouseDown={(e) => handleTextMouseDown(index, e)}
            onMouseUp={handleTextMouseUp}
            onTouchStart={(e) => handleTextMouseDown(index, e)}
            onTouchEnd={handleTextMouseUp}
          >
            <p
              className={`font-bold text-center whitespace-nowrap pointer-events-none ${
                element.size === 'small' ? 'text-lg' :
                element.size === 'medium' ? 'text-2xl' :
                'text-4xl'
              }`}
              style={{
                color: element.color,
                textShadow: '0 2px 8px rgba(0,0,0,0.8), 0 0 20px rgba(0,0,0,0.5)'
              }}
            >
              {element.content || 'Tap to edit'}
            </p>
            
            {/* Drag Handle */}
            {showDragHandle === index && (
              <div
                className="absolute -right-8 top-1/2 -translate-y-1/2 bg-white/20 backdrop-blur-sm rounded-full p-2 cursor-move"
                onMouseDown={(e) => handleDragStart(index, e)}
                onClick={(e) => e.stopPropagation()}
              >
                <span className="text-white text-xl">⋮⋮</span>
              </div>
            )}
          </div>
        ))}

        {/* Hint Text */}
        {textElements.length === 0 && isTextMode && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <p className="text-white/50 text-lg font-medium">Tap anywhere to add text</p>
          </div>
        )}

        {/* Right Side Tools */}
        <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col gap-3">
          <button 
            onClick={() => setShowTextEditor(!showTextEditor)}
            className="w-12 h-12 bg-purple-500 hover:bg-purple-600 rounded-full flex items-center justify-center transition-colors shadow-lg"
            title="Add Text"
          >
            <span className="material-symbols-outlined text-white">text_fields</span>
          </button>
          <button 
            onClick={() => {
              const currentIndex = bgGradients.indexOf(backgroundColor)
              const nextIndex = (currentIndex + 1) % bgGradients.length
              setBackgroundColor(bgGradients[nextIndex])
            }}
            className="w-12 h-12 bg-purple-500 hover:bg-purple-600 rounded-full flex items-center justify-center transition-colors shadow-lg"
            title="Change Background"
          >
            <span className="material-symbols-outlined text-white">palette</span>
          </button>
          <button 
            onClick={() => cameraInputRef.current?.click()}
            className="w-12 h-12 bg-purple-500 hover:bg-purple-600 rounded-full flex items-center justify-center transition-colors shadow-lg"
            title="Take Photo"
          >
            <span className="material-symbols-outlined text-white">photo_camera</span>
          </button>
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="w-12 h-12 bg-purple-500 hover:bg-purple-600 rounded-full flex items-center justify-center transition-colors shadow-lg"
            title="Choose from Gallery"
          >
            <span className="material-symbols-outlined text-white">photo_library</span>
          </button>
          <button className="w-12 h-12 bg-purple-500 hover:bg-purple-600 rounded-full flex items-center justify-center transition-colors shadow-lg" title="Add Music">
            <span className="material-symbols-outlined text-white">music_note</span>
          </button>
          <button className="w-12 h-12 bg-purple-500 hover:bg-purple-600 rounded-full flex items-center justify-center transition-colors shadow-lg" title="Add Sticker">
            <span className="material-symbols-outlined text-white">sentiment_satisfied</span>
          </button>
          <button className="w-12 h-12 bg-purple-500 hover:bg-purple-600 rounded-full flex items-center justify-center transition-colors shadow-lg" title="Add Location">
            <span className="material-symbols-outlined text-white">location_on</span>
          </button>
          <button className="w-12 h-12 bg-purple-500 hover:bg-purple-600 rounded-full flex items-center justify-center transition-colors shadow-lg" title="Mention Someone">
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
                onClick={() => setSelectedFilter(filter.value)}
                className="flex flex-col items-center gap-2"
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
            onClick={() => cameraInputRef.current?.click()}
            className="w-20 h-20 bg-white rounded-full flex items-center justify-center hover:scale-105 transition-transform shadow-2xl"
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

      {/* Text Editor Panel */}
      {showTextEditor && editingIndex !== null && (
        <div className="fixed inset-x-0 bottom-0 bg-black/95 backdrop-blur-lg p-6 space-y-4 animate-slide-up z-10">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white font-semibold text-lg">Text Editor</h3>
            <div className="flex gap-2">
              <button
                onClick={() => deleteTextElement(editingIndex)}
                className="text-red-400 hover:bg-red-500/20 rounded-full p-2"
              >
                <span className="material-symbols-outlined">delete</span>
              </button>
              <button
                onClick={closeTextEditor}
                className="text-white hover:bg-white/20 rounded-full p-2"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
          </div>

          {/* Color Palette */}
          <div className="flex gap-3 overflow-x-auto pb-2">
            {['#FFFFFF', '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', 
              '#F7B731', '#5F27CD', '#00D2D3', '#FF6348', '#1DD1A1', '#EE5A6F'].map((color) => (
              <button
                key={color}
                onClick={() => {
                  setCurrentTextColor(color)
                  updateTextStyle({ color })
                }}
                className={`w-10 h-10 rounded-full flex-shrink-0 transition-transform ${
                  textElements[editingIndex]?.color === color ? 'ring-4 ring-white scale-110' : ''
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>

          {/* Font Size */}
          <div className="flex items-center gap-2">
            <span className="text-white text-sm mr-2">Size:</span>
            <button
              onClick={() => {
                setCurrentTextSize('small')
                updateTextStyle({ size: 'small' })
              }}
              className={`px-4 py-2 rounded-lg text-xs transition-colors ${
                textElements[editingIndex]?.size === 'small' 
                  ? 'bg-white text-black' 
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              A
            </button>
            <button
              onClick={() => {
                setCurrentTextSize('medium')
                updateTextStyle({ size: 'medium' })
              }}
              className={`px-4 py-2 rounded-lg text-sm transition-colors ${
                textElements[editingIndex]?.size === 'medium' 
                  ? 'bg-white text-black' 
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              A
            </button>
            <button
              onClick={() => {
                setCurrentTextSize('large')
                updateTextStyle({ size: 'large' })
              }}
              className={`px-4 py-2 rounded-lg text-base transition-colors ${
                textElements[editingIndex]?.size === 'large' 
                  ? 'bg-white text-black' 
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              A
            </button>
          </div>

          {/* Text Input */}
          <div className="relative">
            <input
              type="text"
              value={textElements[editingIndex]?.content || ''}
              onChange={(e) => updateTextContent(e.target.value)}
              placeholder="Type your text..."
              className="w-full px-4 py-3 bg-white/10 text-white placeholder-white/50 rounded-lg focus:outline-none focus:bg-white/20 border border-white/20"
              maxLength={280}
              autoFocus
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-white/30 text-sm">
              {(textElements[editingIndex]?.content || '').length}/280
            </span>
          </div>

          {/* Done Button */}
          <button
            onClick={closeTextEditor}
            className="w-full py-3 bg-purple-500 hover:bg-purple-600 text-white rounded-lg font-semibold"
          >
            Done
          </button>
        </div>
      )}
    </div>
  )
}
