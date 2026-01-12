import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import storyService from '../../services/storyService'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export default function StoryHighlights({ userId, isOwnProfile }) {
  const [highlights, setHighlights] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newHighlightName, setNewHighlightName] = useState('')

  const { user } = useSelector((state) => state.auth)

  useEffect(() => {
    loadHighlights()
  }, [userId])

  const loadHighlights = async () => {
    try {
      // const response = await storyService.getHighlights(userId)
      // setHighlights(response.data.highlights || [])
      // Placeholder data
      setHighlights([
        {
          _id: '1',
          name: 'Travel',
          cover: '/highlights/travel.jpg',
          storiesCount: 12
        },
        {
          _id: '2',
          name: 'Food',
          cover: '/highlights/food.jpg',
          storiesCount: 8
        }
      ])
    } catch (error) {
      console.error('Failed to load highlights:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateHighlight = async () => {
    if (!newHighlightName.trim()) return

    try {
      // await storyService.createHighlight({ name: newHighlightName })
      setShowCreateModal(false)
      setNewHighlightName('')
      loadHighlights()
    } catch (error) {
      console.error('Failed to create highlight:', error)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <span className="material-symbols-outlined text-slate-400 animate-spin">refresh</span>
      </div>
    )
  }

  return (
    <div className="py-6 border-t border-slate-200 dark:border-slate-700">
      {/* Highlights Row */}
      <div className="flex gap-8 overflow-x-auto px-4 pb-4 scrollbar-hide">
        {/* Create New Highlight (Own Profile Only) */}
        {isOwnProfile && (
          <div
            onClick={() => setShowCreateModal(true)}
            className="flex flex-col items-center gap-2 cursor-pointer flex-shrink-0 group"
          >
            <div className="w-20 h-20 rounded-full border-2 border-slate-300 dark:border-slate-600 flex items-center justify-center group-hover:border-slate-400 dark:group-hover:border-slate-500 transition-colors">
              <span className="material-symbols-outlined text-slate-400 text-3xl">add</span>
            </div>
            <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">New</span>
          </div>
        )}

        {/* Existing Highlights */}
        {highlights.map((highlight) => (
          <div
            key={highlight._id}
            className="flex flex-col items-center gap-2 cursor-pointer flex-shrink-0 group"
          >
            {/* Highlight Cover */}
            <div className="w-20 h-20 rounded-full border-2 border-slate-300 dark:border-slate-600 overflow-hidden group-hover:border-slate-400 dark:group-hover:border-slate-500 transition-colors">
              {highlight.cover ? (
                <img
                  src={`${API_URL}/${highlight.cover}`}
                  alt={highlight.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center">
                  <span className="text-white text-2xl font-bold">
                    {highlight.name.charAt(0).toUpperCase()}
                  </span>
                </div>
              )}
            </div>
            
            {/* Highlight Name */}
            <span className="text-xs text-slate-900 dark:text-white font-medium max-w-[80px] truncate text-center">
              {highlight.name}
            </span>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {highlights.length === 0 && !isOwnProfile && (
        <div className="text-center py-8 px-4">
          <p className="text-slate-500 dark:text-slate-400 text-sm">
            No highlights yet
          </p>
        </div>
      )}

      {/* Create Highlight Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 w-full max-w-md">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">
              New Highlight
            </h3>
            
            <input
              type="text"
              value={newHighlightName}
              onChange={(e) => setNewHighlightName(e.target.value)}
              placeholder="Highlight name"
              className="w-full px-4 py-3 bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0d59f2] mb-4"
              maxLength={30}
            />

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowCreateModal(false)
                  setNewHighlightName('')
                }}
                className="flex-1 px-4 py-3 bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white rounded-lg font-medium hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateHighlight}
                disabled={!newHighlightName.trim()}
                className="flex-1 px-4 py-3 bg-[#0d59f2] text-white rounded-lg font-medium hover:bg-[#0d59f2]/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
