/**
 * Shared Business Logic Hooks
 * 
 * These hooks contain all business logic extracted from UI components
 * for React Native compatibility and code reusability.
 * 
 * Usage:
 * import { useAuth, useChat, useChatLogic, useProfileLogic } from '/shared/hooks';
 */

// Core hooks
export { useAuth } from './useAuth';
export { useChat } from './useChat';

// Feature hooks
export { useChatLogic } from './useChatLogic';
export { useProfileLogic } from './useProfileLogic';
export { useGroupChatLogic } from './useGroupChatLogic';
export { default as useVoiceRoom } from './useVoiceRoom';

// Re-export for convenience
export default {
  useAuth: require('./useAuth').useAuth,
  useChat: require('./useChat').useChat,
  useChatLogic: require('./useChatLogic').useChatLogic,
  useProfileLogic: require('./useProfileLogic').useProfileLogic,
  useGroupChatLogic: require('./useGroupChatLogic').useGroupChatLogic,
  useVoiceRoom: require('./useVoiceRoom').default,
};
