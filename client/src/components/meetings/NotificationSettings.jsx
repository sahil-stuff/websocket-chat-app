/**
 * Notification Settings Tab Component
 */

import PropTypes from 'prop-types';
import toast from 'react-hot-toast';

const NotificationSettings = ({ settings, onChange }) => {
  const testNotification = () => {
    toast.success('This is a test notification!', {
      icon: '🔔',
      duration: 3000
    });
  };

  const testSound = () => {
    const audio = new Audio('/sounds/notification.mp3');
    audio.volume = settings.soundVolume / 100;
    audio.play().catch(() => {
      toast.error('Failed to play notification sound');
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-white mb-4">Notification Settings</h3>
        <p className="text-sm text-slate-400 mb-6">
          Control how you receive notifications during meetings
        </p>
      </div>

      {/* Sound Notifications */}
      <div>
        <h4 className="text-sm font-semibold text-white mb-4">Sound Notifications</h4>
        
        <div className="space-y-3">
          <label className="flex items-center justify-between cursor-pointer group">
            <div>
              <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">
                Join/Leave Sound
              </span>
              <p className="text-xs text-slate-500 mt-0.5">Play sound when participants join or leave</p>
            </div>
            <div className="relative">
              <input
                type="checkbox"
                checked={settings.joinLeaveSound}
                onChange={(e) => onChange('joinLeaveSound', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </div>
          </label>

          <label className="flex items-center justify-between cursor-pointer group">
            <div>
              <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">
                Chat Message Sound
              </span>
              <p className="text-xs text-slate-500 mt-0.5">Play sound for new chat messages</p>
            </div>
            <div className="relative">
              <input
                type="checkbox"
                checked={settings.chatSound}
                onChange={(e) => onChange('chatSound', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </div>
          </label>

          <label className="flex items-center justify-between cursor-pointer group">
            <div>
              <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">
                Raise Hand Sound
              </span>
              <p className="text-xs text-slate-500 mt-0.5">Play sound when someone raises hand</p>
            </div>
            <div className="relative">
              <input
                type="checkbox"
                checked={settings.raiseHandSound}
                onChange={(e) => onChange('raiseHandSound', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </div>
          </label>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-slate-300">
              Sound Volume: {settings.soundVolume}%
            </label>
            <button
              onClick={testSound}
              className="px-3 py-1.5 bg-primary/20 text-primary border border-primary/30 rounded-lg text-xs font-medium hover:bg-primary/30 transition-colors"
            >
              Test Sound
            </button>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={settings.soundVolume}
            onChange={(e) => onChange('soundVolume', parseInt(e.target.value))}
            className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer slider"
          />
        </div>
      </div>

      {/* Desktop Notifications */}
      <div className="pt-4 border-t border-slate-700/50">
        <h4 className="text-sm font-semibold text-white mb-4">Desktop Notifications</h4>
        
        <div className="space-y-3">
          <label className="flex items-center justify-between cursor-pointer group">
            <div>
              <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">
                Enable Desktop Notifications
              </span>
              <p className="text-xs text-slate-500 mt-0.5">Show system notifications</p>
            </div>
            <div className="relative">
              <input
                type="checkbox"
                checked={settings.desktopNotifications}
                onChange={(e) => onChange('desktopNotifications', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </div>
          </label>

          <button
            onClick={testNotification}
            className="w-full px-4 py-2 bg-slate-800/50 border border-slate-700 rounded-lg text-sm text-slate-300 hover:text-white hover:border-primary/50 transition-colors"
          >
            Test Notification
          </button>
        </div>
      </div>

      {/* In-Meeting Notifications */}
      <div className="pt-4 border-t border-slate-700/50">
        <h4 className="text-sm font-semibold text-white mb-4">In-Meeting Notifications</h4>
        
        <div className="space-y-3">
          <label className="flex items-center justify-between cursor-pointer group">
            <div>
              <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">
                Show Join/Leave Messages
              </span>
              <p className="text-xs text-slate-500 mt-0.5">Display when participants join or leave</p>
            </div>
            <div className="relative">
              <input
                type="checkbox"
                checked={settings.showJoinLeave}
                onChange={(e) => onChange('showJoinLeave', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </div>
          </label>

          <label className="flex items-center justify-between cursor-pointer group">
            <div>
              <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">
                Show Chat Notifications
              </span>
              <p className="text-xs text-slate-500 mt-0.5">Display badge for new messages</p>
            </div>
            <div className="relative">
              <input
                type="checkbox"
                checked={settings.showChatNotifications}
                onChange={(e) => onChange('showChatNotifications', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </div>
          </label>
        </div>
      </div>
    </div>
  );
};

NotificationSettings.propTypes = {
  settings: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired
};

export default NotificationSettings;
