import { useState, useEffect } from 'react'

// Using Giphy API - You'll need to add VITE_GIPHY_API_KEY to .env
const GIPHY_API_KEY = import.meta.env.VITE_GIPHY_API_KEY || ''
const GIPHY_API_URL = 'https://api.giphy.com/v1/gifs'

// Check if API key is configured
const isAPIKeyConfigured = GIPHY_API_KEY && GIPHY_API_KEY !== 'YOUR_GIPHY_API_KEY_HERE' && GIPHY_API_KEY.length > 10

export default function GIFPicker({ onSelect, onClose }) {
  const [searchQuery, setSearchQuery] = useState('')
  const [gifs, setGifs] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // Load trending GIFs on mount (only if API key is configured)
  useEffect(() => {
    if (isAPIKeyConfigured) {
      loadTrendingGIFs()
    } else {
      setError('Giphy API key not configured')
    }
  }, [])

  const loadTrendingGIFs = async () => {
    setLoading(true)
    setError(null)

    try {
      const response = await fetch(
        `${GIPHY_API_URL}/trending?api_key=${GIPHY_API_KEY}&limit=20&rating=g`
      )

      if (!response.ok) {
        throw new Error(`Giphy API error: ${response.status}`)
      }

      const data = await response.json()
      setGifs(data.data || [])
    } catch (err) {
      console.error('Error loading trending GIFs:', err)
      setError('Failed to load GIFs. Please check your API key.')
    }

    setLoading(false)
  }

  const searchGIFs = async () => {
    if (!searchQuery.trim()) {
      loadTrendingGIFs()
      return
    }

    setLoading(true)
    setError(null)

    try {
      const response = await fetch(
        `${GIPHY_API_URL}/search?api_key=${GIPHY_API_KEY}&q=${encodeURIComponent(searchQuery)}&limit=20&rating=g`
      )

      if (!response.ok) {
        throw new Error('Failed to search GIFs')
      }

      const data = await response.json()
      setGifs(data.data)
    } catch (err) {
      console.error('Error searching GIFs:', err)
      setError('Failed to search GIFs. Please try again.')
    }

    setLoading(false)
  }

  const handleGIFSelect = (gif) => {
    onSelect({
      id: gif.id,
      url: gif.images.fixed_height.url,
      width: gif.images.fixed_height.width,
      height: gif.images.fixed_height.height,
      title: gif.title
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/95 backdrop-blur-sm flex flex-col" style={{ zIndex: 10050 }}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/10">
        <h2 className="text-white text-xl font-semibold">Add GIF</h2>
        <button
          onClick={onClose}
          className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
        >
          <span className="material-symbols-outlined text-white">close</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="p-4 border-b border-white/10">
        <div className="flex gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && searchGIFs()}
            placeholder="Search for GIFs..."
            className="flex-1 px-4 py-2 bg-white/10 text-white rounded-full border border-white/20 focus:outline-none focus:border-[#0d59f2] placeholder-white/50"
          />
          <button
            onClick={searchGIFs}
            disabled={loading}
            className="px-6 py-2 bg-[#0d59f2] text-white rounded-full font-medium hover:bg-[#0d59f2]/90 disabled:opacity-50"
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>
      </div>

      {/* GIF Grid */}
      <div className="flex-1 overflow-y-auto p-4">
        {error ? (
          <div className="flex flex-col items-center justify-center h-full px-4">
            <span className="material-symbols-outlined text-red-400 text-6xl mb-4">error</span>
            <p className="text-red-400 text-center mb-2 font-semibold">{error}</p>
            {!isAPIKeyConfigured ? (
              <div className="text-center max-w-md">
                <p className="text-white/70 text-sm mb-4">
                  To use GIF search, you need a free Giphy API key.
                </p>
                <div className="bg-white/10 rounded-lg p-4 text-left text-sm text-white/80 mb-4">
                  <p className="font-semibold mb-2">Quick Setup:</p>
                  <ol className="list-decimal list-inside space-y-1">
                    <li>Go to developers.giphy.com</li>
                    <li>Create a free account</li>
                    <li>Create an app and copy your API key</li>
                    <li>Add to .env: VITE_GIPHY_API_KEY=your_key</li>
                    <li>Restart frontend server</li>
                  </ol>
                </div>
                <a
                  href="https://developers.giphy.com/dashboard/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block px-6 py-2 bg-[#0d59f2] text-white rounded-full font-medium hover:bg-[#0d59f2]/90"
                >
                  Get Free API Key
                </a>
              </div>
            ) : (
              <button
                onClick={searchQuery ? searchGIFs : loadTrendingGIFs}
                className="px-6 py-2 bg-[#0d59f2] text-white rounded-full font-medium hover:bg-[#0d59f2]/90"
              >
                Try Again
              </button>
            )}
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center h-full">
            <span className="material-symbols-outlined text-white text-6xl animate-spin">refresh</span>
          </div>
        ) : gifs.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {gifs.map((gif) => (
              <button
                key={gif.id}
                onClick={() => handleGIFSelect(gif)}
                className="relative aspect-square overflow-hidden rounded-lg hover:ring-2 hover:ring-[#0d59f2] transition-all hover:scale-105"
              >
                <img
                  src={gif.images.fixed_height_small.url}
                  alt={gif.title}
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-white/50">
            <span className="material-symbols-outlined text-6xl mb-4">gif_box</span>
            <p>No GIFs found. Try a different search.</p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-white/10 text-center">
        <p className="text-white/60 text-sm">
          {searchQuery ? `Showing results for "${searchQuery}"` : 'Showing trending GIFs'}
        </p>
        <p className="text-white/40 text-xs mt-1">Powered by GIPHY</p>
      </div>
    </div>
  )
}
