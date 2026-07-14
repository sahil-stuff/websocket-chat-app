import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, Link } from 'react-router-dom'
import { register, clearError } from '../../store/slices/authSlice'

export default function Register() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { isLoading, error } = useSelector((state) => state.auth)

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    handle: '',
    password: '',
    confirmPassword: '',
    dateOfBirth: '',
    gender: '',
    avatar: '',
    securityQuestion1: '',
    securityAnswer1: '',
    securityQuestion2: '',
    securityAnswer2: '',
  })

  const [selectedAvatar, setSelectedAvatar] = useState('')
  const [uploadedPhoto, setUploadedPhoto] = useState(null)

  // Avatars filtered by gender
  const avatars = {
    male:   ['man1.png', 'man2.png', 'man3.png', 'man4.png'],
    female: ['woman1.png', 'woman2.png', 'woman3.png', 'woman4.png', 'woman5.png'],
    other:  ['man1.png', 'man2.png', 'man3.png', 'man4.png', 'woman1.png', 'woman2.png', 'woman3.png', 'woman4.png', 'woman5.png']
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    // Merge update atomically to avoid stale closure overwrite
    setFormData(prev => {
      const updated = { ...prev, [name]: value }
      // Clear avatar when gender changes
      if (name === 'gender') {
        setSelectedAvatar('')
        setUploadedPhoto(null)
        return { ...updated, avatar: '' }
      }
      return updated
    })
  }

  const handleAvatarSelect = (avatar) => {
    setSelectedAvatar(avatar)
    setUploadedPhoto(null)
    setFormData(prev => ({ ...prev, avatar: `avatars/${avatar}` }))
  }

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      setUploadedPhoto(file)
      setSelectedAvatar('')
      // Will be handled by backend upload
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    dispatch(clearError())

    // Read values from DOM elements directly — handles browser autofill which
    // sets DOM values without firing React onChange events (formData would be empty)
    const els = e.target.elements
    const name          = els['name']?.value          || formData.name
    const email         = els['email']?.value         || formData.email
    const handle        = els['handle']?.value        || formData.handle
    const password      = els['password']?.value      || formData.password
    const confirmPwd    = els['confirmPassword']?.value || formData.confirmPassword
    const dateOfBirth   = els['dateOfBirth']?.value   || formData.dateOfBirth
    const gender        = els['gender']?.value        || formData.gender
    const securityQ1    = els['securityQuestion1']?.value || formData.securityQuestion1
    const securityA1    = els['securityAnswer1']?.value   || formData.securityAnswer1
    const securityQ2    = els['securityQuestion2']?.value || formData.securityQuestion2
    const securityA2    = els['securityAnswer2']?.value   || formData.securityAnswer2

    console.log('[Register] Resolved values at submit:', { name, email, handle, dateOfBirth, gender, password: password?.length })

    if (password !== confirmPwd) {
      alert('Passwords do not match')
      return
    }

    if (!securityQ1 || !securityA1 || !securityQ2 || !securityA2) {
      alert('Please answer both security questions')
      return
    }

    const registerData = {
      name,
      email,
      handle,
      password,
      dateOfBirth,
      gender,
      avatar: formData.avatar || 'avatars/default.png',
      securityQuestions: [
        { question: securityQ1, answer: securityA1 },
        { question: securityQ2, answer: securityA2 }
      ]
    }

    console.log('[Register] Dispatching registerData:', registerData)

    const result = await dispatch(register(registerData))
    if (result.type === 'auth/register/fulfilled') {
      navigate('/')
    }
  }


  return (
    <div className="px-4 sm:px-0 max-h-[85vh] overflow-y-auto">
      <h2 className="text-xl sm:text-2xl font-bold text-center mb-4 sm:mb-6 text-gray-900 dark:text-white">Create Account</h2>
      
      {error && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-lg text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Full Name
          </label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            className="input-field"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Email
          </label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            className="input-field"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Username
          </label>
          <input
            type="text"
            name="handle"
            value={formData.handle}
            onChange={handleChange}
            className="input-field"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Date of Birth
          </label>
          <input
            type="date"
            name="dateOfBirth"
            value={formData.dateOfBirth}
            onChange={handleChange}
            className="input-field"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Gender
          </label>
          <select
            name="gender"
            value={formData.gender}
            onChange={handleChange}
            className="input-field"
            required
          >
            <option value="">Select Gender</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        </div>

        {/* Avatar Selection - only show when gender is selected */}
        {formData.gender && (
          <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Profile Picture (Optional)
            </label>
            
            <div className="space-y-4">
              {/* Predefined Avatars */}
              <div>
                <p className="text-xs text-gray-600 dark:text-gray-400 mb-2">Choose an avatar:</p>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-3">
                  {(avatars[formData.gender] ?? []).map((avatar) => (
                    <button
                      key={avatar}
                      type="button"
                      onClick={() => handleAvatarSelect(avatar)}
                      className={`relative rounded-lg overflow-hidden border-2 transition-all ${
                        selectedAvatar === avatar
                          ? 'border-[#0d59f2] ring-2 ring-[#0d59f2]/50'
                          : 'border-gray-300 dark:border-gray-600 hover:border-[#0d59f2]/50'
                      }`}
                    >
                      <img
                        src={`/avatars/${avatar}`}
                        alt={avatar}
                        className="w-full h-auto"
                      />
                      {selectedAvatar === avatar && (
                        <div className="absolute inset-0 bg-[#0d59f2]/20 flex items-center justify-center">
                          <span className="material-symbols-outlined text-white text-2xl">check_circle</span>
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Upload Custom Photo */}
              <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
                <p className="text-xs text-gray-600 dark:text-gray-400 mb-2">Or upload your own:</p>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="block w-full text-sm text-gray-500 dark:text-gray-400
                    file:mr-4 file:py-2 file:px-4
                    file:rounded-full file:border-0
                    file:text-sm file:font-semibold
                    file:bg-[#0d59f2]/10 file:text-[#0d59f2]
                    hover:file:bg-[#0d59f2]/20
                    cursor-pointer"
                />
                {uploadedPhoto && (
                  <p className="mt-2 text-xs text-green-600 dark:text-green-400">
                    ✓ {uploadedPhoto.name} selected
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Password
          </label>
          <input
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            className="input-field"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Confirm Password
          </label>
          <input
            type="password"
            name="confirmPassword"
            value={formData.confirmPassword}
            onChange={handleChange}
            className="input-field"
            required
          />
        </div>

        {/* Security Questions */}
        <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-4">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Security Questions</h3>
          
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Question 1
              </label>
              <select
                name="securityQuestion1"
                value={formData.securityQuestion1}
                onChange={handleChange}
                className="input-field mb-2"
                required
              >
                <option value="">Select a question</option>
                <option value="What was your childhood nickname?">What was your childhood nickname?</option>
                <option value="What is your mother's maiden name?">What is your mother's maiden name?</option>
                <option value="What was the name of your first pet?">What was the name of your first pet?</option>
                <option value="What city were you born in?">What city were you born in?</option>
              </select>
              <input
                type="text"
                name="securityAnswer1"
                value={formData.securityAnswer1}
                onChange={handleChange}
                placeholder="Your answer"
                className="input-field"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Question 2
              </label>
              <select
                name="securityQuestion2"
                value={formData.securityQuestion2}
                onChange={handleChange}
                className="input-field mb-2"
                required
              >
                <option value="">Select a question</option>
                <option value="What is your favorite book?">What is your favorite book?</option>
                <option value="What was your first car?">What was your first car?</option>
                <option value="What is your favorite food?">What is your favorite food?</option>
                <option value="What is your favorite movie?">What is your favorite movie?</option>
              </select>
              <input
                type="text"
                name="securityAnswer2"
                value={formData.securityAnswer2}
                onChange={handleChange}
                placeholder="Your answer"
                className="input-field"
                required
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full btn-primary disabled:opacity-50 min-h-[44px] sm:min-h-[48px]"
        >
          {isLoading ? 'Creating account...' : 'Register'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-gray-600 dark:text-gray-400">
        Already have an account?{' '}
        <Link to="/login" className="text-[#0d59f2] hover:text-[#0d59f2]/80 font-medium">
          Login
        </Link>
      </p>
    </div>
  )
}
