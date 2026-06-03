import { vi } from 'vitest';

const listeners = new Map();

const socketService = {
  socket: null,
  connected: false,

  connect: vi.fn(() => {
    socketService.connected = true;
    socketService.socket = { id: 'mock-socket-id' };
    return socketService;
  }),

  disconnect: vi.fn(() => {
    socketService.connected = false;
    socketService.socket = null;
    return socketService;
  }),

  emit: vi.fn((event, data) => {
    return socketService;
  }),

  on: vi.fn((event, callback) => {
    if (!listeners.has(event)) {
      listeners.set(event, []);
    }
    listeners.get(event).push(callback);
    return socketService;
  }),

  off: vi.fn((event, callback) => {
    if (listeners.has(event)) {
      if (callback) {
        const cbs = listeners.get(event).filter(cb => cb !== callback);
        listeners.set(event, cbs);
      } else {
        listeners.delete(event);
      }
    }
    return socketService;
  }),

  // Test helper: simulate server emitting an event
  __simulateEvent: (event, data) => {
    if (listeners.has(event)) {
      listeners.get(event).forEach(cb => cb(data));
    }
  },

  // Test helper: reset all listeners
  __reset: () => {
    listeners.clear();
    socketService.connected = false;
    socketService.socket = null;
    socketService.connect.mockClear();
    socketService.disconnect.mockClear();
    socketService.emit.mockClear();
    socketService.on.mockClear();
    socketService.off.mockClear();
  },
};

export default socketService;
