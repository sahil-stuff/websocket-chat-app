/**
 * TypingIndicator Component
 * Shows animated dots when someone is typing
 * Can accept either typingUsers array or userName string
 */
export default function TypingIndicator({ typingUsers = [], userName }) {
  // If userName is provided directly (for simple use case)
  if (userName) {
    return (
      <div className="flex items-center gap-2 mb-2">
        <div className="flex gap-1">
          <div className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
          <div className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
          <div className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
        </div>
        <span className="text-sm text-gray-500 dark:text-gray-400">{userName}</span>
      </div>
    );
  }

  // If typingUsers array is provided
  if (!typingUsers || typingUsers.length === 0) return null;

  const getTypingText = () => {
    const names = typingUsers.map((u) => u.userName);
    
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
    <div className="flex items-center gap-2 mb-2">
      <div className="flex gap-1">
        <div className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
        <div className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
        <div className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
      </div>
      <span className="text-sm text-gray-500 dark:text-gray-400">{getTypingText()}...</span>
    </div>
  );
}
