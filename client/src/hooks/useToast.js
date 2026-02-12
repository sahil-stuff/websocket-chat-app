import { useState, useCallback } from 'react'

/**
 * Toast Hook
 * Manages toast notifications state
 * 
 * Usage:
 * const { toast, showToast } = useToast()
 * showToast('success', 'Friend request sent!')
 */
export function useToast() {
  const [toasts, setToasts] = useState([])

  const showToast = useCallback((type, message, duration = 4000) => {
    const id = Date.now()
    setToasts(prev => [...prev, { id, type, message, duration }])
  }, [])

  const hideToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  return {
    toasts,
    showToast,
    hideToast,
    success: (message, duration) => showToast('success', message, duration),
    error: (message, duration) => showToast('error', message, duration),
    warning: (message, duration) => showToast('warning', message, duration),
    info: (message, duration) => showToast('info', message, duration)
  }
}
