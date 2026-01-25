import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import StoryViewer from '../components/stories/StoryViewer'
import EnhancedStoryCreator from '../components/stories/EnhancedStoryCreator'
import StoryRing from '../components/stories/StoryRing'
import { storyService } from '../services'
import { getAvatarUrl, getFallbackAvatarUrl } from '../utils/avatarUtils'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export default function Stories() {
  const { user, token } = useSelector((state) => state.auth)
  const [stories, setStories] = useState([])
  const [loading, setLoading] = useState(true)
  const [viewerOpen, setViewerOpen] = useState(false)
  const [creatorOpen, setCreatorOpen] = useState(false)
  const [selectedStoryIndex, setSelectedStoryIndex] = useState(0)

  useEffect(() => {
    loadStories()
  }, [token])

  const loadStories = async () => {
    try {
      const response = await storyService.getStories()
      if (response.data.success) {
        // Group stories by user
        const storyGroups = groupStoriesByUser(response.data.stories || [])
        setStories(storyGroups)
      }
    } catch (error) {
      console.error('Failed to load stories:', error)
    } finally {
      setLoading(false)
    }
  }

  const groupStoriesByUser = (storiesArray) => {
    const grouped = {}
    const userStory = []

    storiesArray.forEach(story => {
      const userId = story.user._id
      if (userId === user._id) {
        userStory.push(story)
      } else {
        if (!grouped[userId]) {
          grouped[userId] = {
            user: story.user,
            stories: [],
            hasUnviewed: false
          }
        }
        grouped[userId].stories.push(story)
        // Check if any story is unviewed
        if (!story.viewedBy?.some(v => v.user === user._id)) {
          grouped[userId].hasUnviewed = true
        }
      }
    })

    const result = []
    
    // Add user's own story first if exists
    if (userStory.length > 0) {
      result.push({
        user: user,
        stories: userStory,
        hasUnviewed: false,
        isOwn: true
      })
    }

    // Add other users' stories, sorted by unviewed first
    Object.values(grouped)
      .sort((a, b) => b.hasUnviewed - a.hasUnviewed)
      .forEach(group => result.push(group))

    return result
  }

  const handleStoryClick = (index) => {
    setSelectedStoryIndex(index)
    setViewerOpen(true)
  }

  const handleCreateStory = () => {
    setCreatorOpen(false)
    loadStories()
  }

  return (
    <>
      <div className="min-h-screen bg-background-light dark:bg-background-dark">
        <div className="max-w-7xl mx-auto px-4 py-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Stories</h1>
          </div>

          {/* Stories Horizontal Scroll - Instagram Style */}
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <span className="material-symbols-outlined text-[#0d59f2] text-4xl animate-spin">refresh</span>
            </div>
          ) : (
            <div className="mb-8">
              <div className="flex gap-6 overflow-x-auto pb-4 scrollbar-hide">
                {/* Create Story Ring */}
                <div
                  onClick={() => setCreatorOpen(true)}
                  className="flex flex-col items-center gap-2 cursor-pointer flex-shrink-0"
                >
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 p-[2px]">
                    <div className="w-full h-full bg-white dark:bg-slate-800 rounded-full p-[2px] flex items-center justify-center">
                      <div className="w-full h-full rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center relative overflow-hidden">
                        {user?.avatar ? (
                          <img
                            src={getAvatarUrl(user)}
                            alt={user.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="material-symbols-outlined text-slate-400 text-2xl">person</span>
                        )}
                        <div className="absolute bottom-0 right-0 w-6 h-6 bg-[#0d59f2] rounded-full flex items-center justify-center border-2 border-white dark:border-slate-800">
                          <span className="material-symbols-outlined text-white text-sm">add</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-slate-900 dark:text-white font-medium max-w-[80px] truncate text-center">
                    Your Story
                  </span>
                </div>

                {/* Story Rings */}
                {stories.map((storyGroup, index) => (
                  <StoryRing
                    key={storyGroup.user._id}
                    storyGroup={storyGroup}
                    onClick={() => handleStoryClick(index)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Empty State */}
          {stories.length === 0 && !loading && (
            <div className="text-center py-20">
              <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center">
                <span className="material-symbols-outlined text-slate-400 text-5xl">auto_awesome</span>
              </div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">No stories yet</h2>
              <p className="text-slate-600 dark:text-slate-400 mb-6">Be the first to share your story!</p>
              <button
                onClick={() => setCreatorOpen(true)}
                className="px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-full font-semibold transition-colors inline-flex items-center gap-2"
              >
                <span className="material-symbols-outlined">add</span>
                Create Your First Story
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Story Viewer Modal */}
      {viewerOpen && stories.length > 0 && (
        <StoryViewer
          storyGroups={stories}
          initialGroupIndex={selectedStoryIndex}
          onClose={() => {
            setViewerOpen(false)
            loadStories() // Reload to update view counts
          }}
        />
      )}

      {/* Story Creator Modal */}
      {creatorOpen && (
        <EnhancedStoryCreator
          onClose={() => setCreatorOpen(false)}
          onCreate={handleCreateStory}
        />
      )}
    </>
  )
}
