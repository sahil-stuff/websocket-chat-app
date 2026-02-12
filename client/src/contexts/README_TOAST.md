# Global Toast Notification System

## Overview
A beautiful, glassmorphism-styled toast notification system that works globally across the entire application.

## Setup (Already Done)
The `ToastProvider` is wrapped around the entire app in `App.jsx`, making toast notifications available everywhere.

## Usage

### Import the hook
```javascript
import { useToast } from '../contexts/ToastContext'
```

### Use in any component
```javascript
function MyComponent() {
  const toast = useToast()
  
  // Success notification
  toast.success('Operation completed successfully!')
  
  // Error notification
  toast.error('Something went wrong')
  
  // Warning notification
  toast.warning('Please be careful')
  
  // Info notification
  toast.info('Here is some information')
  
  // Custom duration (default is 4000ms)
  toast.success('Quick message', 2000)
  
  return <div>My Component</div>
}
```

## Toast Types

### Success (Green)
```javascript
toast.success('Friend request sent!')
```
- Green gradient background
- Check circle icon
- Auto-dismisses after 4 seconds

### Error (Red)
```javascript
toast.error('Failed to send request')
```
- Red gradient background
- Error icon
- Auto-dismisses after 4 seconds

### Warning (Yellow)
```javascript
toast.warning('Profile not loaded yet')
```
- Yellow gradient background
- Warning icon
- Auto-dismisses after 4 seconds

### Info (Blue)
```javascript
toast.info('New feature available')
```
- Blue gradient background
- Info icon
- Auto-dismisses after 4 seconds

## Features

✅ **Global Access** - Use anywhere in the app
✅ **Beautiful Design** - Glassmorphism with gradients
✅ **Auto-dismiss** - Configurable duration
✅ **Manual Close** - X button to dismiss
✅ **Stacking** - Multiple toasts stack nicely
✅ **Animations** - Smooth slide-in from right
✅ **Dark Mode** - Adapts to theme

## Replacing Alerts

### Before (Ugly)
```javascript
alert('✓ Friend request sent!')
alert('⚠️ Something went wrong')
```

### After (Beautiful)
```javascript
toast.success('Friend request sent!')
toast.error('Something went wrong')
```

## Examples

### API Success
```javascript
try {
  const response = await api.post('/friends/request', { to: handle })
  toast.success('Friend request sent successfully!')
} catch (error) {
  toast.error(error.message || 'Failed to send request')
}
```

### Form Validation
```javascript
if (!email) {
  toast.warning('Please enter your email')
  return
}
```

### Loading States
```javascript
toast.info('Loading your data...')
// ... load data
toast.success('Data loaded successfully!')
```

## Best Practices

1. **Use appropriate types** - success for positive actions, error for failures
2. **Keep messages short** - One line is best
3. **Be specific** - "Friend request sent" not just "Success"
4. **Don't overuse** - Only for important user feedback
5. **Replace all alerts** - Use toast instead of alert() everywhere

## Files

- `client/src/contexts/ToastContext.jsx` - Context provider
- `client/src/components/ui/Toast.jsx` - Toast component
- `client/src/index.css` - Animations

## Migration Guide

Replace all instances of:
- `alert()` → `toast.success()` or `toast.error()`
- `console.log()` for user feedback → `toast.info()`
- Custom modals for simple messages → `toast`

Keep `window.confirm()` for destructive actions (delete, unfriend, etc.)
