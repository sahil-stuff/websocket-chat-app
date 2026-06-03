import { vi } from 'vitest';

const DEFAULT_POSITION = {
  coords: {
    latitude: 40.7128,
    longitude: -74.006,
    accuracy: 10,
    altitude: null,
    altitudeAccuracy: null,
    heading: null,
    speed: null,
  },
  timestamp: Date.now(),
};

let currentPosition = { ...DEFAULT_POSITION };
let shouldError = false;
let watchCallbacks = new Map();
let watchIdCounter = 0;

const geolocationMock = {
  getCurrentPosition: vi.fn((success, error, options) => {
    if (shouldError) {
      error?.({
        code: 1,
        message: 'User denied geolocation',
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      });
    } else {
      success(currentPosition);
    }
  }),

  watchPosition: vi.fn((success, error, options) => {
    const id = ++watchIdCounter;
    watchCallbacks.set(id, { success, error });
    if (!shouldError) {
      success(currentPosition);
    }
    return id;
  }),

  clearWatch: vi.fn((id) => {
    watchCallbacks.delete(id);
  }),
};

// Test helpers
export const __setPosition = (lat, lng, accuracy = 10) => {
  currentPosition = {
    coords: {
      latitude: lat,
      longitude: lng,
      accuracy,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
    },
    timestamp: Date.now(),
  };
};

export const __simulateMovement = (lat, lng) => {
  __setPosition(lat, lng);
  watchCallbacks.forEach(({ success }) => success(currentPosition));
};

export const __setError = (shouldFail = true) => {
  shouldError = shouldFail;
};

export const __reset = () => {
  currentPosition = { ...DEFAULT_POSITION };
  shouldError = false;
  watchCallbacks.clear();
  watchIdCounter = 0;
  geolocationMock.getCurrentPosition.mockClear();
  geolocationMock.watchPosition.mockClear();
  geolocationMock.clearWatch.mockClear();
};

export function installGeolocationMock() {
  Object.defineProperty(navigator, 'geolocation', {
    value: geolocationMock,
    writable: true,
    configurable: true,
  });
}

export default geolocationMock;
