import { useState } from 'react'
import { Link } from 'react-router-dom'

export default function ResetPassword() {
  const [step, setStep] = useState(1) // 1: Enter email, 2: Security questions
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  const handleEmailSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage({ type: '', text: '' })

    try {
      // For now, redirect to security questions page
      setMessage({ 
        type: 'info', 
        text: 'Password reset uses security questions. This feature will be implemented soon.' 
      })
      setLoading(false)
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to send reset code' })
      setLoading(false)
    }
  }

  return (
    <div className="px-4 sm:px-0">
      {/* HeadlineText */}
      <h1 className="text-3xl font-bold tracking-tight text-center mb-2 text-slate-900 dark:text-white">
        Reset Password
      </h1>
      {/* BodyText */}
      <p className="mt-2 text-center text-base font-normal text-slate-600 dark:text-slate-400 mb-8">
        Enter your email to reset your password
      </p>

      {/* Message Display */}
      {message.text && (
        <div className={`mb-4 p-3 rounded-lg text-sm ${
          message.type === 'error' 
            ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
            : message.type === 'success'
            ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-300'
            : 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300'
        }`}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleEmailSubmit} className="space-y-4">
        {/* Email TextField */}
        <div className="flex w-full flex-col">
          <label 
            className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300" 
            htmlFor="resetEmail"
          >
            Email Address
          </label>
          <input
            type="email"
            id="resetEmail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="h-12 w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg border border-slate-300 bg-white/80 p-3 text-base font-normal text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-0 focus:ring-2 focus:ring-primary/20 dark:border-slate-600 dark:bg-background-dark/80 dark:text-white dark:placeholder:text-slate-500"
            required
          />
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className="flex h-12 w-full items-center justify-center rounded-lg bg-primary px-6 text-base font-semibold text-white transition-colors hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed dark:focus:ring-offset-background-dark"
        >
          {loading ? 'Sending...' : 'Send Reset Code'}
        </button>
      </form>

      {/* Back to Login Link */}
      <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
        Remember your password?{' '}
        <Link 
          to="/login" 
          className="font-medium text-primary hover:underline focus:outline-none focus:ring-2 focus:ring-primary/50 rounded"
        >
          Back to Login
        </Link>
      </p>
    </div>
  )
}
