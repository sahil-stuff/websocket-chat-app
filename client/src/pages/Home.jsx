import { useSelector } from 'react-redux'

export default function Home() {
  const { user } = useSelector((state) => state.auth)

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">Welcome, {user?.name}!</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card hover:shadow-md transition-shadow cursor-pointer">
          <h3 className="text-xl font-semibold mb-2">Chats</h3>
          <p className="text-gray-600">Start conversations with friends</p>
        </div>

        <div className="card hover:shadow-md transition-shadow cursor-pointer">
          <h3 className="text-xl font-semibold mb-2">Stories</h3>
          <p className="text-gray-600">Share your moments</p>
        </div>

        <div className="card hover:shadow-md transition-shadow cursor-pointer">
          <h3 className="text-xl font-semibold mb-2">Communities</h3>
          <p className="text-gray-600">Join group discussions</p>
        </div>
      </div>
    </div>
  )
}
