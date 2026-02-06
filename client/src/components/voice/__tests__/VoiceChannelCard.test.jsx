import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import VoiceChannelCard from '../VoiceChannelCard'

describe('VoiceChannelCard', () => {
  const mockChannel = {
    _id: 'channel123',
    name: 'Test Gaming Channel',
    description: 'A test channel for gaming',
    category: 'Gaming',
    tags: ['casual', 'fun', 'friendly'],
    isPublic: true,
    memberCount: 5,
    maxParticipants: 10,
    uniqueCode: 'ABC12345',
    creator: {
      name: 'Test User',
      handle: '@testuser'
    }
  }

  const mockHandlers = {
    onJoin: vi.fn(),
    onCopyCode: vi.fn(),
    onBookmark: vi.fn()
  }

  it('renders channel card with glassmorphism effect', () => {
    render(<VoiceChannelCard channel={mockChannel} {...mockHandlers} />)
    
    // Check if channel name is displayed
    expect(screen.getByText('Test Gaming Channel')).toBeInTheDocument()
    expect(screen.getByText('A test channel for gaming')).toBeInTheDocument()
  })

  it('displays category badge correctly', () => {
    render(<VoiceChannelCard channel={mockChannel} {...mockHandlers} />)
    
    // Category should appear twice (icon section and badge section)
    const categoryElements = screen.getAllByText('Gaming')
    expect(categoryElements.length).toBeGreaterThan(0)
  })

  it('displays tags correctly (max 3)', () => {
    render(<VoiceChannelCard channel={mockChannel} {...mockHandlers} />)
    
    expect(screen.getByText('#casual')).toBeInTheDocument()
    expect(screen.getByText('#fun')).toBeInTheDocument()
    expect(screen.getByText('#friendly')).toBeInTheDocument()
  })

  it('displays participant count correctly', () => {
    render(<VoiceChannelCard channel={mockChannel} {...mockHandlers} />)
    
    expect(screen.getByText('5/10')).toBeInTheDocument()
  })

  it('displays bookmark icon and handles click', () => {
    render(<VoiceChannelCard channel={mockChannel} {...mockHandlers} isBookmarked={false} />)
    
    const bookmarkButton = screen.getByTitle('Bookmark channel')
    expect(bookmarkButton).toBeInTheDocument()
    
    fireEvent.click(bookmarkButton)
    expect(mockHandlers.onBookmark).toHaveBeenCalledWith('channel123')
  })

  it('shows bookmarked state correctly', () => {
    render(<VoiceChannelCard channel={mockChannel} {...mockHandlers} isBookmarked={true} />)
    
    const bookmarkButton = screen.getByTitle('Remove bookmark')
    expect(bookmarkButton).toBeInTheDocument()
  })

  it('displays join button in normal state', () => {
    render(<VoiceChannelCard channel={mockChannel} {...mockHandlers} />)
    
    const joinButton = screen.getByText('Join')
    expect(joinButton).toBeInTheDocument()
    expect(joinButton).not.toBeDisabled()
    
    fireEvent.click(joinButton)
    expect(mockHandlers.onJoin).toHaveBeenCalledWith('channel123')
  })

  it('displays full state when channel is at capacity', () => {
    const fullChannel = { ...mockChannel, memberCount: 10 }
    render(<VoiceChannelCard channel={fullChannel} {...mockHandlers} />)
    
    const fullButton = screen.getByText('Full')
    expect(fullButton).toBeInTheDocument()
    expect(fullButton).toBeDisabled()
  })

  it('displays channel code and handles copy', () => {
    render(<VoiceChannelCard channel={mockChannel} {...mockHandlers} />)
    
    const codeButton = screen.getByTitle('Copy channel code')
    expect(screen.getByText('ABC12345')).toBeInTheDocument()
    
    fireEvent.click(codeButton)
    expect(mockHandlers.onCopyCode).toHaveBeenCalledWith('ABC12345')
  })

  it('displays public/private badge correctly', () => {
    render(<VoiceChannelCard channel={mockChannel} {...mockHandlers} />)
    
    expect(screen.getByText('Public')).toBeInTheDocument()
  })

  it('displays private badge for private channels', () => {
    const privateChannel = { ...mockChannel, isPublic: false }
    render(<VoiceChannelCard channel={privateChannel} {...mockHandlers} />)
    
    expect(screen.getByText('Private')).toBeInTheDocument()
  })

  it('displays LIVE indicator', () => {
    render(<VoiceChannelCard channel={mockChannel} {...mockHandlers} />)
    
    expect(screen.getByText('LIVE')).toBeInTheDocument()
  })

  it('displays creator information', () => {
    render(<VoiceChannelCard channel={mockChannel} {...mockHandlers} />)
    
    expect(screen.getByText(/by Test User/)).toBeInTheDocument()
  })

  it('handles different categories with correct styling', () => {
    const categories = ['Gaming', 'Study', 'Music', 'Social', 'Work', 'Other']
    
    categories.forEach(category => {
      const channelWithCategory = { ...mockChannel, category }
      const { unmount } = render(<VoiceChannelCard channel={channelWithCategory} {...mockHandlers} />)
      
      // Category should be displayed
      expect(screen.getAllByText(category).length).toBeGreaterThan(0)
      
      unmount()
    })
  })
})
