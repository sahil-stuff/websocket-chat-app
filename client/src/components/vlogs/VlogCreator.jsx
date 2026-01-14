import { useState, useRef } from 'react'
import { useSelector } from 'react-redux'
import axios from 'axios'

const CATEGORIES = [
  'Technology',
  'Gaming',
  'Art & Design',
  'Music',
  'Sports',
  'Education',
  'Cooking',
  'Travel',
  'Lifestyle',
  'Comedy',
  'News',
  'Other',
]

const PRIVACY_OPTIONS = [
  { value: 'public', label: 'Public', icon: 'public', description: 'Anyone can watch' },
  { value: 'unlisted', label: 'Unlisted', icon: 'link', description: 'Only with link' },
  { value: 'private', label: 'Private', icon: 'lock', description: 'Only you' },
]

export default function VlogCreator({ isOpen, onClose, onVlogCreated }) {
  const { token } = useSelector((state) => state.auth)
  const [step, setStep] = useState(1) // 1: Upload, 2: Details
  const [videoFile, setVideoFile] = useState(null)
  const [videoPreview, setVideoPreview] = useState(null)
  const [thumbnailFile, setThumbnailFile] = useState(null)
  const [thumbnailPreview, setThumbnailPreview] = useState(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('Other')
  const [tags, setTags] = useState('')
  const [privacy, setPrivacy] = useState('public')
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [error, setError] = useState('')
  
  const videoInputRef = useRef(null)
  const thumbnailInputRef = useRef(null)
  const videoRef = useRef(null)

  const handleVideoSelect = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Check file type
    if (!file.type.startsWith('video/')) {
      setError('Please select a valid video file')
      return
    }

    // Check file size (500MB max)
    if (file.size > 500 * 1024 * 1024) {
      setError('Video file must be less than 500MB')
      return
    }

    setError('')
    setVideoFile(file)
    setVideoPreview(URL.createObjectURL(file))
    setStep(2)
  }

  const handleThumbnailSelect = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file')
      return
    }

    setThumbnailFile(file)
    setThumbnailPreview(URL.createObjectURL(file))
  }

  const captureThumbnail = () => {
    if (!videoRef.current) return

    const video = videoRef.current
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], 'thumbnail.jpg', { type: 'image/jpeg' })
        setThumbnailFile(file)
        setThumbnailPreview(URL.createObjectURL(blob))
      }
    }, 'image/jpeg', 0.9)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!videoFile || !title.trim()) {
      setError('Please provide a video and title')
      return
    }

    setUploading(true)
    setError('')

    try {
      const formData = new FormData()
      formData.append('video', videoFile)
      if (thumbnailFile) {
        formData.append('thumbnail', thumbnailFile)
      }
      formData.append('title', title.trim())
      formData.append('description', description.trim())
      formData.append('category', category)
      formData.append('tags', tags)
      formData.append('privacy', privacy)

      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/vlogs`,
        formData,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'multipart/form-data',
          },
          onUploadProgress: (progressEvent) => {
            const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total)
            setUploadProgress(progress)
          },
        }
      )

      onVlogCreated?.(response.data.vlog)
      handleClose()
    } catch (err) {
      console.error('Upload error:', err)
      setError(err.response?.data?.message || 'Failed to upload vlog')
    } finally {
      setUploading(false)
      setUploadProgress(0)
    }
  }

  const handleClose = () => {
    if (!uploading) {
      // Clean up
      if (videoPreview) URL.revokeObjectURL(videoPreview)
      if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview)
      
      // Reset state
      setStep(1)
      setVideoFile(null)
      setVideoPreview(null)
      setThumbnailFile(null)
      setThumbnailPreview(null)
      setTitle('')
      setDescription('')
      setCategory('Other')
      setTags('')
      setPrivacy('public')
      setError('')
      
      onClose()
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-white/10">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            {step === 1 ? 'Upload Video' : 'Vlog Details'}
          </h2>
          <button
            onClick={handleClose}
            disabled={uploading}
            className="text-slate-900 dark:text-white p-2 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 transition-colors disabled:opacity-50"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {step === 1 ? (
            // Step 1: Upload Video
            <div className="flex flex-col items-center justify-center py-12">
              <input
                ref={videoInputRef}
                type="file"
                accept="video/*"
                onChange={handleVideoSelect}
                className="hidden"
              />
              
              <div
                onClick={() => videoInputRef.current?.click()}
                className="w-full max-w-md aspect-video border-2 border-dashed border-slate-300 dark:border-white/20 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:border-[#0d59f2] hover:bg-slate-50 dark:hover:bg-white/5 transition-all"
              >
                <span className="material-symbols-outlined text-6xl text-slate-400 mb-4">
                  video_file
                </span>
                <p className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                  Select video to upload
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400 text-center px-4">
                  MP4, WebM, or MOV • Max 500MB
                </p>
              </div>

              {error && (
                <div className="mt-4 px-4 py-3 bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg">
                  {error}
                </div>
              )}
            </div>
          ) : (
            // Step 2: Details
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Video Preview */}
              <div className="aspect-video bg-black rounded-xl overflow-hidden">
                <video
                  ref={videoRef}
                  src={videoPreview}
                  controls
                  className="w-full h-full"
                />
              </div>

              {/* Thumbnail */}
              <div>
                <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                  Thumbnail
                </label>
                <div className="flex gap-4">
                  <div className="flex-1">
                    {thumbnailPreview ? (
                      <div className="relative aspect-video rounded-lg overflow-hidden">
                        <img src={thumbnailPreview} alt="Thumbnail" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => {
                            setThumbnailFile(null)
                            setThumbnailPreview(null)
                          }}
                          className="absolute top-2 right-2 p-2 bg-black/50 rounded-full hover:bg-black/70"
                        >
                          <span className="material-symbols-outlined text-white text-sm">close</span>
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => thumbnailInputRef.current?.click()}
                        className="w-full aspect-video border-2 border-dashed border-slate-300 dark:border-white/20 rounded-lg flex items-center justify-center hover:border-[#0d59f2] transition-colors"
                      >
                        <span className="text-sm text-slate-600 dark:text-slate-400">Upload thumbnail</span>
                      </button>
                    )}
                    <input
                      ref={thumbnailInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleThumbnailSelect}
                      className="hidden"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={captureThumbnail}
                    className="px-4 py-2 bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white rounded-lg text-sm font-medium hover:bg-slate-200 dark:hover:bg-white/20"
                  >
                    Capture from video
                  </button>
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                  Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value.slice(0, 100))}
                  placeholder="Enter vlog title"
                  required
                  className="w-full px-4 py-3 bg-slate-100 dark:bg-white/5 text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0d59f2]"
                />
                <div className="text-xs text-slate-500 mt-1">{title.length}/100</div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value.slice(0, 5000))}
                  placeholder="Tell viewers about your vlog"
                  rows={4}
                  className="w-full px-4 py-3 bg-slate-100 dark:bg-white/5 text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0d59f2] resize-none"
                />
                <div className="text-xs text-slate-500 mt-1">{description.length}/5000</div>
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-100 dark:bg-white/5 text-slate-900 dark:text-white border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0d59f2]"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Tags */}
              <div>
                <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="tech, tutorial, coding"
                  className="w-full px-4 py-3 bg-slate-100 dark:bg-white/5 text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0d59f2]"
                />
              </div>

              {/* Privacy */}
              <div>
                <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-3">
                  Privacy
                </label>
                <div className="space-y-2">
                  {PRIVACY_OPTIONS.map((option) => (
                    <label
                      key={option.value}
                      className={`flex items-center gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                        privacy === option.value
                          ? 'border-[#0d59f2] bg-[#0d59f2]/10'
                          : 'border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20'
                      }`}
                    >
                      <input
                        type="radio"
                        name="privacy"
                        value={option.value}
                        checked={privacy === option.value}
                        onChange={(e) => setPrivacy(e.target.value)}
                        className="sr-only"
                      />
                      <span className="material-symbols-outlined text-slate-900 dark:text-white text-2xl">
                        {option.icon}
                      </span>
                      <div className="flex-1">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {option.label}
                        </div>
                        <div className="text-sm text-slate-600 dark:text-slate-400">
                          {option.description}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {error && (
                <div className="px-4 py-3 bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg">
                  {error}
                </div>
              )}

              {/* Upload Progress */}
              {uploading && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-slate-900 dark:text-white">
                      Uploading...
                    </span>
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                      {uploadProgress}%
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0d59f2] transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  disabled={uploading}
                  className="px-6 py-3 bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white rounded-xl font-semibold hover:bg-slate-200 dark:hover:bg-white/20 transition-colors disabled:opacity-50"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={uploading || !title.trim()}
                  className="flex-1 px-6 py-3 bg-[#0d59f2] text-white rounded-xl font-semibold hover:bg-[#0d59f2]/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {uploading ? 'Uploading...' : 'Publish Vlog'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
