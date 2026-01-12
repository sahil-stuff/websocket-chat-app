import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

// Simple Spinner component
const Spinner = ({ size = 'medium', color = 'primary', label }) => (
  <div data-testid="spinner" className={`spinner spinner-${size} spinner-${color}`}>
    <div className="spinner-circle"></div>
    {label && <span data-testid="spinner-label">{label}</span>}
  </div>
);

describe('Spinner Component', () => {
  it('should render spinner', () => {
    render(<Spinner />);
    expect(screen.getByTestId('spinner')).toBeInTheDocument();
  });

  it('should apply size class', () => {
    render(<Spinner size="large" />);
    expect(screen.getByTestId('spinner')).toHaveClass('spinner-large');
  });

  it('should apply color class', () => {
    render(<Spinner color="secondary" />);
    expect(screen.getByTestId('spinner')).toHaveClass('spinner-secondary');
  });

  it('should render with label', () => {
    render(<Spinner label="Loading..." />);
    expect(screen.getByTestId('spinner-label')).toHaveTextContent('Loading...');
  });

  it('should not render label when not provided', () => {
    render(<Spinner />);
    expect(screen.queryByTestId('spinner-label')).not.toBeInTheDocument();
  });
});
