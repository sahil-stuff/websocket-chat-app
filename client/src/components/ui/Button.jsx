import React from 'react';
import PropTypes from 'prop-types';

/**
 * Production-ready Button Component
 * Supports multiple variants, sizes, loading states, icons, and full customization
 */
const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  leftIcon: LeftIcon = null,
  rightIcon: RightIcon = null,
  className = '',
  type = 'button',
  onClick,
  ...rest
}) => {
  // Base styles that apply to all buttons
  const baseStyles = `
    inline-flex items-center justify-center
    font-medium rounded-lg
    transition-all duration-200
    focus:outline-none focus:ring-2 focus:ring-offset-2
    disabled:opacity-50 disabled:cursor-not-allowed
    ${fullWidth ? 'w-full' : ''}
  `;

  // Variant styles
  const variantStyles = {
    primary: `
      bg-[#0d59f2] text-white
      hover:bg-[#0b4ed6] active:bg-[#0a45c0]
      focus:ring-2 focus:ring-[#0d59f2]/50
      disabled:hover:bg-[#0d59f2]
    `,
    secondary: `
      bg-gray-200 text-gray-900
      hover:bg-gray-300 active:bg-gray-400
      focus:ring-2 focus:ring-gray-400/50
      dark:bg-gray-700 dark:text-gray-100
      dark:hover:bg-gray-600 dark:active:bg-gray-500
      disabled:hover:bg-gray-200 dark:disabled:hover:bg-gray-700
    `,
    danger: `
      bg-red-600 text-white
      hover:bg-red-700 active:bg-red-800
      focus:ring-2 focus:ring-red-500/50
      disabled:hover:bg-red-600
    `,
    ghost: `
      bg-transparent text-gray-700
      hover:bg-gray-100 active:bg-gray-200
      focus:ring-2 focus:ring-gray-400/50
      dark:text-gray-300 dark:hover:bg-gray-800
      dark:active:bg-gray-700
      disabled:hover:bg-transparent dark:disabled:hover:bg-transparent
    `,
    link: `
      bg-transparent text-[#0d59f2]
      hover:text-[#0b4ed6] hover:underline
      active:text-[#0a45c0]
      focus:ring-2 focus:ring-[#0d59f2]/50
      disabled:hover:text-[#0d59f2] disabled:hover:no-underline
    `,
  };

  // Size styles
  const sizeStyles = {
    sm: 'px-3 py-1.5 text-sm gap-1.5',
    md: 'px-4 py-2 text-base gap-2',
    lg: 'px-6 py-3 text-lg gap-2.5',
  };

  // Icon size based on button size
  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
  };

  // Combine all classes
  const buttonClasses = `
    ${baseStyles}
    ${variantStyles[variant]}
    ${sizeStyles[size]}
    ${className}
  `.trim().replace(/\s+/g, ' ');

  // Determine if button should be disabled
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      className={buttonClasses}
      disabled={isDisabled}
      onClick={onClick}
      {...rest}
    >
      {/* Loading Spinner */}
      {loading && (
        <Spinner size={iconSizes[size]} />
      )}

      {/* Left Icon */}
      {!loading && LeftIcon && (
        <span className={iconSizes[size]}>
          {typeof LeftIcon === 'function' ? <LeftIcon /> : LeftIcon}
        </span>
      )}

      {/* Button Text */}
      {children && <span>{children}</span>}

      {/* Right Icon */}
      {!loading && RightIcon && (
        <span className={iconSizes[size]}>
          {typeof RightIcon === 'function' ? <RightIcon /> : RightIcon}
        </span>
      )}
    </button>
  );
};

/**
 * Loading Spinner Component
 */
const Spinner = ({ size = 'w-5 h-5' }) => (
  <svg
    className={`animate-spin ${size}`}
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    aria-label="Loading"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    />
  </svg>
);

Spinner.propTypes = {
  size: PropTypes.string,
};

Button.propTypes = {
  children: PropTypes.node,
  variant: PropTypes.oneOf(['primary', 'secondary', 'danger', 'ghost', 'link']),
  size: PropTypes.oneOf(['sm', 'md', 'lg']),
  loading: PropTypes.bool,
  disabled: PropTypes.bool,
  fullWidth: PropTypes.bool,
  leftIcon: PropTypes.oneOfType([PropTypes.func, PropTypes.node]),
  rightIcon: PropTypes.oneOfType([PropTypes.func, PropTypes.node]),
  className: PropTypes.string,
  type: PropTypes.oneOf(['button', 'submit', 'reset']),
  onClick: PropTypes.func,
};

export default Button;
