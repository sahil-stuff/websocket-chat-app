# 💬 WebSocket Chat Application

A real-time chat application built with Node.js, Express, Socket.IO, React, and MongoDB featuring voice/video calling, file sharing, and comprehensive user management.

**✅ React Migration Complete!** Fully migrated to React for React Native compatibility.

![Version](https://img.shields.io/badge/version-2.0.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Node](https://img.shields.io/badge/node-%3E%3D14.0.0-brightgreen.svg)
![React](https://img.shields.io/badge/react-18.2.0-61dafb.svg)
![Migration](https://img.shields.io/badge/migration-complete-success.svg)

---

## 🚀 Features Overview

### 💬 **Real-Time Messaging**
- **Instant message delivery** using Socket.IO WebSocket connections
- **Typing indicators** - See when someone is typing
- **Message reactions** - React with emojis (❤️, 😂, 👍, 🙏, 🔥, etc.)
- **Reply to messages** - Quote and reply to specific messages
- **Message forwarding** - Forward messages to other chats or groups
- **Message deletion** - Delete for yourself or for everyone
- **Read receipts** - Double checkmark delivery status (✓✓)
- **Auto-scroll** - Automatically scrolls to new messages
- **Message timestamps** - See when each message was sent

### 📞 **Voice & Video Calling**
- **WebRTC-based calling** - High-quality peer-to-peer connections
- **Video calls** - Full-screen video conferencing with camera preview
- **Voice calls** - Audio-only calling option
- **Incoming call notifications** - Full-screen overlay with ringtone
- **Call acceptance flow** - Accept/Decline buttons with animations
- **Call controls**:
  - Mute/Unmute microphone
  - Turn camera on/off
  - End call button
  - Local video preview (picture-in-picture)
- **Missed call notifications** - System messages for missed calls
- **Call duration timer** - Track call length
- **Online/Offline detection** - Only call users who are online
- **Multi-page support** - Receive calls on any page

### 👥 **Group Chats**
- **Create groups** - Set name, description, and avatar
- **Group messaging** - Real-time messages to all members
- **Member management** - Add/remove members
- **Group info** - View group details and participants
- **Group icons** - Custom avatars for groups
- **Leave groups** - Users can leave groups voluntarily

### 📎 **File Sharing**
- **Multiple file types** - Images, videos, documents, audio files
- **File preview** - In-chat preview for images and videos
- **File download** - Download any attached file
- **Drag & drop** - Easy file upload interface
- **Multiple files** - Send multiple files at once
- **File size display** - See file sizes before download

### 🎤 **Voice Messages**
- **Record voice notes** - Long-press to record
- **Audio waveform** - Visual representation of audio
- **Playback controls** - Play/pause audio messages
- **Duration display** - See length of voice notes
- **Audio progress** - Visual progress bar during playback

### 🎨 **User Interface**
- **Modern design** - Clean, gradient-based UI
- **Responsive layout** - Works on mobile, tablet, and desktop
- **Dark mode support** - Eye-friendly dark theme
- **Custom avatars** - Profile pictures for users
- **Online status badges** - Real-time online/offline indicators
- **Toast notifications** - Non-intrusive status messages
- **Loading states** - Smooth loading indicators
- **Emoji support** - Full emoji picker integration

### 👤 **User Management**
- **User registration** - Create account with email verification
- **Login system** - Secure authentication
- **Profile management** - Update name, bio, and avatar
- **Security questions** - Account recovery mechanism
- **Password reset** - Email-based password recovery
- **Online users list** - See who's currently online
- **User search** - Find users by username
- **User blocking** - Block/unblock users with timestamps

### 🔒 **Security & Privacy**
- **Password hashing** - bcrypt encryption
- **JWT tokens** - Secure session management
- **Email verification** - Verify user email addresses
- **Security questions** - Additional account protection
- **Block users** - Prevent unwanted communication
- **Message privacy** - Delete messages for yourself only
- **Conversation clearing** - Clear chat history

### 🎙️ **Voice Channels** (NEW!)
- **Public voice rooms** - Create and join community voice channels
- **Real-time P2P audio** - WebRTC peer-to-peer voice chat with < 200ms latency
- **Screen sharing** - Share your screen with channel participants
- **Voice activity detection** - Visual indicators show who's speaking
- **Mute/unmute controls** - Keyboard shortcut (M key) for quick muting
- **Channel categories** - Gaming, Study, Music, Social, Work, Other
- **Channel discovery** - Browse channels by category and tags
- **Bookmarks** - Save your favorite channels for quick access
- **Moderation system**:
  - Role-based permissions (Owner, Moderator, Member)
  - Mute/unmute users
  - Kick users from channel
  - Ban/unban users permanently
  - Moderation logs for accountability
- **Channel settings** - Customize name, description, capacity (2-50 users)
- **Activity logging** - Track joins, leaves, and moderation actions
- **Friend notifications** - Get notified when friends join channels
- **Unique channel codes** - Share 6-character codes for easy joining
- **Invitation system** - Invite specific users to private channels
- **Glassmorphism UI** - Modern, beautiful card-based design

### 📱 **Additional Features**
- **Chat list** - View all active conversations
- **Unread indicators** - See unread message counts
- **Last message preview** - Quick glance at recent messages
- **Search functionality** - Find specific chats
- **Settings page** - Customize app preferences
- **Message context menu** - Right-click for options
- **Clear conversations** - Remove all messages from a chat
- **Delete chats** - Remove entire chat threads
- **Auto-reconnection** - Automatically reconnect on disconnect

---

## 🛠️ Technology Stack

### **Backend**
- **Node.js** - JavaScript runtime
- **Express.js** - Web application framework
- **Socket.IO** - Real-time bidirectional communication
- **MongoDB** - NoSQL database
- **Mongoose** - MongoDB object modeling
- **bcrypt** - Password hashing
- **jsonwebtoken** - JWT authentication
- **Multer** - File upload handling
- **Nodemailer** - Email sending
- **dotenv** - Environment configuration

### **Frontend** (✅ 100% React)
- **React 18.2** - Modern UI library with hooks
- **Redux Toolkit** - State management (8 slices)
- **React Router** - Client-side routing
- **Vite** - Fast build tool and dev server
- **Socket.IO Client** - WebSocket client
- **WebRTC** - Peer-to-peer audio/video (simple-peer)
- **Tailwind CSS** - Utility-first CSS framework with glassmorphism
- **Axios** - HTTP client for API calls
- **Framer Motion** - Animation library (optional)

### **React Native Ready** 🚀
- **Shared Business Logic** - 22 files in `/shared` directory
- **Platform-Agnostic Services** - API services work on any platform
- **Custom Hooks** - Reusable React hooks (5+)
- **Zero HTML Dependencies** - Pure React components

### **Infrastructure**
- **Cloudflare Tunnel** - Secure tunneling for local development
- **Render.com** - Cloud deployment platform
- **MongoDB Atlas** - Cloud database hosting

---

## 📦 Installation

### **Prerequisites**
- Node.js (v14 or higher)
- MongoDB (local or Atlas)
- npm or yarn

### **Setup Steps**

1. **Clone the repository**
```bash
git clone https://github.com/sahil-stuff/websocket_chat_app.git
cd websocket_chat_app
```

2. **Install backend dependencies**
```bash
npm install
```

3. **Install frontend dependencies**
```bash
cd client
npm install
cd ..
```

4. **Configure environment variables**
Create a `.env` file in the root directory:
```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_email_password
PORT=4000
```

5. **Start the application**
```bash
# Terminal 1: Start backend server
npm run dev

# Terminal 2: Start React frontend (in /client directory)
cd client
npm run dev
```

6. **Access the application**
- Frontend (React): `http://localhost:5173`
- Backend API: `http://localhost:4000`
- WebSocket: Connected automatically via proxy

---

## 📁 Project Structure

```
websocket_chat_app/
├── client/                      # React frontend (Vite)
│   ├── src/
│   │   ├── pages/              # 22 page components
│   │   │   ├── auth/           # Login, Register, PasswordReset
│   │   │   ├── chat/           # Chat, ChatList, GroupChat
│   │   │   ├── social/         # Profile, Friends, Stories, Vlogging
│   │   │   ├── community/      # Communities, Groups
│   │   │   └── advanced/       # Location, VideoCall, VoiceChannels
│   │   ├── components/         # 30+ reusable components
│   │   │   ├── common/         # Toast, Modal, LoadingSpinner, etc.
│   │   │   ├── chat/           # MessageBubble, VoiceRecorder, etc.
│   │   │   ├── stories/        # StoryViewer, StoryCreator, etc.
│   │   │   └── vlogs/          # VlogCard, VlogPlayer, etc.
│   │   ├── store/              # Redux state management
│   │   │   ├── slices/         # authSlice, chatSlice, etc. (8 slices)
│   │   │   └── store.js        # Redux store configuration
│   │   ├── services/           # 10+ API service modules
│   │   │   ├── api.js          # Axios configuration
│   │   │   ├── authService.js  # Authentication APIs
│   │   │   ├── chatService.js  # Chat APIs
│   │   │   ├── socketService.js # WebSocket connection
│   │   │   └── ...             # messageService, groupService, etc.
│   │   ├── hooks/              # Custom React hooks
│   │   ├── utils/              # Helper functions
│   │   ├── App.jsx             # Main app component
│   │   └── main.jsx            # Entry point
│   ├── package.json            # Frontend dependencies
│   └── vite.config.js          # Vite configuration
│
├── shared/                     # Platform-agnostic code (22 files)
│   ├── services/               # Shared API services
│   ├── hooks/                  # Shared custom hooks
│   ├── utils/                  # Shared utilities
│   └── constants/              # Shared constants
│
├── public/                     # Static assets
│   ├── uploads/                # User uploaded files
│   └── avatars/                # User avatars
│
├── models/                     # MongoDB schemas
├── routes/                     # Express API routes
├── middleware/                 # Express middleware
├── index.js                    # Main server file
├── package.json                # Backend dependencies
└── .env                       # Environment variables
```

### **Key React Features:**
- ✅ **Component-Based Architecture** - Modular, reusable components
- ✅ **State Management** - Redux Toolkit with 8 slices
- ✅ **Client-Side Routing** - React Router with protected routes
- ✅ **Real-Time Updates** - Socket.IO integration
- ✅ **WebRTC Integration** - Voice/video calling
- ✅ **React Native Ready** - Business logic in `/shared`
- ✅ **Modern Build** - Vite for fast development

---

## 🎯 Key Functionalities

### **Real-Time Communication Flow**

1. **User connects** → Socket connection established
2. **User registered as online** → Added to `onlineUsers` map
3. **Join chat room** → Socket joins specific chat ID room
4. **Send message** → Emitted to all users in room
5. **Receive message** → Display with real-time updates
6. **Typing indicator** → Broadcast to chat participants
7. **Disconnect** → Remove from `onlineUsers` map

### **Call Flow**

1. **User A clicks call button** → Emits `initiateCall` event
2. **Server finds User B's socket** → Looks up in `onlineUsers`
3. **User B receives `incomingCall`** → Full-screen overlay appears
4. **User B accepts/declines**:
   - **Accept** → Emits `acceptCall`, opens video-call.html
   - **Decline** → Emits `declineCall`, shows toast
5. **WebRTC connection** → Peer-to-peer audio/video stream
6. **Call controls** → Mute, camera toggle, end call

### **File Upload Flow**

1. **User selects files** → File picker or drag & drop
2. **Client uploads to `/api/upload`** → Multer processes files
3. **Server saves to `/public/uploads`** → Returns file paths
4. **Message created** → Includes attachment metadata
5. **Recipients receive message** → Display file preview/download link

---

## 🔧 API Endpoints

### **Authentication**
- `POST /api/register` - Create new user account
- `POST /api/login` - User login
- `POST /api/verify-email` - Verify email address
- `POST /api/reset-password` - Reset password

### **Users**
- `GET /api/users` - Get all users
- `GET /api/profile/:handle` - Get user profile
- `PUT /api/profile` - Update profile
- `GET /api/online-users` - Get online users list
- `POST /api/block` - Block a user
- `POST /api/unblock` - Unblock a user

### **Chats**
- `GET /api/chats/:handle` - Get user's chats
- `GET /api/messages/:chatId` - Get chat messages
- `POST /api/messages/:chatId` - Send message
- `POST /api/messages/:chatId/react` - React to message
- `POST /api/messages/:messageId/delete-for-me` - Delete message for self
- `POST /api/messages/:messageId/delete-for-all` - Delete for everyone
- `POST /api/chats/:chatId/clear` - Clear conversation

### **Groups**
- `POST /api/groups` - Create group
- `GET /api/groups/:handle` - Get user's groups
- `POST /api/groups/:groupId/message` - Send group message
- `POST /api/groups/:groupId/join` - Join group
- `POST /api/groups/:groupId/leave` - Leave group

### **Files**
- `POST /api/upload` - Upload files
- `GET /uploads/:filename` - Download file

### **Voice Channels**
- `POST /api/voice-channels` - Create voice channel
- `GET /api/voice-channels` - Get all active channels
- `GET /api/voice-channels/:id` - Get channel details
- `PUT /api/voice-channels/:id` - Update channel settings
- `DELETE /api/voice-channels/:id` - Delete channel
- `POST /api/voice-channels/:id/join` - Join channel
- `POST /api/voice-channels/:id/leave` - Leave channel
- `POST /api/voice-channels/join-by-code` - Join by unique code
- `POST /api/voice-channels/:id/invite` - Invite user to channel
- `POST /api/voice-channels/:id/bookmarks` - Bookmark channel
- `DELETE /api/voice-channels/:id/bookmarks` - Remove bookmark
- `GET /api/voice-channels/:id/activity` - Get activity log

### **Moderation**
- `POST /api/voice-channels/:id/moderate/mute` - Mute user
- `POST /api/voice-channels/:id/moderate/unmute` - Unmute user
- `POST /api/voice-channels/:id/moderate/kick` - Kick user
- `POST /api/voice-channels/:id/moderate/ban` - Ban user
- `POST /api/voice-channels/:id/moderate/unban` - Unban user
- `POST /api/voice-channels/:id/moderate/promote` - Promote to moderator
- `POST /api/voice-channels/:id/moderate/demote` - Demote to member
- `GET /api/voice-channels/:id/moderate/logs` - Get moderation logs

---

## 🔌 Socket.IO Events

### **Connection**
- `connect` - Socket connected
- `disconnect` - Socket disconnected
- `online` - Register user as online

### **Messaging**
- `chat` - Send/receive messages
- `typing` - User typing indicator
- `stopTyping` - Stop typing
- `messageReacted` - Message reaction
- `messageDeleted` - Message deleted

### **Calls**
- `initiateCall` - Start voice/video call
- `incomingCall` - Receive call notification
- `acceptCall` - Accept incoming call
- `declineCall` - Decline incoming call
- `callAccepted` - Call was accepted
- `callDeclined` - Call was declined
- `callMissed` - Call was missed
- `recipientOffline` - Recipient not available

### **Groups**
- `joinGroup` - Join group chat
- `groupMessage` - Group message
- `groupMessageReaction` - React to group message

### **Voice Channels**
- `voice:join` - Join voice channel
- `voice:leave` - Leave voice channel
- `voice:user-joined` - User joined channel
- `voice:user-left` - User left channel
- `voice:channel-created` - New channel created
- `voice:channel-updated` - Channel settings updated
- `voice:channel-deleted` - Channel deleted
- `voice:mute-status` - User mute status changed
- `voice:speaking-status` - User speaking status
- `voice:screen-share-status` - Screen share status

### **WebRTC Signaling**
- `webrtc:signal` - Exchange WebRTC signals (SDP/ICE)
- `webrtc:offer` - Send connection offer
- `webrtc:answer` - Send connection answer
- `webrtc:ice-candidate` - Exchange ICE candidates

---

## 🎨 UI Components

### **Call Interface Components**
1. **Voice Call Button** - Initiate voice call
2. **Video Call Button** - Initiate video call
3. **Incoming Call Overlay** - Full-screen notification
4. **Accept Button** - Green button with checkmark
5. **Decline Button** - Red button with X
6. **Call Window** - Video/audio call interface
7. **Mute Button** - Toggle microphone
8. **Camera Button** - Toggle video
9. **End Call Button** - Hang up call
10. **Local Video Preview** - Picture-in-picture
11. **Remote Video** - Full-screen participant view
12. **Call Timer** - Duration display

### **Chat Components**
1. **Message Bubble** - Sent/received messages
2. **Reaction Picker** - Emoji reactions
3. **Reply Preview** - Quoted messages
4. **File Attachments** - Images, videos, documents
5. **Voice Message** - Audio waveform player
6. **Typing Indicator** - "User is typing..."
7. **Online Status Badge** - Green/gray indicator
8. **Read Receipts** - Checkmarks (✓✓)
9. **Message Menu** - Context menu (⋮)
10. **Toast Notifications** - Status messages

---

## 🚀 Deployment

### **Render.com Deployment**

**Backend Deployment:**

1. **Push to GitHub**
```bash
git push origin main
```

2. **Connect to Render**
- Go to [render.com](https://render.com)
- Create new Web Service
- Connect GitHub repository

3. **Configure Build Settings**
- Build Command: `npm install`
- Start Command: `npm start`
- Environment Variables: Add from `.env`

4. **Deploy**
- Render will automatically build and deploy
- Access via provided URL

**Frontend Deployment (React):**

1. **Build React App**
```bash
cd client
npm run build
```

2. **Deploy to Vercel/Netlify**
```bash
# Using Vercel
npm i -g vercel
vercel --prod

# Or using Netlify
npm i -g netlify-cli
netlify deploy --prod --dir=client/dist
```

3. **Configure Environment**
- Set `VITE_API_URL` to your backend URL
- Enable SPA routing in hosting platform

### **Environment Variables (Production)**
```env
MONGODB_URI=mongodb+srv://...
JWT_SECRET=your_production_secret
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
PORT=4000
NODE_ENV=production
```

**React Frontend (.env in /client):**
```env
VITE_API_URL=https://your-backend-url.com
VITE_SOCKET_URL=https://your-backend-url.com
```

---

## 📝 Usage Examples

### **Development Workflow**

1. **Start Backend Server**
```bash
npm run dev
```

2. **Start React Frontend**
```bash
cd client
npm run dev
```

3. **Access Application**
- Open browser to `http://localhost:5173`
- Backend API runs on `http://localhost:4000`

### **Starting a Chat**
1. Register/Login to your account (React Login page)
2. Navigate to Chat List page
3. Click "New Chat" or select existing conversation
4. Start typing and send messages
5. Real-time updates via WebSocket

### **Making a Call**
1. Open chat with recipient
2. Click 📹 (video) or 🎤 (voice) button in chat header
3. Wait for recipient to accept
4. Call window opens automatically with WebRTC connection
5. Use controls to mute/unmute or end call

### **Sending Files**
1. Click 📎 attachment button in message input
2. Select files from device (drag & drop supported)
3. Preview selected files before sending
4. Click send button
5. Files upload to server and appear in chat

### **Creating a Group**
1. Navigate to Groups page from sidebar
2. Click "Create New Group" button
3. Fill in group name, description, and upload avatar
4. Add members from your friends list
5. Start group messaging immediately

### **Using Voice Channels**

**Creating a Channel:**
1. Navigate to Channels page
2. Click "Create Channel" button
3. Fill in details:
   - Name (required)
   - Description (optional)
   - Category (Gaming, Study, Music, etc.)
   - Max participants (2-50)
   - Privacy (Public/Private)
   - Tags (up to 5)
4. Click "Create" - Get unique 6-character code
5. Share code or invite friends directly

**Joining a Channel:**
- **Browse & Join**: Click "Join" on any channel card
- **Join by Code**: Enter 6-character code
- **Accept Invitation**: Click accept on invitation notification
- **Join Friend**: Click "Join" next to friend in online list

**Voice Chat Controls:**
- **Mute/Unmute**: Click mic button or press M key
- **Leave Channel**: Click "Leave" button or press Escape
- **Screen Share**: Click "Share Screen" button
- **Device Selection**: Choose microphone from settings

**Moderation (Owner/Moderator only):**
1. Right-click on participant
2. Select action:
   - Mute/Unmute user
   - Kick user (with reason)
   - Ban user (permanent)
   - Promote to Moderator (owner only)
3. Confirm action
4. View moderation logs in panel

### **React Component Usage**
```jsx
// Example: Using chat service in a component
import { useEffect, useState } from 'react';
import { chatService } from '../services/chatService';

function ChatList() {
  const [chats, setChats] = useState([]);
  
  useEffect(() => {
    const fetchChats = async () => {
      const data = await chatService.getUserChats();
      setChats(data);
    };
    fetchChats();
  }, []);
  
  return (
    <div>
      {chats.map(chat => (
        <ChatItem key={chat._id} chat={chat} />
      ))}
    </div>
  );
}
```

---

## � React Native Compatibility

This application is **100% ready** for React Native migration! 🎉

### **What's Ready:**
- ✅ **Shared Business Logic** - 22 files in `/shared` directory
- ✅ **Platform-Agnostic Services** - All API calls work on any platform
- ✅ **Custom Hooks** - 5+ reusable React hooks
- ✅ **Redux State Management** - Works identically in React Native
- ✅ **WebSocket Integration** - Socket.IO works on mobile
- ✅ **Zero HTML Dependencies** - Pure React components

### **Migration Path:**
1. Create React Native project with Expo or React Native CLI
2. Copy `/shared` directory to React Native project
3. Import services and hooks from `/shared`
4. Create platform-specific UI components (use React Native components instead of HTML)
5. Reuse all business logic, API calls, and state management

### **Estimated Time to Mobile:**
- **Basic App:** 2-3 weeks
- **Full Feature Parity:** 4-6 weeks

---

## 🐛 Known Issues & Limitations

- WebRTC calls require HTTPS in production (use Cloudflare tunnel)
- File upload size limited to 10MB per file
- Voice messages require user interaction to unlock audio
- Browser notification permission required for call alerts
- Voice channels support up to 50 users (configurable per channel)
- Voice channels use P2P mesh topology (best for < 10 users, consider SFU for larger channels)
- Screen sharing only works on desktop browsers (mobile users can view)
- Safari has limited WebRTC support (iOS 14.3+ required)
- Static HTML files removed (React-only from v2.0.0)

## 📚 Documentation

For detailed documentation, see:
- **Voice Channels Guide**: `docs/VOICE_CHANNELS_GUIDE.md` - Complete user guide
- **WebRTC Architecture**: `docs/WEBRTC_ARCHITECTURE.md` - Technical architecture
- **API Documentation**: `docs/API_DOCUMENTATION.md` - Complete API reference
- **Troubleshooting**: `docs/TROUBLESHOOTING.md` - Common issues and solutions

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License.

---

## 👨‍💻 Author

**Sahil**
- GitHub: [@sahil-stuff](https://github.com/sahil-stuff)
- Repository: [websocket_chat_app](https://github.com/sahil-stuff/websocket_chat_app)

---

## 📞 Support

For support, please open an issue in the GitHub repository or contact the maintainers.

---

## 🎉 Acknowledgments

- Socket.IO for real-time communication
- WebRTC for peer-to-peer calling
- MongoDB for data storage
- Cloudflare for tunneling services
- Render.com for hosting

---

**Made with ❤️ using Node.js and Socket.IO**
