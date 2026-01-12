import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

// Simple Avatar component
const Avatar = ({ src, alt, size = 'medium', status }) => (
  <div className={`avatar avatar-${size}`} data-testid="avatar">
    <img src={src || '/default-avatar.png'} alt={alt} data-testid="avatar-img" />
    {status && <span className={`status-${status}`} data-testid="status-indicator"></span>}
  </div>
);

describe('Avatar Component', () => {
  it('should render avatar with image', () => {
    render(<Avatar src="/user.jpg" alt="User" />);
    expect(screen.getByTestId('avatar-img')).toHaveAttribute('src', '/user.jpg');
  });

  it('should use default image when no src provided', () => {
    render(<Avatar alt="User" />);
    expect(screen.getByTestId('avatar-img')).toHaveAttribute('src', '/default-avatar.png');
  });

  it('should apply size class', () => {
    render(<Avatar size="large" alt="User" />);
    expect(screen.getByTestId('avatar')).toHaveClass('avatar-large');
  });

  it('should show online status indicator', () => {
    render(<Avatar status="online" alt="User" />);
    expect(screen.getByTestId('status-indicator')).toHaveClass('status-online');
  });

  it('should not show status indicator when no status', () => {
    render(<Avatar alt="User" />);
    expect(screen.queryByTestId('status-indicator')).not.toBeInTheDocument();
  });

  it('should set alt text', () => {
    render(<Avatar alt="John Doe" />);
    expect(screen.getByAltText('John Doe')).toBeInTheDocument();
  });
});
