import { useEffect } from 'react'
import { useSelector } from 'react-redux'
import socketService from '../../services/socketService'

export default function MainLayout({ children }) {
  const { token } = useSelector((state) => state.auth)

  useEffect(() => {
    if (token) {
      socketService.connect(token)
    }

    return () => {
      socketService.disconnect()
    }
  }, [token])

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-primary-600">WebSocket Chat</h1>
            </div>
            <div className="flex items-center space-x-4">
              <a href="/" className="text-gray-700 hover:text-primary-600">Home</a>
              <a href="/chat" className="text-gray-700 hover:text-primary-600">Chats</a>
              <a href="/stories" className="text-gray-700 hover:text-primary-600">Stories</a>
              <a href="/profile" className="text-gray-700 hover:text-primary-600">Profile</a>
            </div>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  )
}
