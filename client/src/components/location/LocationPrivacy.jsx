import { useState } from 'react'
import { 
  EyeIcon, 
  EyeSlashIcon, 
  UserGroupIcon, 
  GlobeAltIcon,
  ClockIcon,
  ShieldCheckIcon
} from '@heroicons/react/24/outline'
import locationService from '../../services/locationService'

function LocationPrivacy({ onClose }) {
  const [settings, setSettings] = useState({
    shareLocation: true,
    visibility: 'friends', // 'everyone', 'friends', 'nobody'
    ghostMode: false,
    showDistance: true,
    trackHistory: true
  })
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    try {
      await locationService.updatePrivacySettings(settings)
      alert('Privacy settings updated successfully!')
      onClose()
    } catch (error) {
      console.error('Error updating privacy settings:', error)
      alert('Failed to update privacy settings')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <ShieldCheckIcon className="w-6 h-6 text-blue-500" />
          Location Privacy Settings
        </h2>
        <button
          onClick={onClose}
          className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          ✕
        </button>
      </div>

      <div className="space-y-6">
        {/* Share Location Toggle */}
        <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${settings.shareLocation ? 'bg-blue-100 dark:bg-blue-900' : 'bg-gray-200 dark:bg-gray-600'}`}>
              {settings.shareLocation ? (
                <EyeIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              ) : (
                <EyeSlashIcon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              )}
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">Share Location</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Allow others to see your location
              </p>
            </div>
          </div>
          <button
            onClick={() => setSettings({ ...settings, shareLocation: !settings.shareLocation })}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              settings.shareLocation ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.shareLocation ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Visibility Settings */}
        <div className="space-y-3">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Who can see your location?
          </label>
          <div className="space-y-2">
            {[
              { value: 'everyone', label: 'Everyone', icon: GlobeAltIcon, description: 'Visible to all users' },
              { value: 'friends', label: 'Friends Only', icon: UserGroupIcon, description: 'Only your friends can see' },
              { value: 'nobody', label: 'Nobody', icon: EyeSlashIcon, description: 'Hidden from everyone' }
            ].map((option) => (
              <button
                key={option.value}
                onClick={() => setSettings({ ...settings, visibility: option.value })}
                className={`w-full flex items-center gap-3 p-4 rounded-lg border-2 transition-all ${
                  settings.visibility === option.value
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                }`}
              >
                <option.icon className={`w-5 h-5 ${
                  settings.visibility === option.value ? 'text-blue-600' : 'text-gray-400'
                }`} />
                <div className="flex-1 text-left">
                  <div className="font-medium text-gray-900 dark:text-white">{option.label}</div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">{option.description}</div>
                </div>
                {settings.visibility === option.value && (
                  <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center">
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 12 12">
                      <path d="M10 3L4.5 8.5L2 6" stroke="currentColor" strokeWidth="2" fill="none" />
                    </svg>
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Ghost Mode */}
        <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${settings.ghostMode ? 'bg-purple-100 dark:bg-purple-900' : 'bg-gray-200 dark:bg-gray-600'}`}>
              <EyeSlashIcon className={`w-5 h-5 ${settings.ghostMode ? 'text-purple-600 dark:text-purple-400' : 'text-gray-600 dark:text-gray-400'}`} />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">Ghost Mode</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Completely invisible to everyone
              </p>
            </div>
          </div>
          <button
            onClick={() => setSettings({ ...settings, ghostMode: !settings.ghostMode })}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              settings.ghostMode ? 'bg-purple-600' : 'bg-gray-300 dark:bg-gray-600'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.ghostMode ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Show Distance Toggle */}
        <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${settings.showDistance ? 'bg-green-100 dark:bg-green-900' : 'bg-gray-200 dark:bg-gray-600'}`}>
              <GlobeAltIcon className={`w-5 h-5 ${settings.showDistance ? 'text-green-600 dark:text-green-400' : 'text-gray-600 dark:text-gray-400'}`} />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">Show Distance</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Display how far away you are
              </p>
            </div>
          </div>
          <button
            onClick={() => setSettings({ ...settings, showDistance: !settings.showDistance })}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              settings.showDistance ? 'bg-green-600' : 'bg-gray-300 dark:bg-gray-600'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.showDistance ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Location History Toggle */}
        <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${settings.trackHistory ? 'bg-orange-100 dark:bg-orange-900' : 'bg-gray-200 dark:bg-gray-600'}`}>
              <ClockIcon className={`w-5 h-5 ${settings.trackHistory ? 'text-orange-600 dark:text-orange-400' : 'text-gray-600 dark:text-gray-400'}`} />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">Location History</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Save your location history
              </p>
            </div>
          </div>
          <button
            onClick={() => setSettings({ ...settings, trackHistory: !settings.trackHistory })}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              settings.trackHistory ? 'bg-orange-600' : 'bg-gray-300 dark:bg-gray-600'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.trackHistory ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 font-medium"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>

      {/* Info Note */}
      <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
        <p className="text-sm text-blue-800 dark:text-blue-300">
          <strong>Note:</strong> Your privacy is important to us. Location data is encrypted and you have full control over who can see your location.
        </p>
      </div>
    </div>
  )
}

export default LocationPrivacy
