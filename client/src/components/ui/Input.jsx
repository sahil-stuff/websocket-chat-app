import React, { useState, forwardRef } from 'react';
import PropTypes from 'prop-types';

/**
 * Production-ready Input Component
 * Supports labels, error messages, icons, password toggle, and textarea
 */
const Input = forwardRef(({
  label = '',
  error = '',
  type = 'text',
  placeholder = '',
  prefixIcon: PrefixIcon = null,
  suffixIcon: SuffixIcon = null,
  showPasswordToggle = true,
  rows = 4,
  value = '',
  onChange,
  name = '',
  id = '',
  required = false,
  disabled = false,
  className = '',
  labelClassName = '',
  errorClassName = '',
  inputClassName = '',
  containerClassName = '',
  autoComplete = '',
  maxLength,
  minLength,
  min,
  max,
  step,
  pattern,
  onBlur,
  onFocus,
  onKeyDown,
  onKeyUp,
  onKeyPress,
  ...rest
}, ref) => {
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  // Generate ID if not provided
  const inputId = id || name || `input-${Math.random().toString(36).substr(2, 9)}`;

  // Determine actual input type
  const actualType = type === 'password' && showPassword ? 'text' : type;

  // Base input styles matching existing forms
  const baseInputStyles = `
    w-full min-w-0 flex-1 resize-none overflow-hidden
    p-3 text-base font-normal
    border border-slate-300 dark:border-slate-600
    bg-white/80 dark:bg-background-dark/80
    text-slate-900 dark:text-white
    placeholder:text-slate-400 dark:placeholder:text-slate-500
    focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary
    disabled:opacity-50 disabled:cursor-not-allowed
    transition-all duration-200
  `;

  // Conditional border radius based on icons/password toggle
  const getBorderRadius = () => {
    if (type === 'textarea') return 'rounded-lg';
    
    const hasPrefix = PrefixIcon !== null;
    const hasSuffix = SuffixIcon !== null || (type === 'password' && showPasswordToggle);

    if (hasPrefix && hasSuffix) return 'rounded-none';
    if (hasPrefix) return 'rounded-r-lg';
    if (hasSuffix) return 'rounded-l-lg';
    return 'rounded-lg';
  };

  // Conditional border styles based on position
  const getBorderStyles = () => {
    const hasPrefix = PrefixIcon !== null;
    const hasSuffix = SuffixIcon !== null || (type === 'password' && showPasswordToggle);

    if (hasPrefix && hasSuffix) return 'border-x-0';
    if (hasPrefix) return 'border-l-0';
    if (hasSuffix) return 'border-r-0';
    return '';
  };

  // Error styles
  const errorStyles = error
    ? 'border-red-500 dark:border-red-500 focus:ring-red-500/20 focus:border-red-500'
    : '';

  // Input height
  const heightStyles = type === 'textarea' ? '' : 'h-12';

  // Handle focus events
  const handleFocus = (e) => {
    setIsFocused(true);
    if (onFocus) onFocus(e);
  };

  const handleBlur = (e) => {
    setIsFocused(false);
    if (onBlur) onBlur(e);
  };

  // Toggle password visibility
  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  // Icon button base styles
  const iconButtonStyles = `
    flex items-center justify-center
    px-3 border border-slate-300 dark:border-slate-600
    bg-white/80 dark:bg-background-dark/80
    text-slate-500 dark:text-slate-400
    hover:text-slate-700 dark:hover:text-white
    focus:outline-0 focus:ring-2 focus:ring-primary/20
    transition-colors duration-200
    disabled:opacity-50 disabled:cursor-not-allowed
  `;

  return (
    <div className={`flex w-full flex-col ${containerClassName}`}>
      {/* Label */}
      {label && (
        <label
          className={`mb-2 text-sm font-medium text-slate-700 dark:text-slate-300 ${labelClassName}`}
          htmlFor={inputId}
        >
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      {/* Input Container */}
      <div className={`relative flex w-full flex-1 items-stretch ${className}`}>
        {/* Prefix Icon */}
        {PrefixIcon && (
          <div
            className={`${iconButtonStyles} rounded-l-lg border-r-0 ${
              error ? 'border-red-500 dark:border-red-500' : ''
            }`}
          >
            {typeof PrefixIcon === 'function' ? <PrefixIcon /> : PrefixIcon}
          </div>
        )}

        {/* Input or Textarea */}
        {type === 'textarea' ? (
          <textarea
            ref={ref}
            id={inputId}
            name={name}
            value={value}
            onChange={onChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
            placeholder={placeholder}
            required={required}
            disabled={disabled}
            rows={rows}
            maxLength={maxLength}
            minLength={minLength}
            className={`
              ${baseInputStyles}
              ${getBorderRadius()}
              ${errorStyles}
              ${inputClassName}
            `.trim().replace(/\s+/g, ' ')}
            {...rest}
          />
        ) : (
          <input
            ref={ref}
            type={actualType}
            id={inputId}
            name={name}
            value={value}
            onChange={onChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onKeyDown={onKeyDown}
            onKeyUp={onKeyUp}
            onKeyPress={onKeyPress}
            placeholder={placeholder}
            required={required}
            disabled={disabled}
            autoComplete={autoComplete}
            maxLength={maxLength}
            minLength={minLength}
            min={min}
            max={max}
            step={step}
            pattern={pattern}
            className={`
              ${baseInputStyles}
              ${heightStyles}
              ${getBorderRadius()}
              ${getBorderStyles()}
              ${errorStyles}
              ${inputClassName}
            `.trim().replace(/\s+/g, ' ')}
            {...rest}
          />
        )}

        {/* Suffix Icon or Password Toggle */}
        {(SuffixIcon || (type === 'password' && showPasswordToggle)) && (
          <button
            type="button"
            onClick={type === 'password' && showPasswordToggle ? togglePasswordVisibility : undefined}
            disabled={disabled || (SuffixIcon && type !== 'password')}
            aria-label={type === 'password' ? 'Toggle password visibility' : 'Suffix icon'}
            className={`${iconButtonStyles} rounded-r-lg border-l-0 ${
              error ? 'border-red-500 dark:border-red-500' : ''
            } ${SuffixIcon && type !== 'password' ? 'cursor-default' : ''}`}
          >
            {type === 'password' && showPasswordToggle ? (
              <span className="material-symbols-outlined text-xl">
                {showPassword ? 'visibility_off' : 'visibility'}
              </span>
            ) : (
              typeof SuffixIcon === 'function' ? <SuffixIcon /> : SuffixIcon
            )}
          </button>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <p className={`mt-1.5 text-sm text-red-600 dark:text-red-400 ${errorClassName}`}>
          {error}
        </p>
      )}

      {/* Character count for textarea */}
      {type === 'textarea' && maxLength && (
        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 text-right">
          {value?.length || 0} / {maxLength}
        </p>
      )}
    </div>
  );
});

Input.displayName = 'Input';

Input.propTypes = {
  // Core props
  label: PropTypes.string,
  error: PropTypes.string,
  type: PropTypes.oneOf(['text', 'email', 'password', 'number', 'tel', 'url', 'search', 'textarea']),
  placeholder: PropTypes.string,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onChange: PropTypes.func,
  
  // Icons
  prefixIcon: PropTypes.oneOfType([PropTypes.func, PropTypes.element]),
  suffixIcon: PropTypes.oneOfType([PropTypes.func, PropTypes.element]),
  
  // Password toggle
  showPasswordToggle: PropTypes.bool,
  
  // Textarea specific
  rows: PropTypes.number,
  
  // Standard input attributes
  name: PropTypes.string,
  id: PropTypes.string,
  required: PropTypes.bool,
  disabled: PropTypes.bool,
  autoComplete: PropTypes.string,
  maxLength: PropTypes.number,
  minLength: PropTypes.number,
  min: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  max: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  step: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  pattern: PropTypes.string,
  
  // Event handlers
  onBlur: PropTypes.func,
  onFocus: PropTypes.func,
  onKeyDown: PropTypes.func,
  onKeyUp: PropTypes.func,
  onKeyPress: PropTypes.func,
  
  // Custom className props
  className: PropTypes.string,
  labelClassName: PropTypes.string,
  errorClassName: PropTypes.string,
  inputClassName: PropTypes.string,
  containerClassName: PropTypes.string,
};

export default Input;
