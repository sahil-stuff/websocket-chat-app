import { useState, useEffect, useRef } from 'react'
import { searchTracks, getPopularTracks, getTracksByGenre, POPULAR_GENRES } from '../../services/jamendoService'

export default function MusicSelector({ onSelect, onClose, selectedMusic }) {
  const [tracks, setTracks] = useState([])
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeTab, setActiveTab] = useState('popular') // 'popular', 'search', 'genres'
  const [selectedGenre, setSelectedGenre] = useState(null)
  const [playingTrack, setPlayingTrack] = useState(null)
  const audioRef = useRef(null)

  useEffect(() => {
    loadPopularTracks()
    return () => {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
    }
  }, [])

  const loadPopularTracks = async () => {
    setLoading(true)
    try {
      const result = await getPopularTracks(20)
      if (result.success) {
        setTracks(result.tracks)
      } else {
        console.error('Failed to load popular tracks:', result.error)
        setTracks([])
      }
    } catch (err) {
      console.error('Error loading popular tracks:', err)
      setTracks([])
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = async () => {
    if (!searchQuery.trim()) return
    
    setLoading(true)
    try {
      const result = await searchTracks(searchQuery, 20)
      if (result.success) {
        setTracks(result.tracks)
      } else {
        console.error('Search failed:', result.error)
        setTracks([])
      }
    } catch (err) {
      console.error('Search error:', err)
      setTracks([])
    } finally {
      setLoading(false)
    }
  }

  const handleGenreSelect = async (genre) => {
    setSelectedGenre(genre)
    setLoading(true)
    try {
      const result = await getTracksByGenre(genre, 20)
      if (result.success) {
        setTracks(result.tracks)
      } else {
        console.error('Genre tracks failed:', result.error)
        setTracks([])
      }
    } catch (err) {
      console.error('Genre error:', err)
      setTracks([])
    } finally {
      setLoading(false)
    }
  }

  const togglePlayPreview = (track) => {
    try {
      if (!audioRef.current) {
        audioRef.current = new Audio()
      }

      if (playingTrack?.id === track.id) {
        audioRef.current.pause()
        setPlayingTrack(null)
      } else {
        if (track.audio) {
          audioRef.current.src = track.audio
          audioRef.current.play().catch(err => {
            console.error('Audio play error:', err)
          })
          setPlayingTrack(track)
          
          audioRef.current.onended = () => {
            setPlayingTrack(null)
          }
        }
      }
    } catch (err) {
      console.error('Toggle play error:', err)
    }
  }

  const handleSelectTrack = (track) => {
    try {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
      onSelect({
        id: track.id,
        name: track.name || 'Unknown Track',
        artist: track.artist_name || 'Unknown Artist',
        duration: track.duration || 0,
        audio: track.audio || '',
        image: track.image || ''
      })
      onClose()
    } catch (err) {
      console.error('Select track error:', err)
    }
  }

  return (
    <div className="fixed inset-0 z-[10050] bg-black/95 backdrop-blur-sm flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/10">
        <h2 className="text-white text-xl font-semibold">Add Music</h2>
        <button
          onClick={onClose}
          className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
        >
          <span className="material-symbols-outlined text-white">close</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 px-4 py-3 border-b border-white/10">
        <button
          onClick={() => {
            setActiveTab('popular')
            loadPopularTracks()
          }}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
            activeTab === 'popular'
              ? 'bg-[#0d59f2] text-white'
              : 'bg-white/10 text-white/70 hover:bg-white/20'
          }`}
        >
          Popular
        </button>
        <button
          onClick={() => setActiveTab('search')}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
            activeTab === 'search'
              ? 'bg-[#0d59f2] text-white'
              : 'bg-white/10 text-white/70 hover:bg-white/20'
          }`}
        >
          Search
        </button>
        <button
          onClick={() => setActiveTab('genres')}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
            activeTab === 'genres'
              ? 'bg-[#0d59f2] text-white'
              : 'bg-white/10 text-white/70 hover:bg-white/20'
          }`}
        >
          Genres
        </button>
      </div>

      {/* Search Bar */}
      {activeTab === 'search' && (
        <div className="p-4 border-b border-white/10">
          <div className="flex gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Search for music..."
              className="flex-1 px-4 py-2 bg-white/10 text-white rounded-full border border-white/20 focus:outline-none focus:border-[#0d59f2]"
            />
            <button
              onClick={handleSearch}
              className="px-6 py-2 bg-[#0d59f2] text-white rounded-full font-medium hover:bg-[#0d59f2]/90"
            >
              Search
            </button>
          </div>
        </div>
      )}

      {/* Genres Grid */}
      {activeTab === 'genres' && (
        <div className="p-4 border-b border-white/10">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
            {POPULAR_GENRES.map((genre) => (
              <button
                key={genre}
                onClick={() => handleGenreSelect(genre)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  selectedGenre === genre
                    ? 'bg-[#0d59f2] text-white'
                    : 'bg-white/10 text-white/70 hover:bg-white/20'
                }`}
              >
                {genre.charAt(0).toUpperCase() + genre.slice(1)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Track List */}
      <div className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <span className="material-symbols-outlined text-white text-4xl animate-spin">refresh</span>
          </div>
        ) : tracks.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-white/50">
            <span className="material-symbols-outlined text-6xl mb-4">music_note</span>
            <p>No tracks found</p>
          </div>
        ) : (
          <div className="space-y-2">
            {tracks.map((track) => (
              <div
                key={track.id}
                className="flex items-center gap-3 p-3 bg-white/5 hover:bg-white/10 rounded-lg transition-colors"
              >
                {/* Album Art */}
                <div className="w-12 h-12 bg-white/10 rounded flex-shrink-0 overflow-hidden">
                  {track.image ? (
                    <img src={track.image} alt={track.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <span className="material-symbols-outlined text-white/50">music_note</span>
                    </div>
                  )}
                </div>

                {/* Track Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium truncate">{track.name}</p>
                  <p className="text-white/60 text-sm truncate">{track.artist_name}</p>
                </div>

                {/* Duration */}
                <div className="text-white/60 text-sm">
                  {Math.floor(track.duration / 60)}:{String(track.duration % 60).padStart(2, '0')}
                </div>

                {/* Play/Pause Button */}
                <button
                  onClick={() => togglePlayPreview(track)}
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                >
                  <span className="material-symbols-outlined text-white">
                    {playingTrack?.id === track.id ? 'pause' : 'play_arrow'}
                  </span>
                </button>

                {/* Select Button */}
                <button
                  onClick={() => handleSelectTrack(track)}
                  className="px-4 py-2 bg-[#0d59f2] text-white rounded-full text-sm font-medium hover:bg-[#0d59f2]/90"
                >
                  Select
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Selected Music Preview */}
      {selectedMusic && (
        <div className="p-4 border-t border-white/10 bg-white/5">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-[#0d59f2]">check_circle</span>
            <div className="flex-1">
              <p className="text-white font-medium">{selectedMusic.name}</p>
              <p className="text-white/60 text-sm">{selectedMusic.artist}</p>
            </div>
            <button
              onClick={() => onSelect(null)}
              className="text-white/60 hover:text-white"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
