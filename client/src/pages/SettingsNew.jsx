import { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { logout, updateUser } from '../store/slices/authSlice'
import { useNavigate } from 'react-router-dom'
import settingsService from '../services/settingsService'
import securityService from '../services/securityService'

export default function Settings() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user } = useSelector((state) => state.auth)
  
  const [activeSection, setActiveSection] = useState('account')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })
  
  // Account settings
  const [accountData, setAccountData] = useState({
    name: '',
    username: '',
    email: '',
    bio: ''
  })
  
  // Security settings
  const [securityData, setSecurityData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })
  
  // Privacy settings
  const [privacyData, setPrivacyData] = useState({
    profileVisibility: 'public',
    whoCanMessageYou: 'everyone',
    showOnlineStatus: true,
    showLastSeen: true,
    showMessagePreview: true,
    allowTagging: true,
    showLocation: false
  })
  
  // Appearance settings
  const [appearanceData, setAppearanceData] = useState({
    theme: 'system',
    language: 'en',
    fontSize: 'medium'
  })
  
  // Notification settings
  const [notificationData, setNotificationData] = useState({
    email: {
      enabled: true,
      messages: true,
      friendRequests: true,
      mentions: true,
      groupInvites: true
    },
    push: {
      enabled: true,
      messages: true,
      friendRequests: true,
      mentions: true,
      calls: true
    },
    inApp: {
      sound: true,
      desktop: true
    }
  })

  useEffect(() => {
    loadSettings()
    loadUserData()
  }, [])

  const loadUserData = () => {
    if (user) {
      setAccountData({
        name: user.name || '',
        username: user.handle || '',
        email: user.email || '',
        bio: user.bio || ''
      })
    }
  }

  const loadSettings = async () => {
    try {
      const response = await settingsService.getSettings()
      if (response.success && response.data?.settings) {
        const settings = response.data.settings
        
        // Load appearance
        if (settings.appearance) {
          setAppearanceData(settings.appearance)
          applyTheme(settings.appearance.theme)
        }
        
        // Load privacy
        if (settings.privacy) {
          setPrivacyData(settings.privacy)
        }
        
        // Load notifications
        if (settings.notifications) {
          setNotificationData(settings.notifications)
        }
      }
    } catch (error) {
      console.error('Failed to load settings:', error)
    }
  }

  const showMessage = (type, text) => {
    setMessage({ type, text })
    setTimeout(() => setMessage({ type: '', text: '' }), 3000)
  }

  const handleSaveAccount = async () => {
    setLoading(true)
    try {
      const response = await settingsService.updateAccount(accountData)
      if (response.success) {
        dispatch(updateUser(response.data.user))
        showMessage('success', 'Account settings updated successfully')
      }
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Failed to update account')
    } finally {
      setLoading(false)
    }
  }

  const handleChangePassword = async () => {
    if (securityData.newPassword !== securityData.confirmPassword) {
      showMessage('error', 'Passwords do not match')
      return
    }
    
    setLoading(true)
    try {
      const response = await securityService.changePassword(
        securityData.currentPassword,
        securityData.newPassword,
        securityData.confirmPassword
      )
      if (response.success) {
        showMessage('success', 'Password changed successfully')
        setSecurityData({ currentPassword: '', newPassword: '', confirmPassword: '' })
      }
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Failed to change password')
    } finally {
      setLoading(false)
    }
  }

  const handleSavePrivacy = async () => {
    setLoading(true)
    try {
      const response = await settingsService.updatePrivacy(privacyData)
      if (response.success) {
        showMessage('success', 'Privacy settings updated successfully')
      }
    } catch (error) {
      showMessage('error', 'Failed to update privacy settings')
    } finally {
      setLoading(false)
    }
  }

  const handleSaveAppearance = async () => {
    setLoading(true)
    try {
      const response = await settingsService.updateAppearance(appearanceData)
      if (response.success) {
        applyTheme(appearanceData.theme)
        showMessage('success', 'Appearance settings updated successfully')
      }
    } catch (error) {
      showMessage('error', 'Failed to update appearance settings')
    } finally {
      setLoading(false)
    }
  }

  const handleSaveNotifications = async () => {
    setLoading(true)
    try {
      const response = await settingsService.updateNotifications(notificationData)
      if (response.success) {
        showMessage('success', 'Notification settings updated successfully')
      }
    } catch (error) {
      showMessage('error', 'Failed to update notification settings')
    } finally {
      setLoading(false)
    }
  }

  const applyTheme = (theme) => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark')
      localStorage.setItem('theme', 'dark')
    } else if (theme === 'light') {
      document.documentElement.classList.remove('dark')
      localStorage.setItem('theme', 'light')
    } else {
      // System preference
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      document.documentElement.classList.toggle('dark', prefersDark)
      localStorage.setItem('theme', 'system')
    }
  }

  const handleDeleteAccount = async () => {
    if (!window.confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
      return
    }
    
    const confirmation = window.prompt('Type "DELETE" to confirm account deletion:')
    if (confirmation !== 'DELETE') {
      return
    }
    
    try {
      // TODO: Implement delete account endpoint
      showMessage('error', 'Account deletion not yet implemented')
    } catch (error) {
      showMessage('error', 'Failed to delete account')
    }
  }

  const handleLogout = () => {
    dispatch(logout())
    navigate('/login')
  }

  const renderAccountSettings = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Account Settings</h2>
      
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          Full Name
        </label>
        <input
          type="text"
          value={accountData.name}
          onChange={(e) => setAccountData({ ...accountData, name: e.target.value })}
          placeholder={user?.name || 'Enter your full name'}
          className="w-full px-4 py-2 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          Username
        </label>
        <input
          type="text"
          value={accountData.username}
          onChange={(e) => setAccountData({ ...accountData, username: e.target.value })}
          placeholder={user?.handle || 'Enter your username'}
          className="w-full px-4 py-2 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          Email
        </label>
        <input
          type="email"
          value={accountData.email}
          onChange={(e) => setAccountData({ ...accountData, email: e.target.value })}
          placeholder={user?.email || 'Enter your email'}
          className="w-full px-4 py-2 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          Bio
        </label>
        <textarea
          value={accountData.bio}
          onChange={(e) => setAccountData({ ...accountData, bio: e.target.value })}
          placeholder="Updated bio"
          rows={4}
          className="w-full px-4 py-2 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
        />
      </div>

      <button
        onClick={handleSaveAccount}
        disabled={loading}
        className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50"
      >
        {loading ? 'Saving...' : 'Save Changes'}
      </button>
    </div>
  )

  const renderSecuritySettings = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Security Settings</h2>
      
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          Current Password
        </label>
        <input
          type="password"
          value={securityData.currentPassword}
          onChange={(e) => setSecurityData({ ...securityData, currentPassword: e.target.value })}
          className="w-full px-4 py-2 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          New Password
        </label>
        <input
          type="password"
          value={securityData.newPassword}
          onChange={(e) => setSecurityData({ ...securityData, newPassword: e.target.value })}
          className="w-full px-4 py-2 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          Confirm New Password
        </label>
        <input
          type="password"
          value={securityData.confirmPassword}
          onChange={(e) => setSecurityData({ ...securityData, confirmPassword: e.target.value })}
          className="w-full px-4 py-2 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
        />
      </div>

      <button
        onClick={handleChangePassword}
        disabled={loading}
        className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50"
      >
        {loading ? 'Changing...' : 'Change Password'}
      </button>

      <div className="pt-6 border-t border-slate-300 dark:border-slate-600">
        <h3 className="text-xl font-bold text-red-600 mb-4">Danger Zone</h3>
        <p className="text-slate-600 dark:text-slate-400 mb-4">
          Once you delete your account, there is no going back. Please be certain.
        </p>
        <button
          onClick={handleDeleteAccount}
          className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition-colors"
        >
          Delete Account
        </button>
      </div>
    </div>
  )

  const renderPrivacySettings = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Privacy Settings</h2>
      
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          Profile Visibility
        </label>
        <select
          value={privacyData.profileVisibility}
          onChange={(e) => setPrivacyData({ ...privacyData, profileVisibility: e.target.value })}
          className="w-full px-4 py-2 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
        >
          <option value="public">Public</option>
          <option value="friends">Friends Only</option>
          <option value="private">Private</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          Who can message you?
        </label>
        <select
          value={privacyData.whoCanMessageYou}
          onChange={(e) => setPrivacyData({ ...privacyData, whoCanMessageYou: e.target.value })}
          className="w-full px-4 py-2 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
        >
          <option value="everyone">Everyone</option>
          <option value="friends">Friends Only</option>
          <option value="nobody">Nobody</option>
        </select>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-slate-700 dark:text-slate-300">Show Online Status</span>
        <button
          onClick={() => setPrivacyData({ ...privacyData, showOnlineStatus: !privacyData.showOnlineStatus })}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
            privacyData.showOnlineStatus ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
              privacyData.showOnlineStatus ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-slate-700 dark:text-slate-300">Show Last Seen</span>
        <button
          onClick={() => setPrivacyData({ ...privacyData, showLastSeen: !privacyData.showLastSeen })}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
            privacyData.showLastSeen ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
              privacyData.showLastSeen ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-slate-700 dark:text-slate-300">Show Message Preview</span>
        <button
          onClick={() => setPrivacyData({ ...privacyData, showMessagePreview: !privacyData.showMessagePreview })}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
            privacyData.showMessagePreview ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
              privacyData.showMessagePreview ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-slate-700 dark:text-slate-300">Show Message Type in Preview</span>
        <button
          onClick={() => setPrivacyData({ ...privacyData, showMessageTypePreview: !privacyData.showMessageTypePreview })}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
            privacyData.showMessageTypePreview ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
              privacyData.showMessageTypePreview ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      <button
        onClick={handleSavePrivacy}
        disabled={loading}
        className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50"
      >
        {loading ? 'Saving...' : 'Save Privacy Settings'}
      </button>
    </div>
  )

  const renderAppearanceSettings = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Appearance</h2>
      
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          Theme
        </label>
        <select
          value={appearanceData.theme}
          onChange={(e) => setAppearanceData({ ...appearanceData, theme: e.target.value })}
          className="w-full px-4 py-2 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
          <option value="system">System</option>
        </select>
      </div>

      <button
        onClick={handleSaveAppearance}
        disabled={loading}
        className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50"
      >
        {loading ? 'Saving...' : 'Save Appearance'}
      </button>
    </div>
  )

  const renderNotificationSettings = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Notifications</h2>
      
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Email Notifications</h3>
        
        <div className="flex items-center justify-between">
          <span className="text-slate-700 dark:text-slate-300">Enable Email Notifications</span>
          <button
            onClick={() => setNotificationData({
              ...notificationData,
              email: { ...notificationData.email, enabled: !notificationData.email.enabled }
            })}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              notificationData.email.enabled ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                notificationData.email.enabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-slate-700 dark:text-slate-300">Messages</span>
          <button
            onClick={() => setNotificationData({
              ...notificationData,
              email: { ...notificationData.email, messages: !notificationData.email.messages }
            })}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              notificationData.email.messages ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                notificationData.email.messages ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      <button
        onClick={handleSaveNotifications}
        disabled={loading}
        className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50"
      >
        {loading ? 'Saving...' : 'Save Notifications'}
      </button>
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={() => navigate(-1)}
            className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            ← Back
          </button>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Settings</h1>
          <div className="w-16" />
        </div>

        {message.text && (
          <div className={`mb-6 p-4 rounded-lg ${
            message.type === 'success' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
            'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
          }`}>
            {message.text}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Sidebar */}
          <div className="md:col-span-1">
            <div className="bg-white dark:bg-slate-800 rounded-xl p-4 space-y-2">
              {[
                { id: 'account', label: 'Account', icon: '👤' },
                { id: 'privacy', label: 'Privacy', icon: '🔒' },
                { id: 'security', label: 'Security', icon: '🛡️' },
                { id: 'appearance', label: 'Appearance', icon: '🎨' },
                { id: 'notifications', label: 'Notifications', icon: '🔔' }
              ].map((section) => (
                <button
                  key={section.id}
                  onClick={() => setActiveSection(section.id)}
                  className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                    activeSection === section.id
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  <span className="mr-2">{section.icon}</span>
                  {section.label}
                </button>
              ))}
            </div>
          </div>

          {/* Content */}
          <div className="md:col-span-3">
            <div className="bg-white dark:bg-slate-800 rounded-xl p-6">
              {activeSection === 'account' && renderAccountSettings()}
              {activeSection === 'security' && renderSecuritySettings()}
              {activeSection === 'privacy' && renderPrivacySettings()}
              {activeSection === 'appearance' && renderAppearanceSettings()}
              {activeSection === 'notifications' && renderNotificationSettings()}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
