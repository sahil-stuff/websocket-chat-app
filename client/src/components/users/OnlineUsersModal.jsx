import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Avatar from '../common/Avatar'
import axios from 'axios'

const OnlineUsersModal = ({ isOpen, onClose }) => {
  const [onlineUsers, setOnlineUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()
  const currentUser = useSelector((state) => state.auth.user)
  
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'
  
  useEffect(() => {
    if (isOpen) {
      loadOnlineUsers()
      // Refresh every 60 seconds
      const interval = setInterval(loadOnlineUsers, 60000)
      return () => clearInterval(interval)
    }
  }, [isOpen])
  
  const loadOnlineUsers = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get(`${API_URL}/online-users`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      
      if (response.data.success) {
        // Filter out current user from online users list
        const filteredUsers = (response.data.users || []).filter(
          user => user._id !== currentUser?._id && user.handle !== currentUser?.handle
        )
        setOnlineUsers(filteredUsers)
      }
    } catch (error) {
      console.error('Failed to load online users:', error)
    } finally {
      setLoading(false)
    }
  }
  
  const handleUserClick = (handle) => {
    navigate(`/profile/${handle}`)
    onClose()
  }
  
  if (!isOpen) return null
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div 
        className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl w-full max-w-md max-h-[80vh] overflow-hidden flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-green-500">circle</span>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Online Users ({onlineUsers.length})
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors"
          >
            <span className="material-symbols-outlined text-slate-600 dark:text-slate-400">close</span>
          </button>
        </div>
        
        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center">
                <span className="material-symbols-outlined text-green-500 animate-spin">refresh</span>
              </div>
            </div>
          ) : onlineUsers.length > 0 ? (
            <div className="space-y-2">
              {onlineUsers.map((user) => (
                <div
                  key={user._id}
                  onClick={() => handleUserClick(user.handle)}
                  className="flex items-center gap-3 p-3 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl cursor-pointer transition-colors"
                >
                  <div className="relative">
                    <Avatar user={user} size="md" />
                    <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white dark:border-slate-800 rounded-full"></div>
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {user.name}
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      @{user.handle}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-green-500">
                    <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                    <span>Online</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-500/20 flex items-center justify-center">
                <span className="material-symbols-outlined text-slate-400 text-2xl">person_off</span>
              </div>
              <p className="text-slate-400">No users online right now</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default OnlineUsersModal
