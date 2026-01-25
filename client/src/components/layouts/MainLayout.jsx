import { useEffect, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { NavLink, useNavigate } from 'react-router-dom'
import socketService from '../../services/socketService'
import { logout } from '../../store/slices/authSlice'
import { useOnlinePresence } from '../../hooks/useSocket'
import NotificationsPanel from '../notifications/NotificationsPanel'
import GlobalSearch from '../search/GlobalSearch'
import Avatar from '../common/Avatar'
import UserProfile from '../common/UserProfile'
import { useLayout } from '../../contexts/LayoutContext'

export default function MainLayout({ children }) {
  const { token, user } = useSelector((state) => state.auth)
  const { unreadCount } = useSelector((state) => state.notifications)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [isDarkMode, setIsDarkMode] = useState(() => {
    return localStorage.getItem('darkMode') === 'true'
  })
  
  // Use layout context for sidebar visibility control
  const { sidebarVisible, sidebarCollapsed, toggleCollapse } = useLayout()

  const toggleDarkMode = () => {
    const newValue = !isDarkMode
    setIsDarkMode(newValue)
    localStorage.setItem('darkMode', newValue)
    document.documentElement.classList.toggle('dark', newValue)
  }

  // Initialize socket connection and online presence
  useOnlinePresence()

  useEffect(() => {
    if (token) {
      socketService.connect(token)
    }

    return () => {
      socketService.disconnect()
    }
  }, [token])

  const handleLogout = () => {
    dispatch(logout())
    navigate('/login')
  }

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen)
  }

  const closeSidebar = () => {
    setIsSidebarOpen(false)
  }

  const navItems = [
    { to: '/', icon: 'home', label: 'Home', exact: true },
    { to: '/chat', icon: 'chat', label: 'Chats', fill: true },
    { to: '/stories', icon: 'auto_awesome', label: 'Stories' },
    { to: '/vlogging', icon: 'video_library', label: 'Vlogging' },
    { to: '/communities', icon: 'diversity_3', label: 'Communities' },
    { to: '/groups', icon: 'groups', label: 'Groups' },
    { to: '/location', icon: 'location_on', label: 'Location' },
    { to: '/friends', icon: 'group', label: 'Friends' },
    { to: '/profile', icon: 'person', label: 'Profile' },
    { to: '/settings', icon: 'settings', label: 'Settings' },
  ]

  return (
    <div className="flex h-screen w-full bg-background-light dark:bg-background-dark">
      {/* Notifications Panel */}
      <NotificationsPanel 
        isOpen={isNotificationsOpen} 
        onClose={() => setIsNotificationsOpen(false)} 
      />

      {/* Global Search */}
      <GlobalSearch 
        isOpen={isSearchOpen} 
        onClose={() => setIsSearchOpen(false)} 
      />
      {/* Mobile Overlay */}
      <div
        className={`fixed inset-0 bg-black/50 z-[999] md:hidden transition-opacity ${
          isSidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={closeSidebar}
      />

      {/* Left Sidebar */}
      {sidebarVisible && (
        <aside
          className={`fixed md:relative ${sidebarCollapsed ? 'w-20' : 'w-80'} h-screen bg-slate-100 dark:bg-white/[0.02] flex flex-col p-4 border-r border-slate-200 dark:border-white/5 z-[1000] transition-all duration-300 md:translate-x-0 ${
            isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex flex-col gap-4">
            {/* User Info - Using Global UserProfile Component */}
            <div className={`flex items-center gap-3 px-2 ${sidebarCollapsed ? 'justify-center' : ''}`}>
              {sidebarCollapsed ? (
                <Avatar 
                  user={user} 
                  size="md" 
                  showOnlineStatus={true}
                  onClick={() => navigate('/profile')}
                />
              ) : (
                <UserProfile
                  user={user}
                  size="md"
                  showName={true}
                  showHandle={false}
                  showAvatar={true}
                  clickable={true}
                  nameClassName="text-slate-900 dark:text-white"
                />
              )}
              {!sidebarCollapsed && (
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-xs text-slate-400">Online</span>
                </div>
              )}
            </div>

            {/* Collapse Toggle Button */}
            <button
              onClick={toggleCollapse}
              className="hidden md:flex items-center justify-center p-2 rounded-full hover:bg-white/10 transition-colors"
              title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            >
              <span className="material-symbols-outlined text-slate-900 dark:text-white">
                {sidebarCollapsed ? 'chevron_right' : 'chevron_left'}
              </span>
            </button>

            {/* Navigation Links */}
            <div className="flex flex-col gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.exact}
                  onClick={closeSidebar}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-3 rounded-full transition-colors min-h-[48px] ${
                      isActive
                        ? 'bg-[#0d59f2]/20 dark:bg-[#0d59f2]/30'
                        : 'hover:bg-white/10'
                    } ${sidebarCollapsed ? 'justify-center' : ''}`
                  }
                  title={sidebarCollapsed ? item.label : ''}
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className="material-symbols-outlined text-slate-900 dark:text-white"
                        style={{
                          fontVariationSettings: item.fill && isActive ? "'FILL' 1" : "'FILL' 0",
                        }}
                      >
                        {item.icon}
                      </span>
                      {!sidebarCollapsed && (
                        <p className="text-slate-900 dark:text-white text-sm font-medium leading-normal">{item.label}</p>
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>

          {/* Logout Button */}
          <div className="mt-auto pt-4 border-t border-slate-200 dark:border-white/10">
            <button
              onClick={handleLogout}
              className={`flex items-center gap-3 px-3 py-3 rounded-full hover:bg-red-500/20 transition-colors w-full text-left min-h-[48px] ${sidebarCollapsed ? 'justify-center' : ''}`}
              title={sidebarCollapsed ? 'Logout' : ''}
            >
              <span className="material-symbols-outlined text-red-400">logout</span>
              {!sidebarCollapsed && (
                <p className="text-red-400 text-sm font-medium leading-normal">Logout</p>
              )}
            </button>
          </div>
        </aside>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-h-0">
        {/* Mobile Header with Hamburger */}
        <header className="md:hidden flex-shrink-0 flex items-center justify-between p-3 sm:p-4 border-b border-white/10 dark:border-white/5 bg-background-light dark:bg-background-dark">
          <button
            onClick={toggleSidebar}
            className="p-2 rounded-full text-slate-900 dark:text-white hover:bg-white/10 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            <span className="material-symbols-outlined">menu</span>
          </button>
          <div className="flex items-center gap-1 sm:gap-2">
            <span className="material-symbols-outlined text-[#0d59f2] text-2xl sm:text-3xl">chat_bubble</span>
            <span className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              ChatApp
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={toggleDarkMode}
              className="p-2 rounded-full text-slate-900 dark:text-white hover:bg-white/10 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
              title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              <span className="material-symbols-outlined">
                {isDarkMode ? 'light_mode' : 'dark_mode'}
              </span>
            </button>
            <button
              onClick={() => setIsSearchOpen(true)}
              className="p-2 rounded-full text-slate-900 dark:text-white hover:bg-white/10 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
            >
              <span className="material-symbols-outlined">search</span>
            </button>
            <button
              onClick={() => setIsNotificationsOpen(true)}
              className="p-2 rounded-full text-slate-900 dark:text-white hover:bg-white/10 transition-colors relative min-h-[44px] min-w-[44px] flex items-center justify-center"
            >
              <span className="material-symbols-outlined">notifications</span>
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 sm:w-5 sm:h-5 bg-red-500 text-white text-[10px] sm:text-xs font-bold rounded-full flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Desktop Top Bar */}
        <header className="hidden md:flex flex-shrink-0 items-center justify-between p-4 border-b border-white/10 dark:border-white/5 bg-background-light dark:bg-background-dark">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsSearchOpen(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 dark:bg-white/5 text-slate-600 dark:text-slate-400 hover:bg-white/20 dark:hover:bg-white/10 transition-colors"
            >
              <span className="material-symbols-outlined">search</span>
              <span className="text-sm">Search</span>
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsNotificationsOpen(true)}
              className="p-2 rounded-full text-slate-900 dark:text-white hover:bg-white/10 transition-colors relative min-h-[44px] min-w-[44px] flex items-center justify-center"
            >
              <span className="material-symbols-outlined">notifications</span>
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  )
}
