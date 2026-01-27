import { PhoneIcon, PhoneXMarkIcon, PhoneArrowDownLeftIcon, PhoneArrowUpRightIcon } from '@heroicons/react/24/solid';

/**
 * CallMessage Component
 * Displays call-related messages with appropriate icons and styling
 */
const CallMessage = ({ message, isOwnMessage }) => {
  const { metadata } = message;
  const { callType, status, duration } = metadata || {};

  const getCallIcon = () => {
    switch (status) {
      case 'missed':
        return <PhoneXMarkIcon className="w-5 h-5 text-red-500" />;
      case 'declined':
        return <PhoneXMarkIcon className="w-5 h-5 text-red-500" />;
      case 'completed':
        return isOwnMessage ? (
          <PhoneArrowUpRightIcon className="w-5 h-5 text-green-500" />
        ) : (
          <PhoneArrowDownLeftIcon className="w-5 h-5 text-green-500" />
        );
      default:
        return <PhoneIcon className="w-5 h-5 text-gray-500" />;
    }
  };

  const getCallColor = () => {
    switch (status) {
      case 'missed':
      case 'declined':
        return 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800';
      case 'completed':
        return 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800';
      default:
        return 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700';
    }
  };

  const getTextColor = () => {
    switch (status) {
      case 'missed':
      case 'declined':
        return 'text-red-700 dark:text-red-300';
      case 'completed':
        return 'text-green-700 dark:text-green-300';
      default:
        return 'text-gray-700 dark:text-gray-300';
    }
  };

  const formatDuration = (seconds) => {
    if (!seconds) return '';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
  };

  return (
    <div
      className={`flex items-center gap-3 px-4 py-3 rounded-lg border ${getCallColor()} max-w-xs`}
    >
      {getCallIcon()}
      <div className="flex-1">
        <p className={`text-sm font-medium ${getTextColor()}`}>
          {message.content}
        </p>
        {status === 'completed' && duration > 0 && (
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Duration: {formatDuration(duration)}
          </p>
        )}
      </div>
    </div>
  );
};

export default CallMessage;
