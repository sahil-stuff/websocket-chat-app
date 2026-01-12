import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';

// Simple Input component
const Input = ({ value, onChange, placeholder, type = 'text', error }) => (
  <div>
    <input
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      data-testid="input"
      aria-invalid={!!error}
    />
    {error && <span data-testid="error">{error}</span>}
  </div>
);

describe('Input Component', () => {
  it('should render input with placeholder', () => {
    render(<Input placeholder="Enter text" />);
    expect(screen.getByPlaceholderText('Enter text')).toBeInTheDocument();
  });

  it('should call onChange when typing', () => {
    const handleChange = vi.fn();
    render(<Input value="" onChange={handleChange} />);
    
    fireEvent.change(screen.getByTestId('input'), { target: { value: 'test' } });
    expect(handleChange).toHaveBeenCalled();
  });

  it('should display error message', () => {
    render(<Input error="This field is required" />);
    expect(screen.getByTestId('error')).toHaveTextContent('This field is required');
  });

  it('should set input type', () => {
    render(<Input type="password" />);
    expect(screen.getByTestId('input')).toHaveAttribute('type', 'password');
  });

  it('should update value', () => {
    const { rerender } = render(<Input value="" />);
    expect(screen.getByTestId('input')).toHaveValue('');
    
    rerender(<Input value="new value" />);
    expect(screen.getByTestId('input')).toHaveValue('new value');
  });
});
