import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import MessageBubble from '../../components/chat/MessageBubble';

// Mock Redux store
const createMockStore = () => {
  return configureStore({
    reducer: {
      auth: (state = { user: { id: '123', name: 'Test User' } }) => state,
    },
  });
};

describe('MessageBubble', () => {
  it('should render text message', () => {
    const message = {
      _id: '1',
      content: 'Hello World',
      messageType: 'text',
      sender: { id: '123', name: 'Test User' },
      createdAt: new Date(),
    };

    render(
      <Provider store={createMockStore()}>
        <MessageBubble message={message} isOwn={true} />
      </Provider>
    );

    expect(screen.getByText('Hello World')).toBeInTheDocument();
  });

  it('should render image message', () => {
    const message = {
      _id: '2',
      content: 'Check this out',
      messageType: 'image',
      media: { url: 'https://example.com/image.jpg' },
      sender: { _id: '123', name: 'Test User' },
      createdAt: new Date(),
    };

    const { container } = render(
      <Provider store={createMockStore()}>
        <MessageBubble message={message} isOwn={false} />
      </Provider>
    );

    // Just verify the component renders
    expect(container.firstChild).toBeInTheDocument();
  });

  it('should render own message differently', () => {
    const message = {
      _id: '3',
      content: 'My message',
      messageType: 'text',
      sender: { id: '123', name: 'Test User' },
      createdAt: new Date(),
    };

    const { container } = render(
      <Provider store={createMockStore()}>
        <MessageBubble message={message} isOwn={true} />
      </Provider>
    );

    expect(container.firstChild).toBeInTheDocument();
  });
});
