/**
 * Unit Tests for ModerationPanel Component
 * 
 * Tests moderation panel rendering and functionality
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ModerationPanel from '../../components/voice/ModerationPanel';
import { voiceChannelAPI } from '../../services/api';
import { toast } from 'react-hot-toast';

// Mock dependencies
vi.mock('../../services/api', () => ({
  voiceChannelAPI: {
    getModerationLogs: vi.fn()
  }
}));

vi.mock('react-hot-toast', () => ({
  toast: {
    error: vi.fn()
  }
}));

describe('ModerationPanel', () => {
  const mockCurrentUser = {
    _id: 'user123',
    name: 'John Doe',
    handle: 'johndoe'
  };

  const mockChannel = {
    _id: 'channel123',
    name: 'Test Channel',
    participants: [
      { user: { _id: 'user123' }, role: 'owner' },
      { user: { _id: 'user456' }, role: 'member' }
    ]
  };

  const mockOnUpdate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render for owner', () => {
    render(
      <ModerationPanel 
        channel={mockChannel} 
        currentUser={mockCurrentUser} 
        onUpdate={mockOnUpdate} 
      />
    );

    expect(screen.getByText('Moderation Panel')).toBeInTheDocument();
    expect(screen.getByText('Owner')).toBeInTheDocument();
  });

  it('should render for moderator', () => {
    const modChannel = {
      ...mockChannel,
      participants: [
        { user: { _id: 'user123' }, role: 'moderator' }
      ]
    };

    render(
      <ModerationPanel 
        channel={modChannel} 
        currentUser={mockCurrentUser} 
        onUpdate={mockOnUpdate} 
      />
    );

    expect(screen.getByText('Moderator')).toBeInTheDocument();
  });

  it('should not render for regular member', () => {
    const memberChannel = {
      ...mockChannel,
      participants: [
        { user: { _id: 'user123' }, role: 'member' }
      ]
    };

    const { container } = render(
      <ModerationPanel 
        channel={memberChannel} 
        currentUser={mockCurrentUser} 
        onUpdate={mockOnUpdate} 
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it('should show instructions text', () => {
    render(
      <ModerationPanel 
        channel={mockChannel} 
        currentUser={mockCurrentUser} 
        onUpdate={mockOnUpdate} 
      />
    );

    expect(screen.getByText(/Right-click on participants/)).toBeInTheDocument();
  });

  it('should show owner-specific instructions', () => {
    render(
      <ModerationPanel 
        channel={mockChannel} 
        currentUser={mockCurrentUser} 
        onUpdate={mockOnUpdate} 
      />
    );

    expect(screen.getByText(/As owner, you can promote members/)).toBeInTheDocument();
  });

  it('should toggle logs visibility', async () => {
    const mockLogs = [
      {
        _id: 'log1',
        action: 'mute',
        moderator: { name: 'Admin' },
        targetUser: { name: 'User1' },
        reason: 'Spam',
        timestamp: new Date().toISOString()
      }
    ];

    voiceChannelAPI.getModerationLogs.mockResolvedValue({
      data: { logs: mockLogs }
    });

    render(
      <ModerationPanel 
        channel={mockChannel} 
        currentUser={mockCurrentUser} 
        onUpdate={mockOnUpdate} 
      />
    );

    const viewLogsButton = screen.getByText('View Logs');
    fireEvent.click(viewLogsButton);

    await waitFor(() => {
      expect(screen.getByText('Recent Actions')).toBeInTheDocument();
    });

    expect(voiceChannelAPI.getModerationLogs).toHaveBeenCalledWith('channel123');
  });

  it('should display moderation logs', async () => {
    const mockLogs = [
      {
        _id: 'log1',
        action: 'mute',
        moderator: { name: 'Admin', handle: 'admin' },
        targetUser: { name: 'User1', handle: 'user1' },
        reason: 'Spam',
        timestamp: new Date().toISOString()
      },
      {
        _id: 'log2',
        action: 'kick',
        moderator: { name: 'Admin', handle: 'admin' },
        targetUser: { name: 'User2', handle: 'user2' },
        reason: 'Violation',
        timestamp: new Date().toISOString()
      }
    ];

    voiceChannelAPI.getModerationLogs.mockResolvedValue({
      data: { logs: mockLogs }
    });

    render(
      <ModerationPanel 
        channel={mockChannel} 
        currentUser={mockCurrentUser} 
        onUpdate={mockOnUpdate} 
      />
    );

    fireEvent.click(screen.getByText('View Logs'));

    await waitFor(() => {
      expect(screen.getByText('Admin')).toBeInTheDocument();
      expect(screen.getByText('mute')).toBeInTheDocument();
      expect(screen.getByText('User1')).toBeInTheDocument();
      expect(screen.getByText('Reason: Spam')).toBeInTheDocument();
    });
  });

  it('should show loading state while fetching logs', async () => {
    voiceChannelAPI.getModerationLogs.mockImplementation(
      () => new Promise(resolve => setTimeout(() => resolve({ data: { logs: [] } }), 100))
    );

    render(
      <ModerationPanel 
        channel={mockChannel} 
        currentUser={mockCurrentUser} 
        onUpdate={mockOnUpdate} 
      />
    );

    fireEvent.click(screen.getByText('View Logs'));

    await waitFor(() => {
      expect(screen.getByText('Recent Actions')).toBeInTheDocument();
    });
  });

  it('should show empty state when no logs', async () => {
    voiceChannelAPI.getModerationLogs.mockResolvedValue({
      data: { logs: [] }
    });

    render(
      <ModerationPanel 
        channel={mockChannel} 
        currentUser={mockCurrentUser} 
        onUpdate={mockOnUpdate} 
      />
    );

    fireEvent.click(screen.getByText('View Logs'));

    await waitFor(() => {
      expect(screen.getByText('No moderation actions yet')).toBeInTheDocument();
    });
  });

  it('should handle error when fetching logs', async () => {
    voiceChannelAPI.getModerationLogs.mockRejectedValue(new Error('Network error'));

    render(
      <ModerationPanel 
        channel={mockChannel} 
        currentUser={mockCurrentUser} 
        onUpdate={mockOnUpdate} 
      />
    );

    fireEvent.click(screen.getByText('View Logs'));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Failed to load moderation logs');
    });
  });

  it('should hide logs when Hide Logs clicked', async () => {
    voiceChannelAPI.getModerationLogs.mockResolvedValue({
      data: { logs: [] }
    });

    render(
      <ModerationPanel 
        channel={mockChannel} 
        currentUser={mockCurrentUser} 
        onUpdate={mockOnUpdate} 
      />
    );

    // Show logs
    fireEvent.click(screen.getByText('View Logs'));

    await waitFor(() => {
      expect(screen.getByText('Recent Actions')).toBeInTheDocument();
    });

    // Hide logs
    fireEvent.click(screen.getByText('Hide Logs'));

    expect(screen.queryByText('Recent Actions')).not.toBeInTheDocument();
  });

  it('should display action colors correctly', async () => {
    const mockLogs = [
      {
        _id: 'log1',
        action: 'ban',
        moderator: { name: 'Admin' },
        targetUser: { name: 'User1' },
        timestamp: new Date().toISOString()
      }
    ];

    voiceChannelAPI.getModerationLogs.mockResolvedValue({
      data: { logs: mockLogs }
    });

    render(
      <ModerationPanel 
        channel={mockChannel} 
        currentUser={mockCurrentUser} 
        onUpdate={mockOnUpdate} 
      />
    );

    fireEvent.click(screen.getByText('View Logs'));

    await waitFor(() => {
      const banAction = screen.getByText('ban');
      expect(banAction).toHaveClass('text-red-600');
    });
  });

  it('should format timestamp correctly', async () => {
    const testDate = new Date('2024-01-15T10:30:00Z');
    const mockLogs = [
      {
        _id: 'log1',
        action: 'mute',
        moderator: { name: 'Admin' },
        targetUser: { name: 'User1' },
        timestamp: testDate.toISOString()
      }
    ];

    voiceChannelAPI.getModerationLogs.mockResolvedValue({
      data: { logs: mockLogs }
    });

    render(
      <ModerationPanel 
        channel={mockChannel} 
        currentUser={mockCurrentUser} 
        onUpdate={mockOnUpdate} 
      />
    );

    fireEvent.click(screen.getByText('View Logs'));

    await waitFor(() => {
      const timestamp = testDate.toLocaleString();
      expect(screen.getByText(timestamp)).toBeInTheDocument();
    });
  });
});
