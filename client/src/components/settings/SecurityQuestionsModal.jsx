import { useState, useEffect } from 'react'
import securityService from '../../services/securityService'

export default function SecurityQuestionsModal({ isOpen, onClose, onSuccess }) {
  const [step, setStep] = useState(1) // 1: select questions, 2: success
  const [predefinedQuestions, setPredefinedQuestions] = useState([])
  const [selectedQuestions, setSelectedQuestions] = useState([
    { question: '', answer: '' },
    { question: '', answer: '' }
  ])
  const [loading, setLoading] = useState(false)
  const [loadingQuestions, setLoadingQuestions] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (isOpen) {
      loadPredefinedQuestions()
    }
  }, [isOpen])

  const loadPredefinedQuestions = async () => {
    setLoadingQuestions(true)
    setError('')
    try {
      console.log('[SecurityModal] Loading predefined questions...')
      const response = await securityService.getPredefinedQuestions()
      console.log('[SecurityModal] Response:', response)
      if (response.success && response.data?.questions) {
        console.log('[SecurityModal] Questions loaded:', response.data.questions.length)
        setPredefinedQuestions(response.data.questions)
      } else {
        console.error('[SecurityModal] Invalid response format:', response)
        setError('Invalid response from server')
      }
    } catch (error) {
      console.error('[SecurityModal] Failed to load questions:', error)
      console.error('[SecurityModal] Error details:', error.response?.data || error.message)
      setError('Failed to load security questions: ' + (error.response?.data?.message || error.message))
    } finally {
      setLoadingQuestions(false)
    }
  }

  const addQuestion = () => {
    if (selectedQuestions.length < 5) {
      setSelectedQuestions([...selectedQuestions, { question: '', answer: '' }])
    }
  }

  const removeQuestion = (index) => {
    if (selectedQuestions.length > 2) {
      setSelectedQuestions(selectedQuestions.filter((_, i) => i !== index))
    }
  }

  const updateQuestion = (index, field, value) => {
    const updated = [...selectedQuestions]
    updated[index][field] = value
    setSelectedQuestions(updated)
  }

  const handleSubmit = async () => {
    // Validate
    const hasEmptyFields = selectedQuestions.some(q => !q.question || !q.answer)
    if (hasEmptyFields) {
      setError('Please fill in all questions and answers')
      return
    }

    // Check for duplicate questions
    const questions = selectedQuestions.map(q => q.question)
    const uniqueQuestions = new Set(questions)
    if (uniqueQuestions.size !== questions.length) {
      setError('Please select different questions')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await securityService.setupSecurityQuestions(selectedQuestions)
      if (response.success) {
        setStep(2)
        setTimeout(() => {
          onSuccess?.()
          onClose()
          setStep(1)
          setSelectedQuestions([{ question: '', answer: '' }, { question: '', answer: '' }])
        }, 2000)
      }
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to setup security questions')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {step === 1 ? (
          <div className="p-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                  Setup Security Questions
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Choose 2-5 questions to help recover your account
                </p>
              </div>
              <button
                onClick={onClose}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200 rounded-lg text-sm">
                {error}
              </div>
            )}

            {/* Questions */}
            <div className="space-y-4 mb-6">
              {selectedQuestions.map((item, index) => (
                <div key={index} className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4">
                  <div className="flex items-start justify-between mb-3">
                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                      Question {index + 1}
                    </span>
                    {selectedQuestions.length > 2 && (
                      <button
                        onClick={() => removeQuestion(index)}
                        className="text-red-500 hover:text-red-600"
                      >
                        <span className="material-symbols-outlined text-sm">delete</span>
                      </button>
                    )}
                  </div>

                  <select
                    value={item.question}
                    onChange={(e) => updateQuestion(index, 'question', e.target.value)}
                    disabled={loadingQuestions || predefinedQuestions.length === 0}
                    className="w-full px-4 py-2 mb-3 rounded-lg bg-white dark:bg-slate-600 border border-slate-300 dark:border-slate-500 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="">
                      {loadingQuestions ? 'Loading questions...' : predefinedQuestions.length === 0 ? 'No questions available' : 'Select a question...'}
                    </option>
                    {predefinedQuestions.map((q, i) => (
                      <option key={i} value={q}>{q}</option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={item.answer}
                    onChange={(e) => updateQuestion(index, 'answer', e.target.value)}
                    placeholder="Your answer"
                    className="w-full px-4 py-2 rounded-lg bg-white dark:bg-slate-600 border border-slate-300 dark:border-slate-500 text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              ))}
            </div>

            {/* Add Question Button */}
            {selectedQuestions.length < 5 && (
              <button
                onClick={addQuestion}
                className="w-full mb-6 px-4 py-2 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-lg text-slate-600 dark:text-slate-400 hover:border-blue-500 hover:text-blue-500 transition-colors"
              >
                + Add Another Question (Optional)
              </button>
            )}

            {/* Footer */}
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 px-6 py-3 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg font-semibold hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Saving...' : 'Save Security Questions'}
              </button>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center">
            <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-green-600 dark:text-green-400 text-3xl">
                check_circle
              </span>
            </div>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
              Security Questions Set!
            </h3>
            <p className="text-slate-600 dark:text-slate-400">
              You can now reset your password using these questions at the login screen.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
