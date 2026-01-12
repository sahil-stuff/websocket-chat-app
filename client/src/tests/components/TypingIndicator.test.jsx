import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import TypingIndicator from '../../components/chat/TypingIndicator';

// Mock Redux store
const createMockStore = (typingUsers = []) => {
  return configureStore({
    reducer: {
      chat: (state = { typingUsers }) => state,
      auth: (state = { user: { _id: 'currentUser', name: 'Current User' } }) => state,
    },
  });
};

describe('TypingIndicator', () => {
  it('should render typing indicator with single user', () => {
    const store = createMockStore([
      { chatId: 'chat1', userId: 'user1', userName: 'John' }
    ]);
    
    render(
      <Provider store={store}>
        <TypingIndicator chatId="chat1" />
      </Provider>
    );
    
    expect(screen.getByText(/John is typing/i)).toBeInTheDocument();
  });

  it('should render multiple users typing', () => {
    const store = createMockStore([
      { chatId: 'chat1', userId: 'user1', userName: 'John' },
      { chatId: 'chat1', userId: 'user2', userName: 'Jane' }
    ]);
    
    render(
      <Provider store={store}>
        <TypingIndicator chatId="chat1" />
      </Provider>
    );
    
    expect(screen.getByText(/John and Jane are typing/i)).toBeInTheDocument();
  });

  it('should not render when no users typing', () => {
    const store = createMockStore([]);
    
    const { container } = render(
      <Provider store={store}>
        <TypingIndicator chatId="chat1" />
      </Provider>
    );
    
    expect(container.firstChild).toBeNull();
  });

  it('should not show current user typing', () => {
    const store = createMockStore([
      { chatId: 'chat1', userId: 'currentUser', userName: 'Current User' }
    ]);
    
    const { container } = render(
      <Provider store={store}>
        <TypingIndicator chatId="chat1" />
      </Provider>
    );
    
    expect(container.firstChild).toBeNull();
  });
});
