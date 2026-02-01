/**
 * Unit Tests for VoiceChannelCard Component
 * 
 * Tests rendering and interactions
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import VoiceChannelCard from '../../components/voice/VoiceChannelCard';

// Mock GlassCard component
vi.mock('../../components/ui/GlassCard', () => ({
  default: ({ children, className }) => (
    <div data-testid="glass-card" className={className}>
      {children}
    </div>
  )
}));

describe('VoiceChannelCard', () => {
  const mockChannel = {
    _id: 'channel123',
    name: 'Gaming Room',
    description: 'Fun gaming channel',
    category: 'Gaming',
    tags: ['fps', 'casual', 'fun'],
    isPublic: true,
    memberCount: 5,
    maxParticipants: 10,
    uniqueCode: 'ABC123',
    creator: {
      _id: 'user123',
      name: 'John Doe',
      handle: 'johndoe'
    }
  };

  const mockHandlers = {
    onJoin: vi.fn(),
    onCopyCode: vi.fn(),
    onBookmark: vi.fn()
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render channel information', () => {
    render(<VoiceChannelCard channel={mockChannel} {...mockHandlers} />);

    expect(screen.getByText('Gaming Room')).toBeInTheDocument();
    expect(screen.getByText('Fun gaming channel')).toBeInTheDocument();
    expect(screen.getByText('5/10')).toBeInTheDocument();
    expect(screen.getByText('ABC123')).toBeInTheDocument();
  });

  it('should render category badge', () => {
    render(<VoiceChannelCard channel={mockChannel} {...mockHandlers} />);

    expect(screen.getByText('Gaming')).toBeInTheDocument();
  });

  it('should render public badge', () => {
    render(<VoiceChannelCard channel={mockChannel} {...mockHandlers} />);

    expect(screen.getByText('Public')).toBeInTheDocument();
  });

  it('should render private badge for private channels', () => {
    const privateChannel = { ...mockChannel, isPublic: false };
    render(<VoiceChannelCard channel={privateChannel} {...mockHandlers} />);

    expect(screen.getByText('Private')).toBeInTheDocument();
  });

  it('should render tags (max 3)', () => {
    render(<VoiceChannelCard channel={mockChannel} {...mockHandlers} />);

    expect(screen.getByText('#fps')).toBeInTheDocument();
    expect(screen.getByText('#casual')).toBeInTheDocument();
    expect(screen.getByText('#fun')).toBeInTheDocument();
  });

  it('should render creator name', () => {
    render(<VoiceChannelCard channel={mockChannel} {...mockHandlers} />);

    expect(screen.getByText(/by John Doe/)).toBeInTheDocument();
  });

  it('should call onJoin when join button clicked', () => {
    render(<VoiceChannelCard channel={mockChannel} {...mockHandlers} />);

    const joinButton = screen.getByRole('button', { name: /join/i });
    fireEvent.click(joinButton);

    expect(mockHandlers.onJoin).toHaveBeenCalledWith('channel123');
  });

  it('should call onCopyCode when code button clicked', () => {
    render(<VoiceChannelCard channel={mockChannel} {...mockHandlers} />);

    const codeButton = screen.getByText('ABC123').closest('button');
    fireEvent.click(codeButton);

    expect(mockHandlers.onCopyCode).toHaveBeenCalledWith('ABC123');
  });

  it('should call onBookmark when bookmark button clicked', () => {
    render(<VoiceChannelCard channel={mockChannel} {...mockHandlers} />);

    const bookmarkButton = screen.getByTitle('Bookmark channel');
    fireEvent.click(bookmarkButton);

    expect(mockHandlers.onBookmark).toHaveBeenCalledWith('channel123');
  });

  it('should show bookmarked state', () => {
    render(<VoiceChannelCard channel={mockChannel} {...mockHandlers} isBookmarked={true} />);

    const bookmarkButton = screen.getByTitle('Remove bookmark');
    expect(bookmarkButton).toBeInTheDocument();
  });

  it('should disable join button when channel is full', () => {
    const fullChannel = { ...mockChannel, memberCount: 10, maxParticipants: 10 };
    render(<VoiceChannelCard channel={fullChannel} {...mockHandlers} />);

    const joinButton = screen.getByRole('button', { name: /full/i });
    expect(joinButton).toBeDisabled();
  });

  it('should not call onJoin when full channel join button clicked', () => {
    const fullChannel = { ...mockChannel, memberCount: 10, maxParticipants: 10 };
    render(<VoiceChannelCard channel={fullChannel} {...mockHandlers} />);

    const joinButton = screen.getByRole('button', { name: /full/i });
    fireEvent.click(joinButton);

    expect(mockHandlers.onJoin).not.toHaveBeenCalled();
  });

  it('should render without description', () => {
    const channelWithoutDesc = { ...mockChannel, description: null };
    render(<VoiceChannelCard channel={channelWithoutDesc} {...mockHandlers} />);

    expect(screen.getByText('Gaming Room')).toBeInTheDocument();
    expect(screen.queryByText('Fun gaming channel')).not.toBeInTheDocument();
  });

  it('should render without tags', () => {
    const channelWithoutTags = { ...mockChannel, tags: [] };
    render(<VoiceChannelCard channel={channelWithoutTags} {...mockHandlers} />);

    expect(screen.queryByText('#fps')).not.toBeInTheDocument();
  });

  it('should render without bookmark handler', () => {
    const { onBookmark, ...handlersWithoutBookmark } = mockHandlers;
    render(<VoiceChannelCard channel={mockChannel} {...handlersWithoutBookmark} />);

    expect(screen.queryByTitle('Bookmark channel')).not.toBeInTheDocument();
  });

  it('should show LIVE indicator', () => {
    render(<VoiceChannelCard channel={mockChannel} {...mockHandlers} />);

    expect(screen.getByText('LIVE')).toBeInTheDocument();
  });

  it('should render with different categories', () => {
    const categories = ['Study', 'Music', 'Social', 'Work', 'Other'];

    categories.forEach(category => {
      const channelWithCategory = { ...mockChannel, category };
      const { unmount } = render(<VoiceChannelCard channel={channelWithCategory} {...mockHandlers} />);
      
      expect(screen.getByText(category)).toBeInTheDocument();
      unmount();
    });
  });

  it('should stop event propagation on button clicks', () => {
    const cardClickHandler = vi.fn();
    const { container } = render(
      <div onClick={cardClickHandler}>
        <VoiceChannelCard channel={mockChannel} {...mockHandlers} />
      </div>
    );

    const joinButton = screen.getByRole('button', { name: /join/i });
    fireEvent.click(joinButton);

    expect(mockHandlers.onJoin).toHaveBeenCalled();
    expect(cardClickHandler).not.toHaveBeenCalled();
  });
});
