import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import MainLayout from '../components/layouts/MainLayout'
import StoryViewer from '../components/stories/StoryViewer'
import StoryCreator from '../components/stories/StoryCreator'
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export default function Stories() {
  const { user, token } = useSelector((state) => state.auth)
  const [stories, setStories] = useState([])
  const [loading, setLoading] = useState(true)
  const [viewerOpen, setViewerOpen] = useState(false)
  const [creatorOpen, setCreatorOpen] = useState(false)
  const [selectedStory, setSelectedStory] = useState(null)

  useEffect(() => {
    loadStories()
  }, [token])

  const loadStories = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` }
      const response = await axios.get(`${API_URL}/api/stories`, { headers })
      if (response.data.success) {
        setStories(response.data.stories || [])
      }
    } catch (error) {
      console.error('Failed to load stories:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleStoryClick = (story) => {
    setSelectedStory(story)
    setViewerOpen(true)
  }

  const handleCreateStory = () => {
    setCreatorOpen(false)
    loadStories()
  }

  return (
    <MainLayout>
      <div className="min-h-screen bg-background-light dark:bg-background-dark p-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Stories</h1>
            <button
              onClick={() => setCreatorOpen(true)}
              className="px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-full font-semibold transition-colors flex items-center gap-2"
            >
              <span className="material-symbols-outlined">add</span>
              Create Story
            </button>
          </div>

          {/* Stories Grid */}
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <span className="material-symbols-outlined text-[#0d59f2] text-4xl animate-spin">refresh</span>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {/* Your Story */}
              <div
                onClick={() => setCreatorOpen(true)}
                className="aspect-[9/16] rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 cursor-pointer hover:scale-105 transition-transform relative overflow-hidden group"
              >
                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors" />
                <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
                  <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center mb-2">
                    <span className="material-symbols-outlined text-3xl">add</span>
                  </div>
                  <p className="font-semibold">Create Story</p>
                </div>
              </div>

              {/* Other Stories */}
              {stories.map((story) => (
                <div
                  key={story._id}
                  onClick={() => handleStoryClick(story)}
                  className="aspect-[9/16] rounded-2xl bg-gradient-to-br from-blue-500 to-purple-500 cursor-pointer hover:scale-105 transition-transform relative overflow-hidden group"
                  style={{
                    backgroundImage: story.media?.[0] ? `url(${API_URL}/${story.media[0]})` : undefined,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                  }}
                >
                  <div className="absolute inset-0 bg-gradient-to-b from-black/40 to-transparent" />
                  <div className="absolute top-4 left-4 flex items-center gap-2">
                    <div
                      className="w-10 h-10 rounded-full bg-cover bg-center ring-2 ring-white"
                      style={{
                        backgroundImage: story.user?.photo
                          ? `url(${API_URL}/${story.user.photo})`
                          : `url(https://ui-avatars.com/api/?name=${encodeURIComponent(story.user?.name || 'User')})`
                      }}
                    />
                    <span className="text-white font-semibold text-sm">{story.user?.name}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {stories.length === 0 && !loading && (
            <div className="text-center py-20">
              <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-slate-500/20 flex items-center justify-center">
                <span className="material-symbols-outlined text-slate-400 text-5xl">auto_awesome</span>
              </div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">No stories yet</h2>
              <p className="text-slate-600 dark:text-slate-400 mb-6">Be the first to share your story!</p>
              <button
                onClick={() => setCreatorOpen(true)}
                className="px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-full font-semibold transition-colors"
              >
                Create Your First Story
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {viewerOpen && selectedStory && (
        <StoryViewer
          story={selectedStory}
          onClose={() => {
            setViewerOpen(false)
            setSelectedStory(null)
          }}
        />
      )}

      {creatorOpen && (
        <StoryCreator
          onClose={() => setCreatorOpen(false)}
          onSuccess={handleCreateStory}
        />
      )}
    </MainLayout>
  )
}
