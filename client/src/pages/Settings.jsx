import { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { logout, updateUser } from '../store/slices/authSlice'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import SecurityQuestionsModal from '../components/settings/SecurityQuestionsModal'

export default function Settings() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user, token } = useSelector((state) => state.auth)
  const [activeSection, setActiveSection] = useState('account')
  const [showSecurityQuestionsModal, setShowSecurityQuestionsModal] = useState(false)
  const [isDarkMode, setIsDarkMode] = useState(() => {
    // Initialize from localStorage
    return localStorage.getItem('darkMode') === 'true'
  })
  const [formData, setFormData] = useState({
    fullName: user?.fullName || '',
    username: user?.username || '',
    email: user?.email || '',
    bio: user?.bio || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })
  const [privacySettings, setPrivacySettings] = useState({
    profileVisibility: 'public',
    showOnlineStatus: true,
    showLastSeen: true,
    allowMessages: 'everyone',
    showMessagePreview: true
  })
  const [notificationSettings, setNotificationSettings] = useState({
    pushNotifications: true,
    emailNotifications: true,
    messageNotifications: true,
    commentNotifications: true,
    likeNotifications: true
  })

  useEffect(() => {
    loadSettings()
    // Apply dark mode from localStorage on mount
    const savedDarkMode = localStorage.getItem('darkMode') === 'true'
    document.documentElement.classList.toggle('dark', savedDarkMode)
  }, [token])

  const loadSettings = async () => {
    try {
      // Get settings from user profile endpoint
      const response = await api.get(`/users/${user?.handle || 'me'}`)
      console.log('[Settings] Load settings response:', response)
      
      if (response.success || response.data?.success) {
        const userProfile = response.user || response.data?.user || response.data
        console.log('[Settings] User profile:', userProfile)
        
        // Load privacy settings
        if (userProfile.privacySettings) {
          console.log('[Settings] Loading privacy settings:', userProfile.privacySettings)
          setPrivacySettings({
            profileVisibility: userProfile.privacySettings.profileVisibility || 'public',
            showOnlineStatus: userProfile.privacySettings.showOnlineStatus !== false,
            showLastSeen: userProfile.privacySettings.showLastSeen !== false,
            allowMessages: userProfile.privacySettings.allowMessagesFrom || 'everyone',
            showMessagePreview: userProfile.privacySettings.showMessagePreview !== false
          })
        }
        
        // Load notification settings
        if (userProfile.notificationSettings) {
          console.log('[Settings] Loading notification settings:', userProfile.notificationSettings)
          setNotificationSettings({
            pushNotifications: userProfile.notificationSettings.push !== false,
            emailNotifications: userProfile.notificationSettings.email !== false,
            messageNotifications: userProfile.notificationSettings.messages !== false,
            commentNotifications: userProfile.notificationSettings.comments !== false,
            likeNotifications: userProfile.notificationSettings.likes !== false
          })
        }
      }
    } catch (error) {
      console.error('Failed to load settings:', error)
    }
  }

  const handleUpdateProfile = async () => {
    try {
      const response = await api.patch(`/users/profile`, {
        name: formData.fullName,
        bio: formData.bio
      })
      if (response.success) {
        alert('Profile updated successfully')
      }
    } catch (error) {
      console.error('Failed to update profile:', error)
      alert(error.response?.data?.message || 'Failed to update profile')
    }
  }

  const handleChangePassword = async () => {
    if (formData.newPassword !== formData.confirmPassword) {
      alert('New passwords do not match')
      return
    }
    try {
      const response = await api.post(`/auth/password/change`, {
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword
      })
      if (response.success) {
        alert('Password changed successfully')
        setFormData({ ...formData, currentPassword: '', newPassword: '', confirmPassword: '' })
      }
    } catch (error) {
      console.error('Failed to change password:', error)
      alert(error.response?.data?.message || 'Failed to change password')
    }
  }

  const handleUpdatePrivacy = async () => {
    try {
      await api.patch(`/users/settings`, {
        privacySettings: privacySettings
      })
      
      // Update Redux store with new privacy settings
      dispatch(updateUser({
        privacySettings: privacySettings
      }))
      
      alert('Privacy settings updated')
    } catch (error) {
      console.error('Failed to update privacy:', error)
      alert('Failed to update privacy settings')
    }
  }

  const handleUpdateNotifications = async () => {
    try {
      await api.patch(`/users/settings`, {
        notificationSettings: notificationSettings
      })
      alert('Notification settings updated')
    } catch (error) {
      console.error('Failed to update notifications:', error)
    }
  }

  const handleLogout = () => {
    dispatch(logout())
    navigate('/login')
  }

  const handleDeleteAccount = async () => {
    if (confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
      const password = prompt('Please enter your password to confirm account deletion:')
      if (!password) return
      
      try {
        await api.delete(`/users/account`, { 
          data: { password, confirmation: 'DELETE' } 
        })
        dispatch(logout())
        navigate('/register')
      } catch (error) {
        console.error('Failed to delete account:', error)
        alert('Failed to delete account')
      }
    }
  }

  const sections = [
    { id: 'account', name: 'Account', icon: 'person' },
    { id: 'privacy', name: 'Privacy', icon: 'lock' },
    { id: 'notifications', name: 'Notifications', icon: 'notifications' },
    { id: 'appearance', name: 'Appearance', icon: 'palette' },
    { id: 'security', name: 'Security', icon: 'security' }
  ]

  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark p-4 sm:p-6 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-1 sm:mb-2">Settings</h1>
          <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base">Manage your account and preferences</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 sm:gap-6">
            {/* Sidebar / Top Navigation Tabs on Mobile */}
            <div className="md:col-span-1">
              <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-2 border border-white/10 flex flex-row overflow-x-auto md:flex-col md:overflow-x-visible scrollbar-none gap-1">
                {sections.map((section) => (
                  <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id)}
                    className={`flex-shrink-0 md:w-full flex items-center gap-2 sm:gap-3 px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-xl transition-colors text-sm sm:text-base ${
                      activeSection === section.id
                        ? 'bg-[#0d59f2] text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-white/50 dark:hover:bg-white/10'
                    }`}
                  >
                    <span className="material-symbols-outlined text-lg sm:text-xl">{section.icon}</span>
                    <span className="font-medium whitespace-nowrap">{section.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Content */}
            <div className="md:col-span-3">
              <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-white/10">
                {activeSection === 'account' && (
                  <div className="space-y-6">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Account Settings</h2>
                    <div>
                      <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">Full Name</label>
                      <input
                        type="text"
                        value={formData.fullName}
                        onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                        placeholder={user?.name || user?.fullName || 'Enter your full name'}
                        className="w-full px-4 py-2 rounded-lg bg-white/50 dark:bg-white/10 border border-white/20 text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 focus:outline-none focus:border-[#0d59f2]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">Username</label>
                      <input
                        type="text"
                        value={formData.username}
                        onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                        placeholder={user?.handle || user?.username || 'Enter your username'}
                        className="w-full px-4 py-2 rounded-lg bg-white/50 dark:bg-white/10 border border-white/20 text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 focus:outline-none focus:border-[#0d59f2]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">Email</label>
                      <input
                        type="email"
                        value={formData.email}
                        disabled
                        placeholder={user?.email || 'your.email@example.com'}
                        className="w-full px-4 py-2 rounded-lg bg-white/30 dark:bg-white/5 border border-white/20 text-slate-600 dark:text-slate-400 cursor-not-allowed"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">Bio</label>
                      <textarea
                        rows="3"
                        value={formData.bio}
                        onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                        className="w-full px-4 py-2 rounded-lg bg-white/50 dark:bg-white/10 border border-white/20 text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 focus:outline-none focus:border-[#0d59f2]"
                        placeholder={user?.bio || "Tell us about yourself"}
                      />
                    </div>
                    <button
                      onClick={handleUpdateProfile}
                      className="px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-lg font-semibold transition-colors"
                    >
                      Save Changes
                    </button>
                  </div>
                )}

                {activeSection === 'privacy' && (
                  <div className="space-y-6">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Privacy Settings</h2>
                    <div>
                      <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">Profile Visibility</label>
                      <select
                        value={privacySettings.profileVisibility}
                        onChange={(e) => setPrivacySettings({ ...privacySettings, profileVisibility: e.target.value })}
                        className="w-full px-4 py-2 rounded-lg bg-white/50 dark:bg-white/10 border border-white/20 text-slate-900 dark:text-white focus:outline-none focus:border-[#0d59f2]"
                      >
                        <option value="public" className="bg-white dark:bg-[#101622]">Public</option>
                        <option value="friends" className="bg-white dark:bg-[#101622]">Friends Only</option>
                        <option value="private" className="bg-white dark:bg-[#101622]">Private</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">Who can message you?</label>
                      <select
                        value={privacySettings.allowMessages}
                        onChange={(e) => setPrivacySettings({ ...privacySettings, allowMessages: e.target.value })}
                        className="w-full px-4 py-2 rounded-lg bg-white/50 dark:bg-white/10 border border-white/20 text-slate-900 dark:text-white focus:outline-none focus:border-[#0d59f2]"
                      >
                        <option value="everyone" className="bg-white dark:bg-[#101622]">Everyone</option>
                        <option value="friends" className="bg-white dark:bg-[#101622]">Friends Only</option>
                        <option value="nobody" className="bg-white dark:bg-[#101622]">Nobody</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-slate-900 dark:text-white font-medium">Show Message Preview</h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400">Display actual message content in chat list</p>
                      </div>
                      <button
                        onClick={() => setPrivacySettings({ ...privacySettings, showMessagePreview: !privacySettings.showMessagePreview })}
                        className={`w-12 h-6 rounded-full transition-colors ${privacySettings.showMessagePreview ? 'bg-[#0d59f2]' : 'bg-slate-300 dark:bg-slate-600'}`}
                      >
                        <div className={`w-5 h-5 bg-white rounded-full transition-transform ${privacySettings.showMessagePreview ? 'translate-x-6' : 'translate-x-1'}`} />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-slate-900 dark:text-white font-medium">Show Message Type in Preview</h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400">Show media type (Photo, Voice, Document) when content preview is off</p>
                      </div>
                      <button
                        onClick={() => setPrivacySettings({ ...privacySettings, showMessageTypePreview: !privacySettings.showMessageTypePreview })}
                        className={`w-12 h-6 rounded-full transition-colors ${privacySettings.showMessageTypePreview ? 'bg-[#0d59f2]' : 'bg-slate-300 dark:bg-slate-600'}`}
                      >
                        <div className={`w-5 h-5 bg-white rounded-full transition-transform ${privacySettings.showMessageTypePreview ? 'translate-x-6' : 'translate-x-1'}`} />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-900 dark:text-white">Show Online Status</span>
                      <button
                        onClick={() => setPrivacySettings({ ...privacySettings, showOnlineStatus: !privacySettings.showOnlineStatus })}
                        className={`w-12 h-6 rounded-full transition-colors ${privacySettings.showOnlineStatus ? 'bg-[#0d59f2]' : 'bg-slate-300 dark:bg-slate-600'}`}
                      >
                        <div className={`w-5 h-5 bg-white rounded-full transition-transform ${privacySettings.showOnlineStatus ? 'translate-x-6' : 'translate-x-1'}`} />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-900 dark:text-white">Show Last Seen</span>
                      <button
                        onClick={() => setPrivacySettings({ ...privacySettings, showLastSeen: !privacySettings.showLastSeen })}
                        className={`w-12 h-6 rounded-full transition-colors ${privacySettings.showLastSeen ? 'bg-[#0d59f2]' : 'bg-slate-300 dark:bg-slate-600'}`}
                      >
                        <div className={`w-5 h-5 bg-white rounded-full transition-transform ${privacySettings.showLastSeen ? 'translate-x-6' : 'translate-x-1'}`} />
                      </button>
                    </div>
                    <button
                      onClick={handleUpdatePrivacy}
                      className="px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-lg font-semibold transition-colors"
                    >
                      Save Privacy Settings
                    </button>
                  </div>
                )}

                {activeSection === 'notifications' && (
                  <div className="space-y-6">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Notification Settings</h2>
                    {Object.entries(notificationSettings).map(([key, value]) => (
                      <div key={key} className="flex items-center justify-between">
                        <span className="text-slate-900 dark:text-white capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                        <button
                          onClick={() => setNotificationSettings({ ...notificationSettings, [key]: !value })}
                          className={`w-12 h-6 rounded-full transition-colors ${value ? 'bg-[#0d59f2]' : 'bg-slate-300 dark:bg-slate-600'}`}
                        >
                          <div className={`w-5 h-5 bg-white rounded-full transition-transform ${value ? 'translate-x-6' : 'translate-x-1'}`} />
                        </button>
                      </div>
                    ))}
                    <button
                      onClick={handleUpdateNotifications}
                      className="px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-lg font-semibold transition-colors"
                    >
                      Save Notification Settings
                    </button>
                  </div>
                )}

                {activeSection === 'appearance' && (
                  <div className="space-y-6">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Appearance Settings</h2>
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-slate-900 dark:text-white font-medium">Dark Mode</h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400">Toggle between light and dark theme</p>
                      </div>
                      <button
                        onClick={() => {
                          const newValue = !isDarkMode
                          setIsDarkMode(newValue)
                          localStorage.setItem('darkMode', newValue)
                          document.documentElement.classList.toggle('dark', newValue)
                        }}
                        className={`w-12 h-6 rounded-full transition-colors ${isDarkMode ? 'bg-[#0d59f2]' : 'bg-slate-300'}`}
                      >
                        <div className={`w-5 h-5 bg-white rounded-full transition-transform ${isDarkMode ? 'translate-x-6' : 'translate-x-1'}`} />
                      </button>
                    </div>
                  </div>
                )}

                {activeSection === 'security' && (
                  <div className="space-y-6">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Security Settings</h2>
                    
                    {/* Password Change Section */}
                    <div className="bg-white/30 dark:bg-white/5 rounded-xl p-6 border border-white/10">
                      <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Change Password</h3>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">Current Password</label>
                          <input
                            type="password"
                            value={formData.currentPassword}
                            onChange={(e) => setFormData({ ...formData, currentPassword: e.target.value })}
                            className="w-full px-4 py-2 rounded-lg bg-white/50 dark:bg-white/10 border border-white/20 text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 focus:outline-none focus:border-[#0d59f2]"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">New Password</label>
                          <input
                            type="password"
                            value={formData.newPassword}
                            onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
                            className="w-full px-4 py-2 rounded-lg bg-white/50 dark:bg-white/10 border border-white/20 text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 focus:outline-none focus:border-[#0d59f2]"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">Confirm New Password</label>
                          <input
                            type="password"
                            value={formData.confirmPassword}
                            onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                            className="w-full px-4 py-2 rounded-lg bg-white/50 dark:bg-white/10 border border-white/20 text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 focus:outline-none focus:border-[#0d59f2]"
                          />
                        </div>
                        <button
                          onClick={handleChangePassword}
                          className="px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-lg font-semibold transition-colors"
                        >
                          Change Password
                        </button>
                      </div>
                    </div>

                    {/* Security Questions Section */}
                    <div className="bg-white/30 dark:bg-white/5 rounded-xl p-6 border border-white/10">
                      <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">Security Questions</h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                        Set up security questions to reset your password without email verification.
                      </p>
                      <button
                        onClick={() => setShowSecurityQuestionsModal(true)}
                        className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors"
                      >
                        Setup Security Questions
                      </button>
                      <p className="text-xs text-slate-500 dark:text-slate-500 mt-2">
                        Note: You can reset your password using security questions at the login screen.
                      </p>
                    </div>
                    
                    <div className="border-t border-white/10 pt-6 mt-6">
                      <h3 className="text-lg font-bold text-red-500 mb-2">Danger Zone</h3>
                      <p className="text-slate-600 dark:text-slate-400 mb-4">Once you delete your account, there is no going back. Please be certain.</p>
                      <button
                        onClick={handleDeleteAccount}
                        className="px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-lg font-semibold transition-colors"
                      >
                        Delete Account
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

      {/* Security Questions Modal */}
      <SecurityQuestionsModal
        isOpen={showSecurityQuestionsModal}
        onClose={() => setShowSecurityQuestionsModal(false)}
        onSuccess={() => {
          alert('Security questions saved successfully!')
        }}
      />
    </div>
  )
}
