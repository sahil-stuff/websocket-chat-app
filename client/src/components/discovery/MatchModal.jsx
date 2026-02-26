import GlassModal from '../ui/GlassModal';
import { getAvatarUrl, getFallbackAvatarUrl } from '../../utils/avatarUtils';

export default function MatchModal({ isOpen, onClose, matchedUser, onSendMessage }) {
  if (!matchedUser) return null;

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={onClose}
      title=""
      size="md"
      showCloseButton={false}
    >
      <div className="text-center py-6">
        {/* Celebration Animation */}
        <div className="mb-6 relative">
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-32 h-32 rounded-full bg-gradient-to-br from-pink-500 to-purple-500 animate-ping opacity-20" />
          </div>
          <div className="relative">
            <span className="material-symbols-outlined text-pink-500 text-8xl animate-bounce">
              favorite
            </span>
          </div>
        </div>

        {/* Match Text */}
        <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
          It's a Match!
        </h2>
        <p className="text-slate-600 dark:text-slate-400 mb-8">
          You and {matchedUser.name} liked each other
        </p>

        {/* User Avatars */}
        <div className="flex items-center justify-center gap-4 mb-8">
          <div className="relative">
            <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-pink-500">
              <img
                src={getAvatarUrl(matchedUser) || getFallbackAvatarUrl(matchedUser)}
                alt={matchedUser.name}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-pink-500 to-purple-500 flex items-center justify-center">
            <span className="material-symbols-outlined text-white text-2xl">favorite</span>
          </div>
          
          <div className="relative">
            <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-purple-500">
              <img
                src={getAvatarUrl({ avatar: null }) || getFallbackAvatarUrl({ name: 'You' })}
                alt="You"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-3">
          <button
            onClick={onSendMessage}
            className="w-full px-6 py-3 bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined">send</span>
            Send Message
          </button>
          
          <button
            onClick={onClose}
            className="w-full px-6 py-3 bg-white/70 dark:bg-white/5 hover:bg-white/90 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 rounded-xl font-semibold transition-colors border border-slate-200/50 dark:border-white/10"
          >
            Keep Swiping
          </button>
        </div>
      </div>
    </GlassModal>
  );
}
