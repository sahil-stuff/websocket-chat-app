import { useParams } from 'react-router-dom'
import ChatList from '../components/chat/ChatList'
import ChatWindow from '../components/chat/ChatWindow'

export default function Chat() {
  const { chatId } = useParams()

  return (
    <div className="flex h-screen bg-background-light dark:bg-background-dark">
      {/* Chat List - Hidden on mobile when chat is open */}
      <div className={`w-full md:w-96 border-r border-white/10 ${chatId ? 'hidden md:block' : 'block'}`}>
        <ChatList />
      </div>

      {/* Chat Window - Takes full width on mobile, remaining space on desktop */}
      <div className={`flex-1 ${!chatId ? 'hidden md:flex' : 'flex'}`}>
        <ChatWindow />
      </div>
    </div>
  )
}
