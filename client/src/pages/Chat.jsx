import { useParams } from 'react-router-dom'
import ChatList from '../components/chat/ChatList'
import ChatWindow from '../components/chat/ChatWindow'
import MainLayout from '../components/layouts/MainLayout'

export default function Chat() {
  const { chatId } = useParams()

  return (
    <MainLayout>
      <div className="flex h-[calc(100vh-64px)] bg-background-light dark:bg-background-dark">
        {/* Chat List - Hidden on mobile when chat is open */}
        <div className={`w-full md:w-96 border-r border-white/10 ${chatId ? 'hidden md:block' : 'block'}`}>
          <ChatList />
        </div>

        {/* Chat Window - Takes full width on mobile, remaining space on desktop */}
        <div className={`flex-1 ${!chatId ? 'hidden md:flex' : 'flex'}`}>
          <ChatWindow />
        </div>
      </div>
    </MainLayout>
  )
}
