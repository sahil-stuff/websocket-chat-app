import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';

// Simple Toast/Alert component
const Toast = ({ message, type = 'info', onClose }) => (
  <div data-testid="toast" className={`toast toast-${type}`}>
    <span data-testid="toast-message">{message}</span>
    {onClose && (
      <button data-testid="toast-close" onClick={onClose}>×</button>
    )}
  </div>
);

describe('Toast Component', () => {
  it('should render toast with message', () => {
    render(<Toast message="Success!" />);
    expect(screen.getByTestId('toast-message')).toHaveTextContent('Success!');
  });

  it('should apply type class', () => {
    render(<Toast message="Error" type="error" />);
    expect(screen.getByTestId('toast')).toHaveClass('toast-error');
  });

  it('should render close button when onClose provided', () => {
    render(<Toast message="Info" onClose={vi.fn()} />);
    expect(screen.getByTestId('toast-close')).toBeInTheDocument();
  });

  it('should not render close button without onClose', () => {
    render(<Toast message="Info" />);
    expect(screen.queryByTestId('toast-close')).not.toBeInTheDocument();
  });

  it('should call onClose when close button clicked', () => {
    const handleClose = vi.fn();
    render(<Toast message="Info" onClose={handleClose} />);
    
    fireEvent.click(screen.getByTestId('toast-close'));
    expect(handleClose).toHaveBeenCalledTimes(1);
  });
});
