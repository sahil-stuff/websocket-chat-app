---
inclusion: always
---

# Coding Best Practices

## DRY Principle (Don't Repeat Yourself)

### Rule: Reuse Existing Components and Utilities

**ALWAYS check if functionality already exists before creating new code.**

### Common Violations to Avoid:

#### 1. Using Browser Alerts Instead of Toast Notifications
❌ **BAD:**
```javascript
alert('Error message');
alert('Success!');
```

✅ **GOOD:**
```javascript
import toast from 'react-hot-toast';

toast.error('Error message');
toast.success('Success!');
toast('Info message', { icon: '👋' });
```

**Why:** We already use `react-hot-toast` throughout the app for consistent, non-blocking notifications.

#### 2. Creating Custom Modals Instead of Using GlassModal
❌ **BAD:**
```javascript
// Creating a new modal component from scratch
const MyModal = ({ isOpen, onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/50">
      <div className="bg-white rounded-lg">
        {/* ... */}
      </div>
    </div>
  );
};
```

✅ **GOOD:**
```javascript
import GlassModal from '../ui/GlassModal';

<GlassModal
  isOpen={isOpen}
  onClose={onClose}
  title="My Modal"
  size="md"
>
  {/* Content */}
</GlassModal>
```

**Why:** `GlassModal` provides:
- Consistent glassmorphism design
- Accessibility features (focus trap, ESC key, ARIA)
- Portal rendering
- Backdrop click handling
- Multiple size options

#### 3. Duplicating API Calls
❌ **BAD:**
```javascript
// In multiple components
const response = await fetch('/api/users', {
  headers: { 'Authorization': `Bearer ${token}` }
});
```

✅ **GOOD:**
```javascript
import api from '../../services/api';

const response = await api.get('/users');
```

**Why:** Centralized API service handles:
- Authentication headers
- Error handling
- Base URL configuration
- Request/response interceptors

#### 4. Recreating Utility Functions
❌ **BAD:**
```javascript
// Creating avatar URL logic in multiple places
const avatarUrl = user.avatar 
  ? `/uploads/avatars/${user.avatar}` 
  : '/default-avatar.png';
```

✅ **GOOD:**
```javascript
import { getAvatarUrl } from '../../utils/avatarUtils';

const avatarUrl = getAvatarUrl(user.avatar);
```

**Why:** Centralized utilities ensure:
- Consistent behavior
- Single source of truth
- Easier maintenance
- Proper fallback handling

## Existing Reusable Components

### UI Components (`client/src/components/ui/`)
- `GlassModal` - Modal with glassmorphism design
- `GlassCard` - Card with glassmorphism design
- `Avatar` - User avatar with fallback
- `ConfirmModal` - Confirmation dialog

### Common Components (`client/src/components/common/`)
- `UserProfile` - User profile display
- `LoadingSpinner` - Loading indicator
- `ErrorBoundary` - Error handling wrapper

### Utilities (`client/src/utils/`)
- `avatarUtils.js` - Avatar URL handling
- `dateUtils.js` - Date formatting
- `validation.js` - Input validation helpers

### Services (`client/src/services/`)
- `api.js` - Centralized API client
- `socketService.js` - WebSocket management
- `authService.js` - Authentication logic

## Notification Standards

### Use ConfirmModal for:
- Success messages that need acknowledgment
- Error messages that need user attention
- Confirmation dialogs
- Important alerts
- Warnings that require action

### Use GlassModal for:
- Forms requiring input
- Complex interactions
- Multi-step processes
- Content display

### Use Toast Notifications ONLY for:
- Non-critical background updates
- Progress indicators
- Temporary status messages that don't require acknowledgment

### ❌ NEVER Use:
- `alert()` - Browser alerts
- `confirm()` - Browser confirms
- `prompt()` - Browser prompts

### Modal Types:

