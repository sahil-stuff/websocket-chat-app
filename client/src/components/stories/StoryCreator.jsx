import { useState, useRef } from 'react'
import { useSelector } from 'react-redux'
import storyService from '../../services/storyService'

export default function StoryCreator({ onClose, onCreate }) {
  const { user } = useSelector((state) => state.auth)
  const [activeTab, setActiveTab] = useState('story') // 'post', 'story', 'live'
  const [mediaFile, setMediaFile] = useState(null)
  const [mediaPreview, setMediaPreview] = useState(null)
  const [mediaType, setMediaType] = useState(null)
  const [text, setText] = useState('')
  const [textColor, setTextColor] = useState('#FFFFFF')
  const [textSize, setTextSize] = useState('medium')
  const [backgroundColor, setBackgroundColor] = useState('#000000')
  const [isTextMode, setIsTextMode] = useState(false)
  const [privacy, setPrivacy] = useState('public')
  const [isCreating, setIsCreating] = useState(false)
  const [selectedFilter, setSelectedFilter] = useState('normal')
  const [showTools, setShowTools] = useState(false)
  
  const fileInputRef = useRef(null)
  const cameraInputRef = useRef(null)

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

      // Add content/caption
      if (text) {
        formData.append('content', text)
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

  const bgColors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8',
    '#F7B731', '#5F27CD', '#00D2D3', '#FF6348', '#1DD1A1',
    '#EE5A6F', '#C44569', '#FC427B', '#FC5C65', '#6A89CC',
  ]

  const filters = [
    { name: 'Normal', value: 'normal' },
    { name: 'Vintage', value: 'vintage' },
    { name: 'Vivid', value: 'vivid' },
    { name: 'Mono', value: 'mono' },
    { name: 'Warm', value: 'warm' },
  ]

  const textSizes = {
    small: 'text-lg',
    medium: 'text-2xl',
    large: 'text-4xl'
  }

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-3 sm:p-4 text-white border-b border-white/10">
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
            className="bg-white/10 text-white px-2 sm:px-3 py-2 sm:py-1.5 rounded-full text-xs sm:text-sm focus:outline-none focus:bg-white/20 border border-white/20 min-h-[40px]"
          >
            <option value="public" className="text-black dark:text-slate-900">🌍 Public</option>
            <option value="friends" className="text-black dark:text-slate-900">👥 Friends</option>
            <option value="close_friends" className="text-black dark:text-slate-900">⭐ Close Friends</option>
          </select>

          {/* Post Button */}
          <button
            onClick={handleCreate}
            disabled={(!mediaPreview && !isTextMode) || isCreating}
            className={`px-3 sm:px-4 py-2 sm:py-1.5 rounded-full font-semibold text-xs sm:text-sm transition-colors min-h-[40px] ${
              (mediaPreview || isTextMode) && !isCreating
                ? 'bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white'
                : 'bg-gray-600 cursor-not-allowed text-gray-400'
            }`}
          >
            {isCreating ? 'Sharing...' : 'Share'}
          </button>
        </div>
      </div>

      {/* Tabs - Post/Story/Live */}
      <div className="flex justify-center gap-4 sm:gap-8 p-3 sm:p-4 border-b border-white/10">
        <button
          onClick={() => setActiveTab('post')}
          className={`px-4 py-2 font-medium transition-colors min-h-[44px] ${
            activeTab === 'post' 
              ? 'text-white border-b-2 border-white' 
              : 'text-white/50'
          }`}
        >
          Post
        </button>
        <button
          onClick={() => setActiveTab('story')}
          className={`px-4 py-2 font-medium transition-colors min-h-[44px] ${
            activeTab === 'story' 
              ? 'text-white border-b-2 border-white' 
              : 'text-white/50'
          }`}
        >
          Story
        </button>
        <button
          onClick={() => setActiveTab('live')}
          className={`px-4 py-2 font-medium transition-colors min-h-[44px] ${
            activeTab === 'live' 
              ? 'text-white border-b-2 border-white' 
              : 'text-white/50'
          }`}
          disabled
        >
          Live
        </button>
      </div>

      {/* Mode Selector */}
      <div className="flex justify-center gap-3 sm:gap-4 p-3 sm:p-4">
        <button
          onClick={() => setIsTextMode(false)}
          className={`px-4 sm:px-6 py-2 rounded-full font-medium transition-colors min-h-[44px] ${
            !isTextMode 
              ? 'bg-white text-black' 
              : 'bg-white/10 text-white hover:bg-white/20'
          }`}
        >
          📷 Media
        </button>
        <button
          onClick={() => setIsTextMode(true)}
          className={`px-4 sm:px-6 py-2 rounded-full font-medium transition-colors min-h-[44px] ${
            isTextMode 
              ? 'bg-white text-black' 
              : 'bg-white/10 text-white hover:bg-white/20'
          }`}
        >
          Aa Text
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 flex items-center justify-center p-4 overflow-hidden">
        {isTextMode ? (
          /* Text Mode */
          <div
            className="relative w-full max-w-lg aspect-[9/16] rounded-2xl overflow-hidden shadow-2xl"
            style={{ backgroundColor }}
          >
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type something..."
              className={`w-full h-full p-8 bg-transparent text-center font-bold resize-none focus:outline-none ${textSizes[textSize]}`}
              style={{ 
                color: textColor,
                textShadow: '0 2px 8px rgba(0,0,0,0.5)' 
              }}
              maxLength={280}
            />
            
            {/* Character count */}
            <div className="absolute bottom-4 right-4 text-white/50 text-sm">
              {text.length}/280
            </div>
          </div>
        ) : mediaPreview ? (
          /* Media Preview */
          <div className="relative w-full max-w-lg aspect-[9/16] bg-gray-900 rounded-2xl overflow-hidden shadow-2xl">
            {mediaType === 'image' ? (
              <img
                src={mediaPreview}
                alt="Story preview"
                className={`w-full h-full object-cover ${
                  selectedFilter !== 'normal' ? `filter-${selectedFilter}` : ''
                }`}
              />
            ) : mediaType === 'video' ? (
              <video
                src={mediaPreview}
                className="w-full h-full object-cover"
                controls
              />
            ) : null}

            {/* Text Overlay */}
            {text && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none p-4">
                <p
                  className={`font-bold text-center max-w-md ${textSizes[textSize]}`}
                  style={{
                    color: textColor,
                    textShadow: '0 2px 8px rgba(0,0,0,0.8), 0 0 20px rgba(0,0,0,0.5)'
                  }}
                >
                  {text}
                </p>
              </div>
            )}

            {/* Remove Media Button */}
            <button
              onClick={() => {
                setMediaFile(null)
                setMediaPreview(null)
                setMediaType(null)
              }}
              className="absolute top-4 left-4 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 transition-colors"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        ) : (
          /* Upload Prompt */
          <div className="w-full max-w-lg aspect-[9/16] flex flex-col items-center justify-center gap-6">
            {/* Camera Button */}
            <button
              onClick={() => cameraInputRef.current?.click()}
              className="w-20 h-20 bg-white/10 hover:bg-white/20 border-2 border-white/30 rounded-full flex items-center justify-center transition-colors"
            >
              <span className="material-symbols-outlined text-white text-4xl">photo_camera</span>
            </button>

            {/* Gallery Button */}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-8 py-4 bg-white/10 hover:bg-white/20 border-2 border-dashed border-white/50 rounded-2xl transition-colors"
            >
              <div className="flex flex-col items-center gap-2">
                <span className="material-symbols-outlined text-white text-4xl">photo_library</span>
                <p className="text-white text-lg font-medium">Choose from Gallery</p>
              </div>
            </button>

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
        )}
      </div>

      {/* Tools Bar */}
      <div className="p-4 space-y-4 border-t border-white/10">
        {/* Filter Selection (for images) */}
        {!isTextMode && mediaPreview && mediaType === 'image' && (
          <div className="flex gap-2 overflow-x-auto pb-2">
            {filters.map((filter) => (
              <button
                key={filter.value}
                onClick={() => setSelectedFilter(filter.value)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors flex-shrink-0 ${
                  selectedFilter === filter.value
                    ? 'bg-white text-black'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {filter.name}
              </button>
            ))}
          </div>
        )}

        {/* Background Colors (Text Mode) */}
        {isTextMode && (
          <div className="flex gap-2 overflow-x-auto pb-2">
            {bgColors.map((color) => (
              <button
                key={color}
                onClick={() => setBackgroundColor(color)}
                className={`w-12 h-12 rounded-full flex-shrink-0 transition-transform ${
                  backgroundColor === color ? 'ring-4 ring-white scale-110' : ''
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        )}

        {/* Text Tools */}
        {(text || isTextMode) && (
          <div className="flex items-center gap-4">
            {/* Text Color */}
            <div className="flex items-center gap-2">
              <span className="text-white text-sm">Color:</span>
              <input
                type="color"
                value={textColor}
                onChange={(e) => setTextColor(e.target.value)}
                className="w-10 h-10 rounded-full cursor-pointer"
              />
            </div>

            {/* Text Size */}
            <div className="flex items-center gap-2">
              <span className="text-white text-sm">Size:</span>
              <button
                onClick={() => setTextSize('small')}
                className={`px-3 py-1 rounded-full text-xs ${
                  textSize === 'small' ? 'bg-white text-black' : 'bg-white/10 text-white'
                }`}
              >
                A
              </button>
              <button
                onClick={() => setTextSize('medium')}
                className={`px-3 py-1 rounded-full text-sm ${
                  textSize === 'medium' ? 'bg-white text-black' : 'bg-white/10 text-white'
                }`}
              >
                A
              </button>
              <button
                onClick={() => setTextSize('large')}
                className={`px-3 py-1 rounded-full text-base ${
                  textSize === 'large' ? 'bg-white text-black' : 'bg-white/10 text-white'
                }`}
              >
                A
              </button>
            </div>
          </div>
        )}

        {/* Caption Input (for media mode) */}
        {!isTextMode && (
          <div className="relative">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Add text to your story..."
              className="w-full px-4 py-3 bg-white/10 text-white placeholder-white/50 rounded-full focus:outline-none focus:bg-white/20 border border-white/20"
              maxLength={280}
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-white/30 text-sm">
              {text.length}/280
            </span>
          </div>
        )}

        {/* Tool Icons */}
        <div className="flex items-center justify-around">
          <button className="flex flex-col items-center gap-1 text-white/70 hover:text-white transition-colors">
            <span className="material-symbols-outlined text-2xl">sentiment_satisfied</span>
            <span className="text-xs">Stickers</span>
          </button>
          <button className="flex flex-col items-center gap-1 text-white/70 hover:text-white transition-colors">
            <span className="material-symbols-outlined text-2xl">brush</span>
            <span className="text-xs">Draw</span>
          </button>
          <button className="flex flex-col items-center gap-1 text-white/70 hover:text-white transition-colors">
            <span className="material-symbols-outlined text-2xl">music_note</span>
            <span className="text-xs">Music</span>
          </button>
          <button className="flex flex-col items-center gap-1 text-white/70 hover:text-white transition-colors">
            <span className="material-symbols-outlined text-2xl">location_on</span>
            <span className="text-xs">Location</span>
          </button>
          <button className="flex flex-col items-center gap-1 text-white/70 hover:text-white transition-colors">
            <span className="material-symbols-outlined text-2xl">alternate_email</span>
            <span className="text-xs">Mention</span>
          </button>
        </div>
      </div>
    </div>
  )
}
