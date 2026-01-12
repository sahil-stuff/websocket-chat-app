import { useParams } from 'react-router-dom';
import ChatList from '../components/chat/ChatList';
import ChatWindow from '../components/chat/ChatWindow';

export default function Chat() {
  const { chatId } = useParams();

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-gray-100">
      {/* Chat List - Hidden on mobile when chat is open */}
      <div className={`w-full lg:w-96 border-r border-gray-200 ${chatId ? 'hidden lg:block' : 'block'}`}>
        <ChatList />
      </div>

      {/* Chat Window - Takes full width on mobile, remaining space on desktop */}
      <div className={`flex-1 ${!chatId ? 'hidden lg:flex' : 'flex'}`}>
        <ChatWindow />
      </div>
    </div>
  );
}
