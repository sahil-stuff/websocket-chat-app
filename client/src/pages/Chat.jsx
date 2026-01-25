import { useParams, useNavigate } from 'react-router-dom'
import ChatList from '../components/chat/ChatList'
import ChatWindow from '../components/chat/ChatWindow'

export default function Chat() {
  const { chatId } = useParams()
  const navigate = useNavigate()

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
