// Storage abstraction for React Native compatibility
// Platform-specific implementations will be provided at runtime

let storageAdapter = null;
let navigationAdapter = null;

export const setStorageAdapter = (adapter) => {
  storageAdapter = adapter;
};

export const setNavigationAdapter = (adapter) => {
  navigationAdapter = adapter;
};

// Default web implementation
const defaultStorage = {
  getItem: (key) => {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(key);
    }
    return null;
  },
  setItem: (key, value) => {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value);
    }
  },
  removeItem: (key) => {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(key);
    }
  },
};

const defaultNavigation = {
  navigate: (path) => {
    if (typeof window !== 'undefined') {
      window.location.href = path;
    }
  },
};

export const storage = {
  getItem: (key) => {
    return storageAdapter ? storageAdapter.getItem(key) : defaultStorage.getItem(key);
  },
  setItem: (key, value) => {
    return storageAdapter ? storageAdapter.setItem(key, value) : defaultStorage.setItem(key, value);
  },
  removeItem: (key) => {
    return storageAdapter ? storageAdapter.removeItem(key) : defaultStorage.removeItem(key);
  },
};

export const navigation = {
  navigate: (path) => {
    return navigationAdapter ? navigationAdapter.navigate(path) : defaultNavigation.navigate(path);
  },
};
