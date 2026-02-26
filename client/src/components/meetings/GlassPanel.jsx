/**
 * GlassPanel Component
 * 
 * Reusable glassmorphism panel for Rooms UI
 * Follows design system from mockups
 */

import PropTypes from 'prop-types';

const GlassPanel = ({ 
  children, 
  className = '', 
  blur = 'xl',
  opacity = '5',
  border = true,
  rounded = '2xl',
  padding = '6',
  hover = false,
  glow = false,
  glowColor = 'purple'
}) => {
  const blurClass = `backdrop-blur-${blur}`;
  const bgClass = `bg-white/${opacity}`;
  const borderClass = border ? 'border border-white/10' : '';
  const roundedClass = `rounded-${rounded}`;
  const paddingClass = padding ? `p-${padding}` : '';
  const hoverClass = hover ? 'hover:bg-white/10 transition-all' : '';
  
  const glowClasses = {
    purple: 'shadow-[0_0_20px_rgba(73,19,236,0.3)]',
    green: 'shadow-[0_0_20px_rgba(57,255,20,0.3)]',
    red: 'shadow-[0_0_20px_rgba(239,68,68,0.3)]',
    blue: 'shadow-[0_0_20px_rgba(59,130,246,0.3)]',
  };
  
  const glowClass = glow ? glowClasses[glowColor] || glowClasses.purple : '';

  return (
    <div 
      className={`
        ${blurClass} 
        ${bgClass} 
        ${borderClass} 
        ${roundedClass} 
        ${paddingClass}
        ${hoverClass}
        ${glowClass}
        ${className}
      `.trim()}
    >
      {children}
    </div>
  );
};

GlassPanel.propTypes = {
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
  blur: PropTypes.oneOf(['sm', 'md', 'lg', 'xl', '2xl', '3xl']),
  opacity: PropTypes.string,
  border: PropTypes.bool,
  rounded: PropTypes.string,
  padding: PropTypes.string,
  hover: PropTypes.bool,
  glow: PropTypes.bool,
  glowColor: PropTypes.oneOf(['purple', 'green', 'red', 'blue']),
};

export default GlassPanel;
