# 💬 WebSocket Chat Application

A real-time chat application built with Node.js, Express, Socket.IO, and MongoDB featuring voice/video calling, file sharing, and comprehensive user management.

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Node](https://img.shields.io/badge/node-%3E%3D14.0.0-brightgreen.svg)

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

### 📱 **Additional Features**
- **Chat list** - View all active conversations
- **Unread indicators** - See unread message counts
- **Last message preview** - Quick glance at recent messages
- **Search functionality** - Find specific chats
- **Settings page** - Customize app preferences
- **Voice channels** - Public voice rooms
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

### **Frontend**
- **HTML5** - Markup
- **CSS3** - Styling with gradients and animations
- **JavaScript (ES6+)** - Client-side logic
- **Socket.IO Client** - WebSocket client
- **WebRTC** - Peer-to-peer audio/video
- **Tailwind CSS** - Utility-first CSS framework
- **Font Awesome** - Icon library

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

2. **Install dependencies**
```bash
npm install
```

3. **Configure environment variables**
Create a `.env` file in the root directory:
```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_email_password
PORT=4000
```

4. **Start the server**
```bash
# Development mode with Cloudflare tunnel
npm run dev

# Production mode
npm start
```

5. **Access the application**
- Local: `http://localhost:4000`
- Tunnel: Check console for Cloudflare URL

---

## 📁 Project Structure

```
websocket_chat_app/
├── public/                        # Frontend files
│   ├── chat.html                 # Main chat interface
│   ├── chat.js                   # Chat functionality
│   ├── chat-list.html            # Conversation list
│   ├── video-call.html           # Video/voice call page
│   ├── video-call.js             # WebRTC logic
│   ├── incoming-call-handler.js  # Call notification handler
│   ├── notification-helper.js    # Notification utilities
│   ├── group-chat.html           # Group chat interface
│   ├── online-users.html         # Online users list
│   ├── profile.html              # User profile page
│   ├── settings.html             # Settings page
│   ├── voice-channels.html       # Voice rooms
│   ├── login.html                # Login page
│   ├── register.html             # Registration page
│   ├── reset-password.html       # Password reset
│   ├── style.css                 # Main styles
│   ├── theme.js                  # Dark mode toggle
│   └── uploads/                  # User uploaded files
├── index.js                       # Main server file
├── package.json                   # Dependencies
├── .env                          # Environment variables
└── README.md                     # This file
```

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

### **Environment Variables (Production)**
```env
MONGODB_URI=mongodb+srv://...
JWT_SECRET=your_production_secret
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
PORT=4000
NODE_ENV=production
```

---

## 📝 Usage Examples

### **Starting a Chat**
1. Login to your account
2. Click "Online Users" or "Chat List"
3. Select a user to chat with
4. Start typing and send messages

### **Making a Call**
1. Open chat with recipient
2. Click 📹 (video) or 🎤 (voice) button
3. Wait for recipient to accept
4. Call window opens automatically
5. Use controls to mute/unmute or end call

### **Sending Files**
1. Click 📎 attachment button
2. Select files from device
3. Preview selected files
4. Click send button
5. Files upload and appear in chat

### **Creating a Group**
1. Go to "Groups" page
2. Click "Create New Group"
3. Enter group name and description
4. Add members
5. Start chatting

---

## 🐛 Known Issues & Limitations

- WebRTC calls require HTTPS in production (use Cloudflare tunnel)
- File upload size limited to 10MB per file
- Voice messages require user interaction to unlock audio
- Browser notification permission required for call alerts
- Maximum 50 users per voice channel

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
