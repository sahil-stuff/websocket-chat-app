import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import GlassModal from '../GlassModal';

/**
 * Unit tests for GlassModal component
 * Tests modal functionality, glassmorphism styling, and accessibility features
 */
describe('GlassModal Component', () => {
  it('does not render when isOpen is false', () => {
    render(
      <GlassModal isOpen={false} onClose={() => {}}>
        <div>Modal Content</div>
      </GlassModal>
    );
    
    expect(screen.queryByText('Modal Content')).not.toBeInTheDocument();
  });

  it('renders when isOpen is true', () => {
    render(
      <GlassModal isOpen={true} onClose={() => {}} title="Test Modal">
        <div>Modal Content</div>
      </GlassModal>
    );
    
    expect(screen.getByText('Modal Content')).toBeInTheDocument();
    expect(screen.getByText('Test Modal')).toBeInTheDocument();
  });

  it('applies glassmorphism classes to modal', () => {
    render(
      <GlassModal isOpen={true} onClose={() => {}} title="Test">
        <div>Content</div>
      </GlassModal>
    );
    
    // Modal is rendered in a portal to document.body
    const backdrop = document.querySelector('[role="dialog"]');
    const modal = backdrop.querySelector('div[class*="backdrop-blur"]');
    
    expect(modal).toHaveClass('backdrop-blur-[10px]');
    expect(modal).toHaveClass('bg-white/10');
    expect(modal).toHaveClass('border');
    expect(modal).toHaveClass('rounded-[20px]');
    expect(modal).toHaveClass('shadow-glass');
  });

  it('calls onClose when close button is clicked', () => {
    const onClose = vi.fn();
    render(
      <GlassModal isOpen={true} onClose={onClose} title="Test">
        <div>Content</div>
      </GlassModal>
    );
    
    const closeButton = screen.getByLabelText('Close modal');
    fireEvent.click(closeButton);
    
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when backdrop is clicked and closeOnBackdropClick is true', () => {
    const onClose = vi.fn();
    render(
      <GlassModal isOpen={true} onClose={onClose} closeOnBackdropClick={true}>
        <div>Content</div>
      </GlassModal>
    );
    
    // Modal is rendered in a portal to document.body
    const backdrop = document.querySelector('[role="dialog"]');
    fireEvent.click(backdrop);
    
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does not call onClose when modal content is clicked', () => {
    const onClose = vi.fn();
    render(
      <GlassModal isOpen={true} onClose={onClose}>
        <div>Content</div>
      </GlassModal>
    );
    
    const content = screen.getByText('Content');
    fireEvent.click(content);
    
    expect(onClose).not.toHaveBeenCalled();
  });

  it('hides close button when showCloseButton is false', () => {
    render(
      <GlassModal isOpen={true} onClose={() => {}} showCloseButton={false}>
        <div>Content</div>
      </GlassModal>
    );
    
    expect(screen.queryByLabelText('Close modal')).not.toBeInTheDocument();
  });

  it('renders footer when provided', () => {
    render(
      <GlassModal 
        isOpen={true} 
        onClose={() => {}}
        footer={<button>Footer Button</button>}
      >
        <div>Content</div>
      </GlassModal>
    );
    
    expect(screen.getByText('Footer Button')).toBeInTheDocument();
  });

  it('applies correct size classes', () => {
    const { rerender } = render(
      <GlassModal isOpen={true} onClose={() => {}} size="sm">
        <div>Content</div>
      </GlassModal>
    );
    
    // Modal is rendered in a portal to document.body
    let backdrop = document.querySelector('[role="dialog"]');
    let modal = backdrop.querySelector('div[class*="backdrop-blur"]');
    expect(modal).toHaveClass('max-w-sm');
    
    rerender(
      <GlassModal isOpen={true} onClose={() => {}} size="lg">
        <div>Content</div>
      </GlassModal>
    );
    
    backdrop = document.querySelector('[role="dialog"]');
    modal = backdrop.querySelector('div[class*="backdrop-blur"]');
    expect(modal).toHaveClass('max-w-lg');
  });

  it('has proper ARIA attributes', () => {
    render(
      <GlassModal isOpen={true} onClose={() => {}} title="Test Modal">
        <div>Content</div>
      </GlassModal>
    );
    
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-labelledby', 'modal-title');
  });
});
