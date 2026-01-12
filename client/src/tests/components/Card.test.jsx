import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';

// Simple Card component
const Card = ({ title, subtitle, children, onClick, footer }) => (
  <div className="card" onClick={onClick} data-testid="card">
    {title && <h3 data-testid="card-title">{title}</h3>}
    {subtitle && <p data-testid="card-subtitle">{subtitle}</p>}
    <div data-testid="card-content">{children}</div>
    {footer && <div data-testid="card-footer">{footer}</div>}
  </div>
);

describe('Card Component', () => {
  it('should render card with title', () => {
    render(<Card title="Card Title">Content</Card>);
    expect(screen.getByTestId('card-title')).toHaveTextContent('Card Title');
  });

  it('should render subtitle', () => {
    render(<Card subtitle="Subtitle">Content</Card>);
    expect(screen.getByTestId('card-subtitle')).toHaveTextContent('Subtitle');
  });

  it('should render children content', () => {
    render(<Card>Card Content</Card>);
    expect(screen.getByTestId('card-content')).toHaveTextContent('Card Content');
  });

  it('should render footer', () => {
    render(<Card footer="Footer">Content</Card>);
    expect(screen.getByTestId('card-footer')).toHaveTextContent('Footer');
  });

  it('should call onClick when clicked', () => {
    const handleClick = vi.fn();
    render(<Card onClick={handleClick}>Content</Card>);
    
    fireEvent.click(screen.getByTestId('card'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('should render without optional props', () => {
    render(<Card>Content</Card>);
    expect(screen.queryByTestId('card-title')).not.toBeInTheDocument();
    expect(screen.queryByTestId('card-subtitle')).not.toBeInTheDocument();
    expect(screen.queryByTestId('card-footer')).not.toBeInTheDocument();
  });
});
