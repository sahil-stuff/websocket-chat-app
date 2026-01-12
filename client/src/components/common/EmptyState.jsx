/**
 * Empty State Component
 * Shows helpful messages when content is empty
 */

export default function EmptyState({ 
  icon = '📭',
  title = 'Nothing here yet',
  message = 'Be the first to add something!',
  action = null,
  className = ''
}) {
  return (
    <div className={`flex flex-col items-center justify-center py-16 px-6 text-center ${className}`}>
      {/* Icon/Illustration */}
      <div className="text-6xl mb-4 animate-bounce-slow">
        {icon}
      </div>

      {/* Title */}
      <h3 className="text-xl font-semibold text-slate-800 dark:text-white mb-2">
        {title}
      </h3>

      {/* Message */}
      <p className="text-slate-600 dark:text-slate-400 mb-6 max-w-md">
        {message}
      </p>

      {/* Call-to-action button */}
      {action && (
        <button
          onClick={action.onClick}
          className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl font-medium hover:shadow-lg hover:scale-105 transition-all duration-200"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

// Preset empty states for common scenarios
export const EmptyPosts = ({ onCreatePost }) => (
  <EmptyState
    icon="📝"
    title="No posts yet"
    message="Share your thoughts, photos, or moments with your friends."
    action={onCreatePost && { label: "Create Post", onClick: onCreatePost }}
  />
);

export const EmptyFriends = ({ onFindFriends }) => (
  <EmptyState
    icon="👥"
    title="No friends yet"
    message="Connect with people to see their updates and share your moments."
    action={onFindFriends && { label: "Find Friends", onClick: onFindFriends }}
  />
);

export const EmptyChats = ({ onStartChat }) => (
  <EmptyState
    icon="💬"
    title="No conversations yet"
    message="Start chatting with your friends to stay connected."
    action={onStartChat && { label: "Start a Chat", onClick: onStartChat }}
  />
);

export const EmptyVlogs = ({ onUploadVlog }) => (
  <EmptyState
    icon="🎥"
    title="No vlogs yet"
    message="Share your video stories and creative moments."
    action={onUploadVlog && { label: "Upload Vlog", onClick: onUploadVlog }}
  />
);

export const EmptyStories = ({ onCreateStory }) => (
  <EmptyState
    icon="⭐"
    title="No stories yet"
    message="Create stories that disappear after 24 hours."
    action={onCreateStory && { label: "Create Story", onClick: onCreateStory }}
  />
);

export const EmptyCommunities = ({ onExploreCommunities }) => (
  <EmptyState
    icon="🏘️"
    title="No communities yet"
    message="Join communities to connect with people who share your interests."
    action={onExploreCommunities && { label: "Explore Communities", onClick: onExploreCommunities }}
  />
);

export const EmptyNotifications = () => (
  <EmptyState
    icon="🔔"
    title="No notifications"
    message="You're all caught up! We'll notify you when something new happens."
  />
);

export const EmptySearchResults = ({ query }) => (
  <EmptyState
    icon="🔍"
    title="No results found"
    message={query ? `No results for "${query}". Try different keywords.` : "Start typing to search."}
  />
);

export const EmptyComments = ({ onAddComment }) => (
  <EmptyState
    icon="💭"
    title="No comments yet"
    message="Be the first to share your thoughts!"
    action={onAddComment && { label: "Add Comment", onClick: onAddComment }}
  />
);

export const EmptyFollowers = () => (
  <EmptyState
    icon="👋"
    title="No followers yet"
    message="Share great content and people will start following you."
  />
);

export const EmptyFollowing = ({ onDiscoverPeople }) => (
  <EmptyState
    icon="🌟"
    title="Not following anyone"
    message="Discover interesting people to follow and see their content."
    action={onDiscoverPeople && { label: "Discover People", onClick: onDiscoverPeople }}
  />
);