#### ConfirmModal (For Alerts & Confirmations)
```javascript
import ConfirmModal from '../common/ConfirmModal';

const [alertModal, setAlertModal] = useState({
  isOpen: false,
  title: '',
  message: '',
  onConfirm: () => {}
});

// Success Alert
setAlertModal({
  isOpen: true,
  title: 'Success',
  message: 'Profile created successfully!',
  confirmText: 'OK',
  confirmButtonClass: 'bg-green-500 hover:bg-green-600',
  onConfirm: () => navigate('/dating/discover')
});

// Error Alert
setAlertModal({
  isOpen: true,
  title: 'Error',
  message: 'Age must be between 18 and 99',
  confirmText: 'OK',
  confirmButtonClass: 'bg-red-500 hover:bg-red-600',
  onConfirm: () => {}
});

// Confirmation Dialog
setAlertModal({
  isOpen: true,
  title: 'Delete Profile',
  message: 'Are you sure you want to delete your dating profile?',
  confirmText: 'Delete',
  cancelText: 'Cancel',
  confirmButtonClass: 'bg-red-500 hover:bg-red-600',
  onConfirm: () => handleDelete()
});

// Render
<ConfirmModal
  isOpen={alertModal.isOpen}
  onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
  onConfirm={alertModal.onConfirm}
  title={alertModal.title}
  message={alertModal.message}
  confirmText={alertModal.confirmText}
  cancelText={alertModal.cancelText}
  confirmButtonClass={alertModal.confirmButtonClass}
/>
```

#### GlassModal (For Forms & Content)
```javascript
import GlassModal from '../ui/GlassModal';

<GlassModal
  isOpen={isOpen}
  onClose={onClose}
  title="Edit Profile"
  size="lg"
>
  {/* Form content */}
</GlassModal>
```

#### Toast (Only for Non-Critical Updates)
```javascript
import toast from 'react-hot-toast';

// ONLY use for background updates
toast.loading('Uploading...');
toast.success('Upload complete', { duration: 2000 });
```

## Before Creating New Code

### Checklist:
1. ✅ Search codebase for similar functionality
2. ✅ Check `client/src/components/` for reusable components
3. ✅ Check `client/src/utils/` for utility functions
4. ✅ Check `client/src/services/` for API/service logic
5. ✅ Review existing patterns in similar features
6. ✅ Ask: "Can I extend existing code instead of creating new?"

### Search Commands:
```bash
# Find component usage
grep -r "ComponentName" client/src/

# Find function usage
grep -r "functionName" client/src/

# Find similar patterns
grep -r "pattern" client/src/
```

## Code Reuse Benefits

1. **Consistency** - Same look and feel across the app
2. **Maintainability** - Fix bugs in one place
3. **Performance** - Shared code is optimized once
4. **Accessibility** - Reusable components have built-in a11y
5. **Development Speed** - Don't reinvent the wheel
6. **Testing** - Test once, use everywhere

## When to Create New Code

Create new code ONLY when:
- ✅ No existing solution fits the use case
- ✅ Existing solution cannot be extended
- ✅ New pattern is significantly different
- ✅ Creating a new reusable component for future use

## Context-Aware Reuse

### Page-Specific Adaptations
When reusing components, adapt them to the current context:

```javascript
// Reuse with context-specific props
<GlassModal
  isOpen={isOpen}
  onClose={onClose}
  title={isEditMode ? 'Edit Channel' : 'Create Channel'}
  size="lg"
>
  {/* Context-specific content */}
</GlassModal>
```

### Feature-Specific Extensions
Extend existing functionality rather than duplicating:

```javascript
// Extend existing utility
import { getAvatarUrl } from '../../utils/avatarUtils';

const getChannelAvatarUrl = (channel) => {
  return channel.customAvatar 
    ? getAvatarUrl(channel.customAvatar)
    : '/default-channel-avatar.png';
};
```

## Summary

**Golden Rule:** Before writing new code, search for existing solutions. Reuse and extend rather than recreate. This keeps the codebase maintainable, consistent, and efficient.
