/**
 * Glassmorphism Modal Tests
 * 
 * Tests for Task 2.4: Apply Glassmorphism to Modals
 * 
 * Acceptance Criteria:
 * - All modals have glass effect
 * - Animations are smooth
 * - Backdrop blur works
 * - Mobile responsive
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import CreateVoiceChannelModal from '../CreateVoiceChannelModal';
import InvitationsModal from '../InvitationsModal';
import authReducer from '../../../store/slices/authSlice';

// Mock voice channel service
vi.mock('../../../services/voiceChannelService', () => ({
  default: {
    getUserInvitations: vi.fn(() => Promise.resolve({ 
      success: true, 
      data: { invitations: [] } 
    })),
    acceptInvitation: vi.fn(() => Promise.resolve({ success: true })),
    declineInvitation: vi.fn(() => Promise.resolve({ success: true })),
  }
}));

// Mock avatar utils
vi.mock('../../../utils/avatarUtils', () => ({
  getAvatarUrl: vi.fn(() => '/avatar.jpg'),
  getFallbackAvatarUrl: vi.fn(() => '/fallback.jpg'),
}));

// Helper to create mock store
const createMockStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      auth: authReducer,
    },
    preloadedState: {
      auth: {
        user: {
          _id: 'user123',
          name: 'Test User',
          handle: 'testuser',
        },
        isAuthenticated: true,
        ...initialState.auth,
      },
    },
  });
};

// Helper to render with providers
const renderWithProviders = (component, store = createMockStore()) => {
  return render(
    <Provider store={store}>
      <BrowserRouter>
        {component}
      </BrowserRouter>
    </Provider>
  );
};

describe('Task 2.4: Glassmorphism Modal Tests', () => {
  describe('CreateVoiceChannelModal', () => {
    const mockOnClose = vi.fn();
    const mockOnCreate = vi.fn(() => Promise.resolve());

    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('should render with glassmorphism styles when open', () => {
      const { container } = renderWithProviders(
        <CreateVoiceChannelModal 
          isOpen={true} 
          onClose={mockOnClose} 
          onCreate={mockOnCreate} 
        />
      );

      // Check for GlassModal backdrop blur
      const backdrop = container.querySelector('[role="dialog"]');
      expect(backdrop).toBeInTheDocument();
      expect(backdrop).toHaveClass('backdrop-blur-sm');

      // Check for modal with glassmorphism
      const modal = container.querySelector('.backdrop-blur-\\[10px\\]');
      expect(modal).toBeInTheDocument();
      expect(modal).toHaveClass('bg-white/10', 'dark:bg-black/20');
      expect(modal).toHaveClass('border', 'border-white/20', 'dark:border-white/10');
      expect(modal).toHaveClass('rounded-[20px]');
      expect(modal).toHaveClass('shadow-glass');
    });

    it('should have smooth animations', () => {
      const { container } = renderWithProviders(
        <CreateVoiceChannelModal 
          isOpen={true} 
          onClose={mockOnClose} 
          onCreate={mockOnCreate} 
        />
      );

      const backdrop = container.querySelector('[role="dialog"]');
      expect(backdrop).toHaveClass('animate-fadeIn');

      const modal = container.querySelector('.backdrop-blur-\\[10px\\]');
      expect(modal).toHaveClass('animate-scaleIn');
      expect(modal).toHaveClass('transition-all', 'duration-300', 'ease-out');
    });

    it('should display modal title', () => {
      renderWithProviders(
        <CreateVoiceChannelModal 
          isOpen={true} 
          onClose={mockOnClose} 
          onCreate={mockOnCreate} 
        />
      );

      expect(screen.getByText('Create Voice Channel')).toBeInTheDocument();
    });

    it('should have all form fields', () => {
      renderWithProviders(
        <CreateVoiceChannelModal 
          isOpen={true} 
          onClose={mockOnClose} 
          onCreate={mockOnCreate} 
        />
      );

      expect(screen.getByLabelText(/Channel Name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Description/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Category/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Tags/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Max Participants/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Privacy/i)).toBeInTheDocument();
    });

    it('should close modal when close button is clicked', () => {
      renderWithProviders(
        <CreateVoiceChannelModal 
          isOpen={true} 
          onClose={mockOnClose} 
          onCreate={mockOnCreate} 
        />
      );

      const closeButton = screen.getByLabelText('Close modal');
      fireEvent.click(closeButton);

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it('should close modal when cancel button is clicked', () => {
      renderWithProviders(
        <CreateVoiceChannelModal 
          isOpen={true} 
          onClose={mockOnClose} 
          onCreate={mockOnCreate} 
        />
      );

      const cancelButton = screen.getByText('Cancel');
      fireEvent.click(cancelButton);

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it('should handle form submission', async () => {
      renderWithProviders(
        <CreateVoiceChannelModal 
          isOpen={true} 
          onClose={mockOnClose} 
          onCreate={mockOnCreate} 
        />
      );

      // Fill in the form
      const nameInput = screen.getByLabelText(/Channel Name/i);
      fireEvent.change(nameInput, { target: { value: 'Test Channel' } });

      const descriptionInput = screen.getByLabelText(/Description/i);
      fireEvent.change(descriptionInput, { target: { value: 'Test Description' } });

      // Submit the form
      const createButton = screen.getByText('Create Channel');
      fireEvent.click(createButton);

      await waitFor(() => {
        expect(mockOnCreate).toHaveBeenCalledWith(
          expect.objectContaining({
            name: 'Test Channel',
            description: 'Test Description',
            category: 'Other',
            maxParticipants: 10,
            isPublic: true,
          })
        );
      });
    });

    it('should not render when isOpen is false', () => {
      const { container } = renderWithProviders(
        <CreateVoiceChannelModal 
          isOpen={false} 
          onClose={mockOnClose} 
          onCreate={mockOnCreate} 
        />
      );

      const backdrop = container.querySelector('[role="dialog"]');
      expect(backdrop).not.toBeInTheDocument();
    });

    it('should be responsive on mobile (max-w-md)', () => {
      const { container } = renderWithProviders(
        <CreateVoiceChannelModal 
          isOpen={true} 
          onClose={mockOnClose} 
          onCreate={mockOnCreate} 
        />
      );

      const modal = container.querySelector('.backdrop-blur-\\[10px\\]');
      expect(modal).toHaveClass('max-w-md');
    });
  });

  describe('InvitationsModal', () => {
    const mockOnClose = vi.fn();
    const mockOnInvitationAccepted = vi.fn();

    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('should render with glassmorphism styles when open', () => {
      const { container } = renderWithProviders(
        <InvitationsModal 
          isOpen={true} 
          onClose={mockOnClose} 
          onInvitationAccepted={mockOnInvitationAccepted} 
        />
      );

      // Check for GlassModal backdrop blur
      const backdrop = container.querySelector('[role="dialog"]');
      expect(backdrop).toBeInTheDocument();
      expect(backdrop).toHaveClass('backdrop-blur-sm');

      // Check for modal with glassmorphism
      const modal = container.querySelector('.backdrop-blur-\\[10px\\]');
      expect(modal).toBeInTheDocument();
      expect(modal).toHaveClass('bg-white/10', 'dark:bg-black/20');
      expect(modal).toHaveClass('border', 'border-white/20', 'dark:border-white/10');
      expect(modal).toHaveClass('rounded-[20px]');
      expect(modal).toHaveClass('shadow-glass');
    });

    it('should have smooth animations', () => {
      const { container } = renderWithProviders(
        <InvitationsModal 
          isOpen={true} 
          onClose={mockOnClose} 
          onInvitationAccepted={mockOnInvitationAccepted} 
        />
      );

      const backdrop = container.querySelector('[role="dialog"]');
      expect(backdrop).toHaveClass('animate-fadeIn');

      const modal = container.querySelector('.backdrop-blur-\\[10px\\]');
      expect(modal).toHaveClass('animate-scaleIn');
      expect(modal).toHaveClass('transition-all', 'duration-300', 'ease-out');
    });

    it('should display modal title', () => {
      renderWithProviders(
        <InvitationsModal 
          isOpen={true} 
          onClose={mockOnClose} 
          onInvitationAccepted={mockOnInvitationAccepted} 
        />
      );

      expect(screen.getByText('Channel Invitations')).toBeInTheDocument();
    });

    it('should show loading state initially', () => {
      renderWithProviders(
        <InvitationsModal 
          isOpen={true} 
          onClose={mockOnClose} 
          onInvitationAccepted={mockOnInvitationAccepted} 
        />
      );

      expect(screen.getByText('Loading invitations...')).toBeInTheDocument();
    });

    it('should show empty state when no invitations', async () => {
      renderWithProviders(
        <InvitationsModal 
          isOpen={true} 
          onClose={mockOnClose} 
          onInvitationAccepted={mockOnInvitationAccepted} 
        />
      );

      await waitFor(() => {
        expect(screen.getByText('No pending invitations')).toBeInTheDocument();
      });
    });

    it('should close modal when close button is clicked', () => {
      renderWithProviders(
        <InvitationsModal 
          isOpen={true} 
          onClose={mockOnClose} 
          onInvitationAccepted={mockOnInvitationAccepted} 
        />
      );

      const closeButton = screen.getByLabelText('Close modal');
      fireEvent.click(closeButton);

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it('should not render when isOpen is false', () => {
      const { container } = renderWithProviders(
        <InvitationsModal 
          isOpen={false} 
          onClose={mockOnClose} 
          onInvitationAccepted={mockOnInvitationAccepted} 
        />
      );

      const backdrop = container.querySelector('[role="dialog"]');
      expect(backdrop).not.toBeInTheDocument();
    });

    it('should be responsive on mobile (max-w-2xl)', () => {
      const { container } = renderWithProviders(
        <InvitationsModal 
          isOpen={true} 
          onClose={mockOnClose} 
          onInvitationAccepted={mockOnInvitationAccepted} 
        />
      );

      const modal = container.querySelector('.backdrop-blur-\\[10px\\]');
      expect(modal).toHaveClass('max-w-2xl');
    });

    it('should have max-height for scrolling on mobile', () => {
      const { container } = renderWithProviders(
        <InvitationsModal 
          isOpen={true} 
          onClose={mockOnClose} 
          onInvitationAccepted={mockOnInvitationAccepted} 
        />
      );

      const modal = container.querySelector('.backdrop-blur-\\[10px\\]');
      expect(modal).toHaveClass('max-h-[90vh]');
    });
  });

  describe('Backdrop Blur Verification', () => {
    it('CreateVoiceChannelModal should have backdrop blur on overlay', () => {
      const { container } = renderWithProviders(
        <CreateVoiceChannelModal 
          isOpen={true} 
          onClose={vi.fn()} 
          onCreate={vi.fn()} 
        />
      );

      const backdrop = container.querySelector('[role="dialog"]');
      expect(backdrop).toHaveClass('backdrop-blur-sm');
      expect(backdrop).toHaveClass('bg-black/50', 'dark:bg-black/70');
    });

    it('InvitationsModal should have backdrop blur on overlay', () => {
      const { container } = renderWithProviders(
        <InvitationsModal 
          isOpen={true} 
          onClose={vi.fn()} 
          onInvitationAccepted={vi.fn()} 
        />
      );

      const backdrop = container.querySelector('[role="dialog"]');
      expect(backdrop).toHaveClass('backdrop-blur-sm');
      expect(backdrop).toHaveClass('bg-black/50', 'dark:bg-black/70');
    });
  });

  describe('Animation Performance', () => {
    it('should have proper transition timing for smooth animations', () => {
      const { container } = renderWithProviders(
        <CreateVoiceChannelModal 
          isOpen={true} 
          onClose={vi.fn()} 
          onCreate={vi.fn()} 
        />
      );

      const modal = container.querySelector('.backdrop-blur-\\[10px\\]');
      expect(modal).toHaveClass('duration-300');
      expect(modal).toHaveClass('ease-out');
    });

    it('should have transform transitions for hover effects', () => {
      const { container } = renderWithProviders(
        <CreateVoiceChannelModal 
          isOpen={true} 
          onClose={vi.fn()} 
          onCreate={vi.fn()} 
        />
      );

      const modal = container.querySelector('.backdrop-blur-\\[10px\\]');
      expect(modal).toHaveClass('transition-all');
    });
  });

  describe('Accessibility', () => {
    it('CreateVoiceChannelModal should have proper ARIA attributes', () => {
      const { container } = renderWithProviders(
        <CreateVoiceChannelModal 
          isOpen={true} 
          onClose={vi.fn()} 
          onCreate={vi.fn()} 
        />
      );

      const dialog = container.querySelector('[role="dialog"]');
      expect(dialog).toHaveAttribute('aria-modal', 'true');
      expect(dialog).toHaveAttribute('aria-labelledby', 'modal-title');
    });

    it('InvitationsModal should have proper ARIA attributes', () => {
      const { container } = renderWithProviders(
        <InvitationsModal 
          isOpen={true} 
          onClose={vi.fn()} 
          onInvitationAccepted={vi.fn()} 
        />
      );

      const dialog = container.querySelector('[role="dialog"]');
      expect(dialog).toHaveAttribute('aria-modal', 'true');
      expect(dialog).toHaveAttribute('aria-labelledby', 'modal-title');
    });
  });
});
