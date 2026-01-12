export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary to-primary/80 dark:from-background-dark dark:to-gray-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">WebSocket Chat</h1>
          <p className="text-white/80 dark:text-gray-300">Connect with friends in real-time</p>
        </div>
        <div className="card p-8">
          {children}
        </div>
      </div>
    </div>
  )
}
