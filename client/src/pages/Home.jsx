import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import MainLayout from '../components/layouts/MainLayout'

export default function Home() {
  const { user, isAuthenticated } = useSelector((state) => state.auth)

  // Public landing page for non-authenticated users
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0d59f2] to-[#0d59f2]/80 dark:from-[#101622] dark:to-gray-900">
        <div className="container mx-auto px-4">
          {/* Header */}
          <header className="flex h-20 items-center justify-between">
            <div className="flex items-center gap-2 text-xl font-bold text-white">
              <span className="material-symbols-outlined text-3xl">chat_bubble</span>
              <span>WebSocket Chat</span>
            </div>
            <div className="flex gap-3">
              <Link 
                to="/login" 
                className="px-6 py-2 bg-white/20 hover:bg-white/30 text-white rounded-full font-medium transition-all"
              >
                Login
              </Link>
              <Link 
                to="/register" 
                className="px-6 py-2 bg-white hover:bg-white/90 text-[#0d59f2] rounded-full font-medium transition-all"
              >
                Create Account
              </Link>
            </div>
          </header>

          {/* Hero Section */}
          <main className="flex flex-1 items-center justify-center py-10 lg:py-20">
            <div className="flex max-w-6xl flex-col items-center gap-12 lg:flex-row lg:gap-16">
              <div className="flex flex-1 flex-col items-center gap-8 text-center lg:items-start lg:text-left">
                <div className="flex flex-col gap-4">
                  <h1 className="text-4xl font-black leading-tight tracking-tight text-white sm:text-5xl md:text-6xl">
                    Your team's communication hub
                  </h1>
                  <h2 className="text-lg font-normal leading-normal text-white/90">
                    Connect and collaborate in real-time with messaging, stories, communities, and full user management.
                  </h2>
                </div>
                <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                  <Link
                    to="/register"
                    className="flex items-center justify-center px-8 py-3 bg-white text-[#0d59f2] text-base font-bold rounded-full transition-transform hover:scale-105"
                  >
                    Create Account
                  </Link>
                  <Link
                    to="/login"
                    className="flex items-center justify-center px-8 py-3 bg-white/20 hover:bg-white/30 text-white text-base font-bold rounded-full transition-transform hover:scale-105"
                  >
                    Login
                  </Link>
                </div>
              </div>
              <div className="w-full max-w-md flex-1 lg:max-w-none">
                <div className="flex items-center justify-center">
                  <div className="flex h-64 w-64 items-center justify-center rounded-full bg-white/10">
                    <span className="material-symbols-outlined text-white" style={{ fontSize: '120px' }}>chat</span>
                  </div>
                </div>
              </div>
            </div>
          </main>

          {/* Footer */}
          <footer className="flex flex-col gap-6 py-10 text-center">
            <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
              <a className="text-white/70 hover:text-white transition-colors" href="#">Terms of Service</a>
              <a className="text-white/70 hover:text-white transition-colors" href="#">Privacy Policy</a>
              <a className="text-white/70 hover:text-white transition-colors" href="#">Contact</a>
            </div>
            <p className="text-white/70">© 2026 WebSocket Chat. All rights reserved.</p>
          </footer>
        </div>
      </div>
    )
  }

  // Authenticated user dashboard
  return (
    <MainLayout>
      <div>
        <h1 className="text-3xl font-bold mb-6 text-gray-900 dark:text-white">Welcome, {user?.name}!</h1>
      
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link to="/chat" className="card hover:shadow-md transition-shadow cursor-pointer">
            <div className="flex items-center gap-3 mb-3">
              <span className="material-symbols-outlined text-[#0d59f2] text-3xl">chat</span>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Chats</h3>
            </div>
            <p className="text-gray-600 dark:text-gray-400">Start conversations with friends</p>
          </Link>

          <Link to="/stories" className="card hover:shadow-md transition-shadow cursor-pointer">
            <div className="flex items-center gap-3 mb-3">
              <span className="material-symbols-outlined text-[#0d59f2] text-3xl">auto_stories</span>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Stories</h3>
            </div>
            <p className="text-gray-600 dark:text-gray-400">Share your moments</p>
          </Link>

          <Link to="/communities" className="card hover:shadow-md transition-shadow cursor-pointer">
            <div className="flex items-center gap-3 mb-3">
              <span className="material-symbols-outlined text-[#0d59f2] text-3xl">groups</span>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Communities</h3>
            </div>
            <p className="text-gray-600 dark:text-gray-400">Join group discussions</p>
          </Link>
        </div>
      </div>
    </MainLayout>
  )
}
