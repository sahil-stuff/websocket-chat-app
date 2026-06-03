import { useState, useEffect, lazy, Suspense } from 'react'
import { useSelector } from 'react-redux'
import StoryViewer from '../components/stories/StoryViewer'
const EnhancedStoryCreator = lazy(() => import('../components/stories/EnhancedStoryCreator'))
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
      console.log('[Stories] Loading stories...')
      console.log('[Stories] Current user:', user._id, user.handle)
      const response = await storyService.getStories()
      console.log('[Stories] Raw response:', response)
      console.log('[Stories] Response data:', response.data)
      
      // Handle different response structures
      let storiesArray = []
      
      if (response.data) {
        if (response.data.success) {
          // Structure: {success: true, data: {stories: [...], count: 10}}
          storiesArray = response.data.data?.stories || response.data.stories || []
        } else if (response.data.stories) {
          // Structure: {stories: [...], count: 10}
          storiesArray = response.data.stories
        } else if (Array.isArray(response.data)) {
          // Structure: [...]
          storiesArray = response.data
        }
      } else if (response.stories) {
        // Direct stories array
        storiesArray = response.stories
      }
      
      console.log('[Stories] Extracted stories array:', storiesArray.length, 'stories')
      
      if (storiesArray.length > 0) {
        console.log('[Stories] First story sample:', {
          id: storiesArray[0]._id,
          user: storiesArray[0].user,
          userId: storiesArray[0].user?._id || storiesArray[0].user,
          type: storiesArray[0].type,
          caption: storiesArray[0].caption
        })
      }
      
      // Group stories by user
      const storyGroups = groupStoriesByUser(storiesArray)
      console.log('[Stories] Story groups created:', storyGroups.length, 'groups')
      setStories(storyGroups)
    } catch (error) {
      console.error('[Stories] Failed to load stories:', error)
      console.error('[Stories] Error response:', error.response?.data)
      console.error('[Stories] Error message:', error.message)
    } finally {
      setLoading(false)
    }
  }

  const groupStoriesByUser = (storiesArray) => {
    console.log('Grouping stories. Current user ID:', user._id)
    console.log('Stories to group:', storiesArray.length)
    
    const grouped = {}
    const userStory = []

    storiesArray.forEach(story => {
      // Handle both populated user object and user ID string
      const userId = story.user?._id || story.user
      const storyUser = typeof story.user === 'object' ? story.user : { _id: story.user }
      
      console.log('Processing story:', story._id, 'from user:', userId, 'isOwn:', String(userId) === String(user._id))
      
      // Convert both to strings for comparison (handles ObjectId vs string)
      if (String(userId) === String(user._id)) {
        userStory.push(story)
      } else {
        if (!grouped[userId]) {
          grouped[userId] = {
            user: storyUser,
            stories: [],
            hasUnviewed: false
          }
        }
        grouped[userId].stories.push(story)
        // Check if any story is unviewed
        if (!story.viewedBy?.some(v => String(v.user) === String(user._id))) {
          grouped[userId].hasUnviewed = true
        }
      }
    })

    const result = []
    
    // Add user's own story first if exists
    if (userStory.length > 0) {
      console.log('Adding user stories:', userStory.length)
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

    console.log('Final grouped result:', result.length, 'groups')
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
        <Suspense fallback={null}>
          <EnhancedStoryCreator
            onClose={() => setCreatorOpen(false)}
            onCreate={handleCreateStory}
          />
        </Suspense>
      )}
    </>
  )
}
