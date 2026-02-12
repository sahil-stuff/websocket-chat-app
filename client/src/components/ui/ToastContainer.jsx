import Toast from './Toast'

/**
 * Toast Container
 * Renders all active toasts
 */
export default function ToastContainer({ toasts, onClose }) {
  if (!toasts || toasts.length === 0) return null

  return (
    <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-3">
      {toasts.map((toast, index) => (
        <div
          key={toast.id}
          style={{
            animation: 'slideInRight 0.3s ease-out',
            animationDelay: `${index * 0.1}s`,
            animationFillMode: 'backwards'
          }}
        >
          <Toast
            type={toast.type}
            message={toast.message}
            duration={toast.duration}
            onClose={() => onClose(toast.id)}
          />
        </div>
      ))}
    </div>
  )
}
