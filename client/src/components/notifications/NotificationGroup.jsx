/**
 * NotificationGroup Component
 * 
 * Groups notifications by date (Today, This Week, Earlier)
 * Instagram-style date grouping for better organization
 * 
 * Features:
 * - Date-based grouping headers
 * - List of notifications in each group
 * - Clean separation between groups
 */

import NotificationItem from './NotificationItem';

export default function NotificationGroup({ title, notifications, onClose }) {
  if (!notifications || notifications.length === 0) {
    return null;
  }

  return (
    <div className="mb-2">
      {/* Group Header */}
      <div className="sticky top-0 z-10 px-4 py-2 bg-slate-50/80 dark:bg-white/5 backdrop-blur-sm border-b border-slate-200/50 dark:border-white/5">
        <h3 className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
          {title}
        </h3>
      </div>

      {/* Notifications List */}
      <div className="divide-y divide-slate-200/50 dark:divide-white/5">
        {notifications.map((notification) => (
          <NotificationItem
            key={notification._id}
            notification={notification}
            onClose={onClose}
          />
        ))}
      </div>
    </div>
  );
}
