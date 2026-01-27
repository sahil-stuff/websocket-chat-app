import { useParams, useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import { useSelector } from 'react-redux'
import socketService from '../services/socketService'
import { useOnlinePresence } from '../hooks/useSocket'
import ChatList from '../components/chat/ChatList'
import ChatWindow from '../components/chat/ChatWindow'

export default function Chat() {
  const { chatId } = useParams()
  const navigate = useNavigate()
  const { token, user } = useSelector((state) => state.auth)

  console.log('[Chat] ===== COMPONENT RENDERING =====')
  console.log('[Chat] Token from Redux:', token ? 'exists (length: ' + token.length + ')' : 'MISSING')
  console.log('[Chat] User from Redux:', user ? user.handle : 'MISSING')

  // Initialize socket connection and online presence
  useOnlinePresence()

  useEffect(() => {
    console.log('[Chat] ===== SOCKET CONNECTION USEEFFECT =====')
    console.log('[Chat] useEffect - token:', token ? 'exists (length: ' + token.length + ')' : 'missing')
    console.log('[Chat] useEffect - user:', user ? user.handle : 'missing')
    
    if (token) {
      console.log('[Chat] Token exists, calling socketService.connect')
      console.log('[Chat] Token value (first 20 chars):', token.substring(0, 20) + '...')
      socketService.connect(token)
      console.log('[Chat] socketService.connect called')
    } else {
      console.warn('[Chat] No token available, cannot connect socket')
    }

    // Don't disconnect on unmount - socket should stay connected globally
    // return () => {
    //   console.log('[Chat] Cleanup - disconnecting socket')
    //   socketService.disconnect()
    // }
  }, [token])

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background-light dark:bg-background-dark">
      {/* Back to Home Button - Only visible when no chat selected on mobile */}
      {!chatId && (
        <button
          onClick={() => navigate('/')}
          className="md:hidden fixed top-4 left-4 z-50 p-2 bg-white dark:bg-slate-800 rounded-full shadow-lg"
        >
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
      )}
      
      {/* Chat List - Hidden on mobile when chat is open */}
      <div className={`w-full md:w-96 h-full border-r border-white/10 ${chatId ? 'hidden md:block' : 'block'}`}>
        <ChatList />
      </div>

      {/* Chat Window - Takes full width on mobile, remaining space on desktop */}
      <div className={`flex-1 h-full ${!chatId ? 'hidden md:flex' : 'flex'}`}>
        <ChatWindow />
      </div>
    </div>
  )
}
