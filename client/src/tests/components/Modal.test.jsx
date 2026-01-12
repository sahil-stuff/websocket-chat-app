import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';

// Simple Modal component
const Modal = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  
  return (
    <div data-testid="modal-overlay" onClick={onClose}>
      <div data-testid="modal-content" onClick={(e) => e.stopPropagation()}>
        <div data-testid="modal-header">
          <h2>{title}</h2>
          <button data-testid="close-button" onClick={onClose}>×</button>
        </div>
        <div data-testid="modal-body">{children}</div>
      </div>
    </div>
  );
};

describe('Modal Component', () => {
  it('should not render when closed', () => {
    render(<Modal isOpen={false} title="Test">Content</Modal>);
    expect(screen.queryByTestId('modal-overlay')).not.toBeInTheDocument();
  });

  it('should render when open', () => {
    render(<Modal isOpen={true} title="Test">Content</Modal>);
    expect(screen.getByTestId('modal-overlay')).toBeInTheDocument();
  });

  it('should display title', () => {
    render(<Modal isOpen={true} title="My Modal">Content</Modal>);
    expect(screen.getByText('My Modal')).toBeInTheDocument();
  });

  it('should display children', () => {
    render(<Modal isOpen={true} title="Test">Modal Content</Modal>);
    expect(screen.getByText('Modal Content')).toBeInTheDocument();
  });

  it('should call onClose when close button clicked', () => {
    const handleClose = vi.fn();
    render(<Modal isOpen={true} onClose={handleClose} title="Test">Content</Modal>);
    
    fireEvent.click(screen.getByTestId('close-button'));
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('should call onClose when overlay clicked', () => {
    const handleClose = vi.fn();
    render(<Modal isOpen={true} onClose={handleClose} title="Test">Content</Modal>);
    
    fireEvent.click(screen.getByTestId('modal-overlay'));
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('should not call onClose when content clicked', () => {
    const handleClose = vi.fn();
    render(<Modal isOpen={true} onClose={handleClose} title="Test">Content</Modal>);
    
    fireEvent.click(screen.getByTestId('modal-content'));
    expect(handleClose).not.toHaveBeenCalled();
  });
});
