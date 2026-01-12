import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

// Simple Badge component
const Badge = ({ children, variant = 'default', count }) => (
  <span className={`badge badge-${variant}`} data-testid="badge">
    {count !== undefined ? count : children}
  </span>
);

describe('Badge Component', () => {
  it('should render badge with text', () => {
    render(<Badge>New</Badge>);
    expect(screen.getByTestId('badge')).toHaveTextContent('New');
  });

  it('should render badge with count', () => {
    render(<Badge count={5} />);
    expect(screen.getByTestId('badge')).toHaveTextContent('5');
  });

  it('should apply variant class', () => {
    render(<Badge variant="success">Done</Badge>);
    expect(screen.getByTestId('badge')).toHaveClass('badge-success');
  });

  it('should show zero count', () => {
    render(<Badge count={0} />);
    expect(screen.getByTestId('badge')).toHaveTextContent('0');
  });

  it('should prioritize count over children', () => {
    render(<Badge count={10}>Text</Badge>);
    expect(screen.getByTestId('badge')).toHaveTextContent('10');
    expect(screen.getByTestId('badge')).not.toHaveTextContent('Text');
  });
});
