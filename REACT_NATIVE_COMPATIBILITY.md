# React Native Compatibility Guide

## Overview

This document outlines patterns and practices for maintaining compatibility between **React Web** and **React Native** in our codebase.

**Last Updated:** January 15, 2026  
**Status:** Foundation established, migration in progress

---

## Table of Contents

1. [Shared Code Structure](#shared-code-structure)
2. [Platform-Agnostic Code](#platform-agnostic-code)
3. [Platform-Specific Implementations](#platform-specific-implementations)
4. [Common Pitfalls](#common-pitfalls)
5. [Migration Patterns](#migration-patterns)
6. [Testing Strategy](#testing-strategy)

---

## Shared Code Structure

### Directory Layout

```
/shared/                    # Platform-agnostic code
├── services/              # API services, WebSocket
├── utils/                 # Utility functions
├── hooks/                 # Custom React hooks
├── types/                 # TypeScript types
├── constants/             # App constants
└── README.md

/client/                   # React Web
├── src/
│   ├── components/       # Web components
│   ├── platform/         # Web-specific implementations
│   └── ...

/mobile/                   # React Native (future)
├── src/
│   ├── components/       # RN components
│   ├── platform/         # RN-specific implementations
│   └── ...
```

---

## Platform-Agnostic Code

### ✅ What CAN Be Shared

#### 1. API Services

```javascript
// shared/services/api.js
export const api = {
  async login(credentials) {
    const response = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    return response.json();
  },
};
```

**Why it works:** `fetch()` is available in both React and React Native.

#### 2. Business Logic

```javascript
// shared/utils/validation.js
export const validateEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

export const validatePassword = (password) => {
  return password.length >= 6;
};
```

**Why it works:** Pure JavaScript, no platform dependencies.

#### 3. Constants

```javascript
// shared/constants/index.js
export const API_URL = process.env.API_URL || 'http://localhost:3000';
export const FILE_SIZE_LIMITS = {
  AVATAR: 5 * 1024 * 1024,
  POST_IMAGE: 10 * 1024 * 1024,
};
```

**Why it works:** Static values, no runtime dependencies.

#### 4. Data Transformation

```javascript
// shared/utils/formatters.js
export const formatDate = (date) => {
  return new Date(date).toLocaleDateString();
};

export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i)) + ' ' + sizes[i];
};
```

**Why it works:** JavaScript standard library, universally available.

#### 5. Custom Hooks (Business Logic Only)

```javascript
// shared/hooks/useDebounce.js
import { useState, useEffect } from 'react';

export const useDebounce = (value, delay) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(handler);
  }, [value, delay]);

  return debouncedValue;
};
```

**Why it works:** React hooks are identical in React and React Native.

---

## Platform-Specific Implementations

### ❌ What CANNOT Be Shared Directly

#### 1. Storage

**Problem:** Web uses `localStorage`, React Native uses `AsyncStorage`.

**Solution: Abstraction Layer**

```javascript
// shared/types/storage.ts
export interface Storage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}
```

```javascript
// client/src/platform/storage.js (Web)
export const storage = {
  getItem: async (key) => localStorage.getItem(key),
  setItem: async (key, value) => localStorage.setItem(key, value),
  removeItem: async (key) => localStorage.removeItem(key),
};
```

```javascript
// mobile/src/platform/storage.js (React Native)
import AsyncStorage from '@react-native-async-storage/async-storage';

export const storage = {
  getItem: AsyncStorage.getItem,
  setItem: AsyncStorage.setItem,
  removeItem: AsyncStorage.removeItem,
};
```

**Usage in Shared Code:**

```javascript
// shared/services/auth.js
import { storage } from '../../platform/storage'; // Platform-specific import

export const saveToken = async (token) => {
  await storage.setItem('auth_token', token);
};
```

#### 2. Navigation

**Problem:** Web uses React Router, React Native uses React Navigation.

**Solution: Navigation Service Interface**

```javascript
// shared/types/navigation.ts
export interface Navigation {
  navigate(screen: string, params?: object): void;
  goBack(): void;
  replace(screen: string, params?: object): void;
}
```

```javascript
// client/src/platform/navigation.js (Web)
import { useNavigate } from 'react-router-dom';

export const createNavigationService = () => {
  const navigate = useNavigate();
  
  return {
    navigate: (path, params) => navigate(path, { state: params }),
    goBack: () => navigate(-1),
    replace: (path, params) => navigate(path, { replace: true, state: params }),
  };
};
```

```javascript
// mobile/src/platform/navigation.js (React Native)
import { useNavigation } from '@react-navigation/native';

export const createNavigationService = () => {
  const navigation = useNavigation();
  
  return {
    navigate: navigation.navigate,
    goBack: navigation.goBack,
    replace: navigation.replace,
  };
};
```

#### 3. Image Handling

**Problem:** Different image components and file pickers.

**Solution: Platform-Specific Components**

```javascript
// client/src/components/Image.jsx (Web)
export const Image = ({ source, style, ...props }) => (
  <img src={source.uri || source} style={style} {...props} />
);
```

```javascript
// mobile/src/components/Image.jsx (React Native)
import { Image as RNImage } from 'react-native';

export const Image = ({ source, style, ...props }) => (
  <RNImage source={source} style={style} {...props} />
);
```

#### 4. File Upload

**Problem:** Different file picker APIs.

**Solution: Abstraction**

```javascript
// shared/types/filePicker.ts
export interface FilePicker {
  pickImage(): Promise<File | null>;
  pickVideo(): Promise<File | null>;
}
```

```javascript
// client/src/platform/filePicker.js (Web)
export const filePicker = {
  pickImage: () => {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = (e) => resolve(e.target.files[0]);
      input.click();
    });
  },
};
```

```javascript
// mobile/src/platform/filePicker.js (React Native)
import ImagePicker from 'react-native-image-picker';

export const filePicker = {
  pickImage: () => {
    return new Promise((resolve) => {
      ImagePicker.launchImageLibrary({}, (response) => {
        resolve(response.assets?.[0] || null);
      });
    });
  },
};
```

---

## Common Pitfalls

### 🚫 Avoid These Patterns

#### 1. Direct DOM Access

```javascript
// ❌ BAD - Won't work in React Native
document.querySelector('.modal').classList.add('open');
window.scrollTo(0, 0);
```

```javascript
// ✅ GOOD - Use React state and refs
const [isOpen, setIsOpen] = useState(false);
const scrollRef = useRef(null);
```

#### 2. Browser-Specific APIs

```javascript
// ❌ BAD
localStorage.setItem('key', 'value');
sessionStorage.getItem('key');
window.location.href = '/home';
```

```javascript
// ✅ GOOD - Use abstraction
import { storage } from '../platform/storage';
import { navigation } from '../platform/navigation';

await storage.setItem('key', 'value');
navigation.navigate('/home');
```

#### 3. CSS/Styling

```javascript
// ❌ BAD - CSS won't work in React Native
import './styles.css';
<div className="container">...</div>
```

```javascript
// ✅ GOOD - Use StyleSheet or inline styles
import { StyleSheet } from 'react-native';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
});

<View style={styles.container}>...</View>
```

#### 4. Platform Checks in Shared Code

```javascript
// ❌ BAD - Platform checks don't belong in shared code
if (Platform.OS === 'web') {
  // Web-specific code
} else {
  // React Native code
}
```

```javascript
// ✅ GOOD - Use platform-specific implementations
import { storage } from '../platform/storage';
// Implementation is already platform-specific
```

---

## Migration Patterns

### Moving Code to /shared/

#### Step 1: Identify Shareable Code

Look for:
- API calls
- Data validation
- Formatting functions
- Business logic
- Constants

#### Step 2: Remove Platform Dependencies

```javascript
// Before (client/src/services/api.js)
const token = localStorage.getItem('auth_token');
fetch('/api/posts', {
  headers: { 'Authorization': `Bearer ${token}` }
});
```

```javascript
// After (shared/services/api.js)
import { storage } from '../../platform/storage';

const token = await storage.getItem('auth_token');
fetch(`${API_URL}/api/posts`, {
  headers: { 'Authorization': `Bearer ${token}` }
});
```

#### Step 3: Update Imports

```javascript
// Before
import { api } from './services/api';
```

```javascript
// After
import { api } from '../../../shared/services/api';
```

#### Step 4: Test on Both Platforms

- Test on web
- Test on React Native (when available)
- Ensure no runtime errors

---

## Testing Strategy

### Unit Tests

```javascript
// shared/utils/__tests__/validation.test.js
import { validateEmail, validatePassword } from '../validation';

describe('validateEmail', () => {
  it('should validate correct email', () => {
    expect(validateEmail('test@example.com')).toBe(true);
  });

  it('should reject invalid email', () => {
    expect(validateEmail('invalid')).toBe(false);
  });
});
```

### Integration Tests

Test platform-specific implementations:

```javascript
// client/src/platform/__tests__/storage.test.js
import { storage } from '../storage';

describe('Web Storage', () => {
  it('should store and retrieve values', async () => {
    await storage.setItem('test', 'value');
    const value = await storage.getItem('test');
    expect(value).toBe('value');
  });
});
```

---

## Checklist for Shared Code

Before moving code to /shared/, verify:

- [ ] No DOM APIs (`document`, `window`)
- [ ] No browser-specific APIs (`localStorage`, `sessionStorage`)
- [ ] No React Native specific APIs (`AsyncStorage`, `Platform`)
- [ ] No CSS imports or className usage
- [ ] No hardcoded URLs (use constants)
- [ ] All external dependencies are cross-platform
- [ ] Code is tested and working
- [ ] Documentation is updated

---

## Best Practices

1. **Keep Shared Code Pure**: No side effects, no platform assumptions
2. **Use Abstraction Layers**: For platform-specific features
3. **Document Everything**: JSDoc comments for all exports
4. **Test Thoroughly**: Unit tests for shared code
5. **Version Control**: Track changes to shared code carefully
6. **Performance**: Be mindful of bundle size and performance

---

## Migration Status

### ✅ Completed

- [x] Created /shared/ directory structure
- [x] Set up constants
- [x] Documented compatibility patterns

### 🚧 In Progress

- [ ] Move API services to /shared/services/
- [ ] Move utilities to /shared/utils/
- [ ] Create custom hooks in /shared/hooks/
- [ ] Set up TypeScript types in /shared/types/

### 📋 Planned

- [ ] Create platform abstraction layers
- [ ] Set up React Native project
- [ ] Implement platform-specific storage
- [ ] Implement platform-specific navigation
- [ ] Full cross-platform testing

---

## Resources

- [React Native Documentation](https://reactnative.dev/)
- [React Native Web](https://necolas.github.io/react-native-web/)
- [Expo Documentation](https://docs.expo.dev/)
- [Project Migration Plan](./REACT_MIGRATION_MASTER_PLAN.md)
- [Shared Code README](./shared/README.md)

---

## Questions?

For questions or issues related to React Native compatibility, refer to:
- This document
- [shared/README.md](./shared/README.md)
- Project team leads
