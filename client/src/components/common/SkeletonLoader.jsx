/**
 * Skeleton Loader Component
 * Professional loading skeletons with shimmer animation
 */

// Shimmer animation wrapper
const Shimmer = ({ children, className = "" }) => (
  <div className={`relative overflow-hidden ${className}`}>
    {children}
    <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/20 to-transparent" />
  </div>
);

// Post Card Skeleton
export const PostCardSkeleton = () => (
  <Shimmer className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-white/10">
    <div className="flex items-center gap-4 mb-4">
      <div className="w-12 h-12 bg-slate-300 dark:bg-slate-700 rounded-full" />
      <div className="flex-1 space-y-2">
        <div className="h-4 bg-slate-300 dark:bg-slate-700 rounded w-32" />
        <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-20" />
      </div>
    </div>
    <div className="space-y-3 mb-4">
      <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-full" />
      <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-5/6" />
      <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-4/6" />
    </div>
    <div className="aspect-video bg-slate-300 dark:bg-slate-700 rounded-xl mb-4" />
    <div className="flex items-center gap-6">
      <div className="h-4 bg-slate-300 dark:bg-slate-700 rounded w-16" />
      <div className="h-4 bg-slate-300 dark:bg-slate-700 rounded w-16" />
      <div className="h-4 bg-slate-300 dark:bg-slate-700 rounded w-16" />
    </div>
  </Shimmer>
);

// Vlog Card Skeleton
export const VlogCardSkeleton = () => (
  <Shimmer className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl overflow-hidden border border-white/10">
    <div className="aspect-video bg-slate-300 dark:bg-slate-700" />
    <div className="p-4 space-y-3">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-slate-300 dark:bg-slate-700 rounded-full" />
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-slate-300 dark:bg-slate-700 rounded w-3/4" />
          <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-1/2" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-full" />
        <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-4/5" />
      </div>
      <div className="flex items-center gap-4">
        <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-16" />
        <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-20" />
      </div>
    </div>
  </Shimmer>
);

// Story Ring Skeleton
export const StoryRingSkeleton = () => (
  <div className="flex-shrink-0 animate-pulse">
    <div className="w-20 h-20 bg-slate-300 dark:bg-slate-700 rounded-full mb-2" />
    <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-16 mx-auto" />
  </div>
);

// Chat List Item Skeleton
export const ChatListSkeleton = () => (
  <Shimmer className="flex items-center gap-3 p-4 border-b border-white/10">
    <div className="w-12 h-12 bg-slate-300 dark:bg-slate-700 rounded-full flex-shrink-0" />
    <div className="flex-1 min-w-0 space-y-2">
      <div className="flex items-center justify-between">
        <div className="h-4 bg-slate-300 dark:bg-slate-700 rounded w-32" />
        <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-12" />
      </div>
      <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-3/4" />
    </div>
  </Shimmer>
);

// User Card Skeleton
export const UserCardSkeleton = () => (
  <Shimmer className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl p-4 border border-white/10">
    <div className="flex items-center gap-3">
      <div className="w-12 h-12 bg-slate-300 dark:bg-slate-700 rounded-full" />
      <div className="flex-1 space-y-2">
        <div className="h-4 bg-slate-300 dark:bg-slate-700 rounded w-32" />
        <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-24" />
      </div>
      <div className="h-9 bg-slate-300 dark:bg-slate-700 rounded-lg w-20" />
    </div>
  </Shimmer>
);

// Profile Skeleton
export const ProfileSkeleton = () => (
  <div className="space-y-6 animate-pulse">
    {/* Cover & Avatar */}
    <div className="relative">
      <div className="h-48 bg-slate-300 dark:bg-slate-700 rounded-2xl" />
      <div className="absolute -bottom-16 left-6">
        <div className="w-32 h-32 bg-slate-300 dark:bg-slate-700 rounded-full border-4 border-white dark:border-slate-900" />
      </div>
    </div>

    {/* Profile Info */}
    <div className="pt-16 px-6 space-y-4">
      <div className="space-y-2">
        <div className="h-6 bg-slate-300 dark:bg-slate-700 rounded w-48" />
        <div className="h-4 bg-slate-300 dark:bg-slate-700 rounded w-32" />
      </div>
      <div className="h-4 bg-slate-300 dark:bg-slate-700 rounded w-full" />
      <div className="h-4 bg-slate-300 dark:bg-slate-700 rounded w-5/6" />
      
      {/* Stats */}
      <div className="flex gap-6 pt-4">
        <div className="space-y-1">
          <div className="h-6 bg-slate-300 dark:bg-slate-700 rounded w-12" />
          <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-16" />
        </div>
        <div className="space-y-1">
          <div className="h-6 bg-slate-300 dark:bg-slate-700 rounded w-12" />
          <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-16" />
        </div>
        <div className="space-y-1">
          <div className="h-6 bg-slate-300 dark:bg-slate-700 rounded w-12" />
          <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-16" />
        </div>
      </div>
    </div>

    {/* Posts Grid */}
    <div className="grid grid-cols-3 gap-1 px-6">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div key={i} className="aspect-square bg-slate-300 dark:bg-slate-700 rounded-lg" />
      ))}
    </div>
  </div>
);

// Comment Skeleton
export const CommentSkeleton = () => (
  <Shimmer className="flex gap-3 p-4">
    <div className="w-10 h-10 bg-slate-300 dark:bg-slate-700 rounded-full flex-shrink-0" />
    <div className="flex-1 space-y-2">
      <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-24" />
      <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-full" />
      <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-4/5" />
    </div>
  </Shimmer>
);

// Notification Skeleton
export const NotificationSkeleton = () => (
  <Shimmer className="flex items-start gap-3 p-4 border-b border-white/10">
    <div className="w-10 h-10 bg-slate-300 dark:bg-slate-700 rounded-full flex-shrink-0" />
    <div className="flex-1 space-y-2">
      <div className="h-4 bg-slate-300 dark:bg-slate-700 rounded w-3/4" />
      <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-1/2" />
    </div>
  </Shimmer>
);

// Generic Skeleton Loader with count
export default function SkeletonLoader({ type = 'post', count = 3 }) {
  const skeletonTypes = {
    post: PostCardSkeleton,
    vlog: VlogCardSkeleton,
    story: StoryRingSkeleton,
    chat: ChatListSkeleton,
    user: UserCardSkeleton,
    profile: ProfileSkeleton,
    comment: CommentSkeleton,
    notification: NotificationSkeleton,
  };

  const SkeletonComponent = skeletonTypes[type] || PostCardSkeleton;

  // Profile skeleton is single
  if (type === 'profile') {
    return <ProfileSkeleton />;
  }

  // Story skeletons render horizontally
  if (type === 'story') {
    return (
      <div className="flex gap-4 overflow-x-auto pb-2">
        {Array.from({ length: count }).map((_, i) => (
          <SkeletonComponent key={i} />
        ))}
      </div>
    );
  }

  // Default vertical list
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonComponent key={i} />
      ))}
    </div>
  );
}
