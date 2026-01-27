import { format, isToday, isYesterday, isThisYear } from 'date-fns';

export default function DateSeparator({ date }) {
  const formatDate = (date) => {
    const messageDate = new Date(date);
    
    if (isToday(messageDate)) {
      return 'Today';
    } else if (isYesterday(messageDate)) {
      return 'Yesterday';
    } else if (isThisYear(messageDate)) {
      return format(messageDate, 'MMMM d'); // e.g., "January 15"
    } else {
      return format(messageDate, 'MMMM d, yyyy'); // e.g., "January 15, 2024"
    }
  };

  return (
    <div className="flex items-center justify-center my-4">
      <div className="bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs px-3 py-1 rounded-full">
        {formatDate(date)}
      </div>
    </div>
  );
}
