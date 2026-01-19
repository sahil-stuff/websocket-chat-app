import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, Link } from 'react-router-dom'
import { login, clearError } from '../../store/slices/authSlice'

export default function Login() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { isLoading, error } = useSelector((state) => state.auth)

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false,
  })
  const [showPassword, setShowPassword] = useState(false)

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value,
    })
  }

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    dispatch(clearError())
    
    const credentials = {
      email: formData.email,
      password: formData.password,
    }
    
    const result = await dispatch(login(credentials))
    if (result.type === 'auth/login/fulfilled') {
      // Store remember me preference
      if (formData.rememberMe) {
        localStorage.setItem('rememberMe', 'true')
      } else {
        localStorage.removeItem('rememberMe')
      }
      navigate('/')
    }
  }

  return (
    <div className="px-4 sm:px-0">
      {/* HeadlineText */}
      <h1 className="text-3xl font-bold tracking-tight text-center mb-2 text-slate-900 dark:text-white">
        Welcome back!
      </h1>
      {/* BodyText */}
      <p className="mt-2 text-center text-base font-normal text-slate-600 dark:text-slate-400 mb-8">
        Log in to your account to continue.
      </p>
      
      {/* Error Message Display */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-lg text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Email TextField */}
        <div className="flex w-full flex-col">
          <label 
            className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300" 
            htmlFor="loginEmail"
          >
            Email Address
          </label>
          <input
            type="email"
            id="loginEmail"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="you@example.com"
            className="h-12 w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg border border-slate-300 bg-white/80 p-3 text-base font-normal text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-0 focus:ring-2 focus:ring-primary/20 dark:border-slate-600 dark:bg-background-dark/80 dark:text-white dark:placeholder:text-slate-500"
            required
          />
        </div>

        {/* Password TextField with Toggle */}
        <div className="flex w-full flex-col">
          <label 
            className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300" 
            htmlFor="loginPassword"
          >
            Password
          </label>
          <div className="relative flex w-full flex-1 items-stretch rounded-lg">
            <input
              type={showPassword ? 'text' : 'password'}
              id="loginPassword"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="••••••••"
              className="form-input h-12 w-full min-w-0 flex-1 resize-none overflow-hidden rounded-l-lg border border-r-0 border-slate-300 bg-white/80 p-3 pr-2 text-base font-normal text-slate-900 placeholder:text-slate-400 focus:outline-0 focus:ring-2 focus:ring-primary/20 dark:border-slate-600 dark:bg-background-dark/80 dark:text-white dark:placeholder:text-slate-500"
              required
            />
            <button
              type="button"
              onClick={togglePasswordVisibility}
              aria-label="Toggle password visibility"
              className="flex items-center justify-center rounded-r-lg border border-l-0 border-slate-300 bg-white/80 px-3 text-slate-500 hover:text-slate-700 focus:outline-0 focus:ring-2 focus:ring-primary/20 dark:border-slate-600 dark:bg-background-dark/80 dark:text-slate-400 dark:hover:text-white"
            >
              <span className="material-symbols-outlined text-xl">
                {showPassword ? 'visibility_off' : 'visibility'}
              </span>
            </button>
          </div>
        </div>

        {/* Remember Me Checkbox */}
        <div className="flex items-center">
          <input
            type="checkbox"
            id="rememberMe"
            name="rememberMe"
            checked={formData.rememberMe}
            onChange={handleChange}
            className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary dark:border-slate-600"
          />
          <label 
            htmlFor="rememberMe" 
            className="ml-2 text-sm text-slate-700 dark:text-slate-300"
          >
            Remember me
          </label>
        </div>

        {/* Forgot Password Link */}
        <div className="text-right">
          <Link
            to="/reset-password"
            className="text-sm font-medium text-primary hover:underline focus:outline-none focus:ring-2 focus:ring-primary/50 rounded"
          >
            Forgot Password?
          </Link>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading}
          className="flex h-12 w-full items-center justify-center rounded-lg bg-primary px-6 text-base font-semibold text-white transition-colors hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed dark:focus:ring-offset-background-dark"
        >
          {isLoading ? 'Logging In...' : 'Log In'}
        </button>
      </form>

      {/* Secondary Links */}
      <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
        Don't have an account?{' '}
        <Link 
          to="/register" 
          className="font-medium text-primary hover:underline focus:outline-none focus:ring-2 focus:ring-primary/50 rounded"
        >
          Sign Up
        </Link>
      </p>
    </div>
  )
}
