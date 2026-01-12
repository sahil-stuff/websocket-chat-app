# WebSocket Chat - React Frontend

Modern React frontend for the WebSocket Chat application built with Vite, Redux Toolkit, and Tailwind CSS.

## 🚀 Features

### ✅ Implemented
- **Authentication System**
  - Login & Registration
  - Protected routes
  - Persistent authentication
  - JWT token management

- **State Management**
  - Redux Toolkit for global state
  - Auth, Chat, Message, Story, User, Notification slices
  - Async thunks for API calls

- **Real-time Communication**
  - Socket.IO client integration
  - Real-time messaging
  - Presence tracking
  - Typing indicators
  - Push notifications

- **API Services**
  - Axios HTTP client
  - API interceptors
  - Automatic token injection
  - Error handling

- **UI/UX**
  - Tailwind CSS styling
  - Responsive design
  - Custom components
  - Loading states
  - Error handling

### 🚧 In Progress
- Chat interface
- Stories feature
- Profile pages
- Settings
- File uploads
- Media messages

## 📦 Tech Stack

- **React 18** - UI library
- **Vite** - Build tool & dev server
- **Redux Toolkit** - State management
- **React Router** - Client-side routing
- **Axios** - HTTP client
- **Socket.IO Client** - WebSocket client
- **Tailwind CSS** - Utility-first CSS
- **Date-fns** - Date manipulation

## 📁 Project Structure

```
client/
├── src/
│   ├── components/
│   │   └── layouts/
│   │       ├── MainLayout.jsx
│   │       └── AuthLayout.jsx
│   ├── pages/
│   │   ├── auth/
│   │   │   ├── Login.jsx
│   │   │   └── Register.jsx
│   │   ├── Home.jsx
│   │   ├── Chat.jsx
│   │   ├── Stories.jsx
│   │   ├── Profile.jsx
│   │   ├── Settings.jsx
│   │   └── NotFound.jsx
│   ├── store/
│   │   ├── index.js
│   │   └── slices/
│   │       ├── authSlice.js
│   │       ├── chatSlice.js
│   │       ├── messageSlice.js
│   │       ├── storySlice.js
│   │       ├── userSlice.js
│   │       └── notificationSlice.js
│   ├── services/
│   │   ├── api.js
│   │   ├── authService.js
│   │   ├── chatService.js
│   │   ├── messageService.js
│   │   └── socketService.js
│   ├── hooks/
│   ├── utils/
│   ├── assets/
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── index.html
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
└── package.json
```

## 🛠️ Development

### Prerequisites
- Node.js >= 18
- npm >= 9
- Backend server running on port 3000

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Environment Variables

Create a `.env` file:

```env
VITE_API_URL=http://localhost:3000/api
VITE_SOCKET_URL=http://localhost:3000
```

## 🎨 Styling

### Tailwind Configuration

Custom colors and utilities defined in `tailwind.config.js`:

- **Primary**: Blue shades for main actions
- **Secondary**: Purple shades for secondary elements
- **Custom Components**: `btn-primary`, `btn-secondary`, `input-field`, `card`, `chat-bubble`

### Custom CSS

Additional styles in `src/index.css`:
- Custom scrollbar
- Global fonts
- Base styles
- Component utilities

## 📡 API Integration

### HTTP Client (Axios)

Configured in `src/services/api.js`:
- Base URL configuration
- Request interceptor (JWT injection)
- Response interceptor (401 handling)
- Automatic token refresh

### WebSocket Client (Socket.IO)

Configured in `src/services/socketService.js`:
- Auto-connect on authentication
- Event listeners for real-time updates
- Chat, presence, call, notification events
- Automatic reconnection

## 🔒 Protected Routes

Routes wrapped with `ProtectedRoute` component:
- Checks authentication status
- Redirects to login if not authenticated
- Maintains intended destination

Public routes wrapped with `PublicRoute`:
- Redirects to home if authenticated
- Prevents duplicate login

## 🚀 Features Implementation Status

### Authentication ✅
- [x] Login page
- [x] Registration page
- [x] Protected routes
- [x] Token persistence
- [ ] Password reset
- [ ] Email verification

### Chat 🚧
- [ ] Chat list
- [ ] Chat interface
- [ ] Message input
- [ ] Real-time messages
- [ ] Typing indicators
- [ ] Read receipts
- [ ] File upload
- [ ] Emoji picker
- [ ] Message reactions

### Stories 🚧
- [ ] Story viewer
- [ ] Story creator
- [ ] Story carousel
- [ ] Story privacy controls
- [ ] Story analytics

### Profile 🚧
- [ ] User profile view
- [ ] Profile editing
- [ ] Avatar upload
- [ ] Follow/unfollow
- [ ] Block/unblock

### Settings 🚧
- [ ] Account settings
- [ ] Privacy settings
- [ ] Notification preferences
- [ ] Theme customization

### Calls 📋
- [ ] Voice call UI
- [ ] Video call UI
- [ ] WebRTC integration
- [ ] Call controls
- [ ] Screen sharing

### Communities 📋
- [ ] Community list
- [ ] Community chat
- [ ] Channels
- [ ] Roles & permissions

## 🎯 Roadmap

### Phase 1: Core Features (Current)
- [x] Project setup
- [x] Authentication
- [x] State management
- [x] API services
- [ ] Chat interface
- [ ] Real-time messaging

### Phase 2: Advanced Features
- [ ] Stories implementation
- [ ] Profile pages
- [ ] File uploads
- [ ] Media messages
- [ ] Search functionality

### Phase 3: Social Features
- [ ] Communities
- [ ] Groups
- [ ] User discovery
- [ ] Notifications

### Phase 4: Communication
- [ ] Voice calls
- [ ] Video calls
- [ ] Screen sharing
- [ ] Call history

### Phase 5: Polish
- [ ] Performance optimization
- [ ] PWA features
- [ ] Offline support
- [ ] E2E testing

## 📝 Code Conventions

### Component Structure
```jsx
import { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'

export default function ComponentName() {
  // Hooks
  const dispatch = useDispatch()
  const state = useSelector(...)
  const [localState, setLocalState] = useState()

  // Effects
  useEffect(() => {
    // Effect logic
  }, [])

  // Event handlers
  const handleEvent = () => {
    // Handler logic
  }

  // Render
  return (
    <div>
      {/* Component JSX */}
    </div>
  )
}
```

### State Management
- Use Redux for global state
- Use local state for UI state
- Use async thunks for API calls
- Keep slices focused and modular

### Styling
- Use Tailwind utility classes
- Create custom components in CSS
- Maintain consistent spacing
- Follow responsive design principles

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests with coverage
npm test -- --coverage
```

## 🚀 Deployment

```bash
# Build for production
npm run build

# Preview production build
npm run preview
```

Build output in `dist/` directory.

## 📄 License

ISC

## 🤝 Contributing

1. Create feature branch
2. Make changes
3. Test thoroughly
4. Submit pull request

---

**Status**: Frontend Foundation ✅ COMPLETE  
**Next**: Implement Chat Interface & Real-time Messaging
