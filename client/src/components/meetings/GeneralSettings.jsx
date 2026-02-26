/**
 * General Settings Tab Component
 */

import PropTypes from 'prop-types';

const GeneralSettings = ({ settings, onChange }) => {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-white mb-4">General Settings</h3>
        <p className="text-sm text-slate-400 mb-6">
          Customize your meeting experience
        </p>
      </div>

      {/* Display Settings */}
      <div>
        <h4 className="text-sm font-semibold text-white mb-4">Display</h4>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Theme
            </label>
            <select
              value={settings.theme}
              onChange={(e) => onChange('theme', e.target.value)}
              className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-primary transition-colors"
            >
              <option value="dark">Dark</option>
              <option value="light">Light</option>
              <option value="auto">Auto (System)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Font Size
            </label>
            <select
              value={settings.fontSize}
              onChange={(e) => onChange('fontSize', e.target.value)}
              className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-primary transition-colors"
            >
              <option value="small">Small</option>
              <option value="medium">Medium</option>
              <option value="large">Large</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Language
            </label>
            <select
              value={settings.language}
              onChange={(e) => onChange('language', e.target.value)}
              className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-primary transition-colors"
            >
              <option value="en">English</option>
              <option value="es">Español</option>
              <option value="fr">Français</option>
              <option value="de">Deutsch</option>
            </select>
          </div>
        </div>
      </div>

      {/* Meeting Preferences */}
      <div className="pt-4 border-t border-slate-700/50">
        <h4 className="text-sm font-semibold text-white mb-4">Meeting Preferences</h4>
        
        <div className="space-y-3">
          <label className="flex items-center justify-between cursor-pointer group">
            <div>
              <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">
                Auto-join Audio
              </span>
              <p className="text-xs text-slate-500 mt-0.5">Automatically connect audio when joining</p>
            </div>
            <div className="relative">
              <input
                type="checkbox"
                checked={settings.autoJoinAudio}
                onChange={(e) => onChange('autoJoinAudio', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </div>
          </label>

          <label className="flex items-center justify-between cursor-pointer group">
            <div>
              <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">
                Auto-start Video
              </span>
              <p className="text-xs text-slate-500 mt-0.5">Turn on camera when joining</p>
            </div>
            <div className="relative">
              <input
                type="checkbox"
                checked={settings.autoStartVideo}
                onChange={(e) => onChange('autoStartVideo', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </div>
          </label>

          <label className="flex items-center justify-between cursor-pointer group">
            <div>
              <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">
                Always Show Captions
              </span>
              <p className="text-xs text-slate-500 mt-0.5">Display captions when available</p>
            </div>
            <div className="relative">
              <input
                type="checkbox"
                checked={settings.alwaysShowCaptions}
                onChange={(e) => onChange('alwaysShowCaptions', e.target.checked)}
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

GeneralSettings.propTypes = {
  settings: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired
};

export default GeneralSettings;
