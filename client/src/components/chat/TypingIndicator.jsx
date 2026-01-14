import { useSelector } from 'react-redux';

export default function TypingIndicator({ chatId }) {
  const { typingUsers } = useSelector((state) => state.chat);
  const { user } = useSelector((state) => state.auth);

  // Filter out current user and get users typing in this chat
  const usersTyping = typingUsers
    ?.filter((tu) => tu.chatId === chatId && tu.userId !== user._id)
    || [];

  if (usersTyping.length === 0) return null;

  const getTypingText = () => {
    const names = usersTyping.map((u) => u.userName);
    
    if (names.length === 1) {
      return `${names[0]} is typing`;
    } else if (names.length === 2) {
      return `${names[0]} and ${names[1]} are typing`;
    } else if (names.length === 3) {
      return `${names[0]}, ${names[1]}, and ${names[2]} are typing`;
    } else {
      return `${names.length} people are typing`;
    }
  };

  return (
    <div className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800">
      <div className="flex items-center space-x-2">
        <div className="flex space-x-1">
          <div className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
          <div className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
          <div className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
        </div>
        <span>{getTypingText()}...</span>
      </div>
    </div>
  );
}
