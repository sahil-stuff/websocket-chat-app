import React from 'react';
import PropTypes from 'prop-types';

/**
 * ErrorBoundary component to catch and handle React component errors
 * 
 * @component
 * @example
 * <ErrorBoundary onError={(error, errorInfo) => logErrorToService(error, errorInfo)}>
 *   <YourComponent />
 * </ErrorBoundary>
 */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  /**
   * Static lifecycle method to update state when an error occurs
   * This allows the next render to show the fallback UI
   */
  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      error,
    };
  }

  /**
   * Lifecycle method to catch errors and log them
   * Called after an error has been thrown by a descendant component
   */
  componentDidCatch(error, errorInfo) {
    // Log error details to console
    console.error('ErrorBoundary caught an error:', error);
    console.error('Error Info:', errorInfo);

    // Update state with error info
    this.setState({
      errorInfo,
    });

    // Call custom error handler if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }

    // In production, you might want to log to an error reporting service
    // Example: logErrorToMyService(error, errorInfo);
  }

  /**
   * Reset error boundary state
   * Allows users to attempt to recover from the error
   */
  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  /**
   * Render custom fallback component if provided
   */
  renderCustomFallback() {
    const { fallback } = this.props;
    const { error, errorInfo } = this.state;

    if (typeof fallback === 'function') {
      return fallback({
        error,
        errorInfo,
        resetError: this.handleReset,
      });
    }

    if (React.isValidElement(fallback)) {
      return React.cloneElement(fallback, {
        error,
        errorInfo,
        resetError: this.handleReset,
      });
    }

    return null;
  }

  /**
   * Default fallback UI
   */
  renderDefaultFallback() {
    const { error, errorInfo } = this.state;
    const isDevelopment = process.env.NODE_ENV === 'development';

    return (
      <div
        style={{
          padding: '40px',
          maxWidth: '800px',
          margin: '0 auto',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
        }}
      >
        <div
          style={{
            backgroundColor: '#fee',
            border: '2px solid #fcc',
            borderRadius: '8px',
            padding: '24px',
          }}
        >
          <h1
            style={{
              color: '#c00',
              fontSize: '24px',
              marginTop: 0,
              marginBottom: '16px',
            }}
          >
            ⚠️ {isDevelopment ? 'Application Error' : 'Something went wrong'}
          </h1>

          <p
            style={{
              color: '#333',
              fontSize: '16px',
              lineHeight: '1.5',
              marginBottom: '20px',
            }}
          >
            {isDevelopment
              ? 'An error occurred in the application. See details below:'
              : 'We apologize for the inconvenience. Please try refreshing the page or contact support if the problem persists.'}
          </p>

          {isDevelopment && error && (
            <div
              style={{
                backgroundColor: '#fff',
                border: '1px solid #ddd',
                borderRadius: '4px',
                padding: '16px',
                marginBottom: '16px',
                overflowX: 'auto',
              }}
            >
              <h3
                style={{
                  color: '#c00',
                  fontSize: '14px',
                  marginTop: 0,
                  marginBottom: '8px',
                  fontWeight: 'bold',
                }}
              >
                Error Message:
              </h3>
              <pre
                style={{
                  margin: 0,
                  fontSize: '13px',
                  color: '#333',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                }}
              >
                {error.toString()}
              </pre>
            </div>
          )}

          {isDevelopment && errorInfo && errorInfo.componentStack && (
            <div
              style={{
                backgroundColor: '#fff',
                border: '1px solid #ddd',
                borderRadius: '4px',
                padding: '16px',
                marginBottom: '16px',
                overflowX: 'auto',
              }}
            >
              <h3
                style={{
                  color: '#c00',
                  fontSize: '14px',
                  marginTop: 0,
                  marginBottom: '8px',
                  fontWeight: 'bold',
                }}
              >
                Component Stack:
              </h3>
              <pre
                style={{
                  margin: 0,
                  fontSize: '12px',
                  color: '#666',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  maxHeight: '300px',
                  overflowY: 'auto',
                }}
              >
                {errorInfo.componentStack}
              </pre>
            </div>
          )}

          <div style={{ marginTop: '24px' }}>
            <button
              onClick={this.handleReset}
              style={{
                backgroundColor: '#007bff',
                color: '#fff',
                border: 'none',
                borderRadius: '4px',
                padding: '12px 24px',
                fontSize: '16px',
                fontWeight: '500',
                cursor: 'pointer',
                marginRight: '12px',
                transition: 'background-color 0.2s',
              }}
              onMouseOver={(e) => (e.target.style.backgroundColor = '#0056b3')}
              onMouseOut={(e) => (e.target.style.backgroundColor = '#007bff')}
            >
              Try Again
            </button>

            <button
              onClick={() => window.location.reload()}
              style={{
                backgroundColor: '#6c757d',
                color: '#fff',
                border: 'none',
                borderRadius: '4px',
                padding: '12px 24px',
                fontSize: '16px',
                fontWeight: '500',
                cursor: 'pointer',
                transition: 'background-color 0.2s',
              }}
              onMouseOver={(e) => (e.target.style.backgroundColor = '#545b62')}
              onMouseOut={(e) => (e.target.style.backgroundColor = '#6c757d')}
            >
              Reload Page
            </button>
          </div>
        </div>

        {isDevelopment && (
          <div
            style={{
              marginTop: '24px',
              padding: '16px',
              backgroundColor: '#f8f9fa',
              border: '1px solid #dee2e6',
              borderRadius: '4px',
              fontSize: '14px',
              color: '#6c757d',
            }}
          >
            <strong>💡 Development Tip:</strong> Check the browser console for
            more detailed error information.
          </div>
        )}
      </div>
    );
  }

  render() {
    const { hasError } = this.state;
    const { children, fallback } = this.props;

    if (hasError) {
      // Render custom fallback if provided, otherwise render default
      if (fallback) {
        return this.renderCustomFallback();
      }
      return this.renderDefaultFallback();
    }

    // No error, render children normally
    return children;
  }
}

ErrorBoundary.propTypes = {
  /** Child components to be wrapped by the error boundary */
  children: PropTypes.node.isRequired,
  
  /** Custom fallback component or render function */
  fallback: PropTypes.oneOfType([
    PropTypes.func,
    PropTypes.element,
  ]),
  
  /** Callback function called when an error is caught */
  onError: PropTypes.func,
};

ErrorBoundary.defaultProps = {
  fallback: null,
  onError: null,
};

export default ErrorBoundary;
