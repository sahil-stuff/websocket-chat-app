/**
 * GlassCard Component
 * 
 * Reusable glassmorphism card component with blur effect and transparency
 * 
 * @param {Object} props
 * @param {React.ReactNode} props.children - Card content
 * @param {string} props.className - Additional CSS classes
 * @param {boolean} props.hover - Enable hover effects (default: true)
 * @param {Function} props.onClick - Click handler
 */
export default function GlassCard({ 
  children, 
  className = '', 
  hover = true,
  onClick 
}) {
  return (
    <div 
      onClick={onClick}
      className={`
        backdrop-blur-[8px] sm:backdrop-blur-[10px]
        bg-white/10 dark:bg-black/20
        border border-white/20 dark:border-white/10
        rounded-[20px] 
        shadow-glass
        transition-all duration-300
        ${hover ? 'hover:scale-[1.02] hover:-translate-y-1 hover:shadow-glass-hover cursor-pointer' : ''}
        ${onClick ? 'cursor-pointer' : ''}
        ${className}
      `}
    >
      {children}
    </div>
  );
}
