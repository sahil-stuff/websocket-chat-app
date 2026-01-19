// Re-export all services from shared directory for web compatibility
export { default as api } from '../../../shared/services/api';
export { default as authService } from '../../../shared/services/authService';
export { default as chatService } from '../../../shared/services/chatService';
export { default as userService } from '../../../shared/services/userService';
export { default as storyService } from '../../../shared/services/storyService';
export { default as communityService } from '../../../shared/services/communityService';
export { default as groupService } from '../../../shared/services/groupService';
export { default as vlogService } from '../../../shared/services/vlogService';
export { default as locationService } from '../../../shared/services/locationService';
export { default as notificationService } from '../../../shared/services/notificationService';
export { default as messageService } from '../../../shared/services/messageService';
export { default as uploadService } from '../../../shared/services/uploadService';

// Note: socketService remains in client/src/services as it's platform-specific
