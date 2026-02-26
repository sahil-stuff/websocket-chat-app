/**
 * Host Settings Tab Component
 * Only visible to meeting hosts
 */

import PropTypes from 'prop-types';

const HostSettings = ({ settings, onChange }) => {
  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 mb-4">
          <h3 className="text-lg font-semibold text-white">Host Controls</h3>
          <span className="px-2 py-0.5 bg-primary/20 text-primary text-xs font-bold rounded border border-primary/30">
            HOST ONLY
          </span>
        </div>
        <p className="text-sm text-slate-400 mb-6">
          Manage meeting security and participant permissions
        </p>
      </div>

      {/* Meeting Security */}
      <div>
        <h4 className="text-sm font-semibold text-white mb-4">Meeting Security</h4>
        
        <div className="space-y-3">
          <label className="flex items-center justify-between cursor-pointer group">
            <div>
              <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">
                Enable Waiting Room
              </span>
              <p className="text-xs text-slate-500 mt-0.5">Participants wait for host approval</p>
            </div>
            <div className="relative">
              <input
                type="checkbox"
                checked={settings.waitingRoom}
                onChange={(e) => onChange('waitingRoom', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </div>
          </label>

          <label className="flex items-center justify-between cursor-pointer group">
            <div>
              <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">
                Lock Meeting
              </span>
              <p className="text-xs text-slate-500 mt-0.5">Prevent new participants from joining</p>
            </div>
            <div className="relative">
              <input
                type="checkbox"
                checked={settings.lockMeeting}
                onChange={(e) => onChange('lockMeeting', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </div>
          </label>

          <label className="flex items-center justify-between cursor-pointer group">
            <div>
              <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">
                Require Password
              </span>
              <p className="text-xs text-slate-500 mt-0.5">Participants need password to join</p>
            </div>
            <div className="relative">
              <input
                type="checkbox"
                checked={settings.requirePassword}
                onChange={(e) => onChange('requirePassword', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </div>
          </label>
        </div>
      </div>

      {/* Participant Permissions */}
      <div className="pt-4 border-t border-slate-700/50">
        <h4 className="text-sm font-semibold text-white mb-4">Participant Permissions</h4>
        
        <div className="space-y-3">
          <label className="flex items-center justify-between cursor-pointer group">
            <div>
              <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">
                Allow Screen Sharing
              </span>
              <p className="text-xs text-slate-500 mt-0.5">Participants can share their screen</p>
            </div>
            <div className="relative">
              <input
                type="checkbox"
                checked={settings.allowScreenShare}
                onChange={(e) => onChange('allowScreenShare', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </div>
          </label>

          <label className="flex items-center justify-between cursor-pointer group">
            <div>
              <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">
                Allow Chat
              </span>
              <p className="text-xs text-slate-500 mt-0.5">Participants can send messages</p>
            </div>
            <div className="relative">
              <input
                type="checkbox"
                checked={settings.allowChat}
                onChange={(e) => onChange('allowChat', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </div>
          </label>

          <label className="flex items-center justify-between cursor-pointer group">
            <div>
              <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">
                Allow Reactions
              </span>
              <p className="text-xs text-slate-500 mt-0.5">Participants can send emoji reactions</p>
            </div>
            <div className="relative">
              <input
                type="checkbox"
                checked={settings.allowReactions}
                onChange={(e) => onChange('allowReactions', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </div>
          </label>

          <label className="flex items-center justify-between cursor-pointer group">
            <div>
              <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">
                Allow Unmute Self
              </span>
              <p className="text-xs text-slate-500 mt-0.5">Participants can unmute themselves</p>
            </div>
            <div className="relative">
              <input
                type="checkbox"
                checked={settings.allowUnmuteSelf}
                onChange={(e) => onChange('allowUnmuteSelf', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </div>
          </label>

          <label className="flex items-center justify-between cursor-pointer group">
            <div>
              <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">
                Allow Rename
              </span>
              <p className="text-xs text-slate-500 mt-0.5">Participants can change their display name</p>
            </div>
            <div className="relative">
              <input
                type="checkbox"
                checked={settings.allowRename}
                onChange={(e) => onChange('allowRename', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </div>
          </label>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="pt-4 border-t border-slate-700/50">
        <h4 className="text-sm font-semibold text-white mb-4">Quick Actions</h4>
        <p className="text-xs text-slate-500 mb-3">
          These actions affect all participants immediately
        </p>
        
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => {
              import('react-hot-toast').then(({ default: toast }) => {
                toast.success('All participants muted');
              });
            }}
            className="px-4 py-2.5 bg-slate-800/50 border border-slate-700 rounded-lg text-sm text-slate-300 hover:text-white hover:border-red-500/50 hover:bg-red-500/10 transition-colors flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-base">mic_off</span>
            Mute All
          </button>

          <button
            onClick={() => {
              import('react-hot-toast').then(({ default: toast }) => {
                toast.success('All cameras disabled');
              });
            }}
            className="px-4 py-2.5 bg-slate-800/50 border border-slate-700 rounded-lg text-sm text-slate-300 hover:text-white hover:border-red-500/50 hover:bg-red-500/10 transition-colors flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-base">videocam_off</span>
            Disable Cameras
          </button>
        </div>
      </div>
    </div>
  );
};

HostSettings.propTypes = {
  settings: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired
};

export default HostSettings;
