# Shared Code Directory

## Purpose

This directory contains **platform-agnostic code** that can be shared between:
- **React Web** (client/)
- **React Native Mobile** (future mobile app)

All code in this directory must be compatible with both platforms.

---

## Directory Structure

```
/shared/
├── services/       # API services (HTTP, WebSocket)
├── utils/          # Utility functions (validation, formatting, etc.)
├── hooks/          # Custom React hooks (business logic only)
├── types/          # TypeScript types and interfaces
├── constants/      # Application constants
└── README.md       # This file
```

---

## Guidelines

### ✅ What Belongs Here

- **API Services**: HTTP requests, WebSocket connections, data fetching
- **Business Logic**: Data processing, validation, transformation
- **Custom Hooks**: State management, data fetching hooks
- **Constants**: API URLs, configuration values, enums
- **Utilities**: Date formatting, string manipulation, validation functions
- **TypeScript Types**: Shared interfaces and types

### ❌ What Does NOT Belong Here

- **Platform-Specific UI Components**: Use client/src/components/ or mobile/src/components/
- **Platform-Specific APIs**: Use platform-specific implementations
- **DOM/Browser APIs**: window, document, localStorage, etc.
- **React Native APIs**: AsyncStorage, Dimensions, Platform, etc.

---

## Usage

### In React Web (client/)

```javascript
import { api } from '../../../shared/services/api';
import { formatDate } from '../../../shared/utils/date';
import { API_URL } from '../../../shared/constants';
```

### In React Native (mobile/)

```javascript
import { api } from '../../../shared/services/api';
import { formatDate } from '../../../shared/utils/date';
import { API_URL } from '../../../shared/constants';
```

---

## Platform-Specific Implementations

When platform-specific code is needed (e.g., storage, navigation):

1. **Define interface in /shared/types/**
2. **Implement in each platform:**
   - `client/src/platform/storage.js` (Web)
   - `mobile/src/platform/storage.js` (React Native)

Example:
```javascript
// shared/types/storage.ts
export interface Storage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

// client/src/platform/storage.js (Web)
export const storage = {
  getItem: (key) => Promise.resolve(localStorage.getItem(key)),
  setItem: (key, value) => Promise.resolve(localStorage.setItem(key, value))
};

// mobile/src/platform/storage.js (React Native)
import AsyncStorage from '@react-native-async-storage/async-storage';
export const storage = {
  getItem: AsyncStorage.getItem,
  setItem: AsyncStorage.setItem
};
```

---

## Best Practices

1. **Keep it Pure**: No side effects, no platform dependencies
2. **Test Thoroughly**: Code must work on both platforms
3. **Document Well**: Add JSDoc comments for all exports
4. **Use TypeScript**: When possible, for better type safety
5. **Avoid Platform Checks**: No `if (Platform.OS === 'web')` here
6. **Export Consistently**: Use named exports for better tree-shaking

---

## Migration Checklist

When moving code to /shared/:

- [ ] Remove all DOM/Browser API usage
- [ ] Remove all React Native specific APIs
- [ ] Replace localStorage with abstracted storage
- [ ] Replace fetch with abstracted HTTP client
- [ ] Update imports in consuming files
- [ ] Test on both platforms
- [ ] Update documentation

---

## Related Documentation

- [REACT_NATIVE_COMPATIBILITY.md](../REACT_NATIVE_COMPATIBILITY.md) - Compatibility patterns
- [API_ONLY_BACKEND_COMPLETE.md](../API_ONLY_BACKEND_COMPLETE.md) - Backend API docs
- [REACT_MIGRATION_MASTER_PLAN.md](../REACT_MIGRATION_MASTER_PLAN.md) - Overall migration plan
