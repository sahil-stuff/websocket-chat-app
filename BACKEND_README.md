# WebSocket Chat Application - Backend API

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your configuration

# Start development server
npm run dev

# Run tests
npm test

# Run specific test suites
npm run test:models
npm run test:controllers
```

## 📁 Project Structure

```
src/
├── models/              # Mongoose models
│   ├── User.js         # User authentication & profiles
│   ├── Story.js        # 24h temporary stories
│   ├── Chat.js         # Individual & group chats
│   ├── Message.js      # Messages with reactions & attachments
│   ├── Community.js    # Large communities
│   ├── Post.js         # Community posts
│   ├── Location.js     # Location sharing & tracking
│   ├── Notification.js # Multi-channel notifications
│   ├── CallLog.js      # Voice/video call history
│   └── index.js        # Central model export
│
├── controllers/         # Request handlers
│   ├── authController.js
│   ├── userController.js
│   ├── chatController.js
│   ├── messageController.js
│   ├── storyController.js
│   └── index.js
│
├── routes/              # API routes
│   ├── auth.routes.js
│   ├── user.routes.js
│   ├── chat.routes.js
│   ├── message.routes.js
│   ├── story.routes.js
│   └── index.js
│
├── middleware/          # Custom middleware
│   ├── auth.js         # JWT authentication
│   ├── validate.js     # Request validation
│   ├── errorHandler.js # Error handling
│   ├── rateLimiter.js  # Rate limiting
│   └── index.js
│
├── tests/               # Test suites
│   ├── models/         # Model tests
│   └── controllers/    # Controller tests
│
├── app.js              # Express app setup
└── server.js           # Server entry point
```

## 🔌 API Endpoints

### Authentication (`/api/auth`)
- `POST /register` - Register new user
- `POST /login` - Login user
- `POST /logout` - Logout user
- `POST /refresh` - Refresh access token
- `POST /password/reset-request` - Request password reset
- `POST /password/reset` - Reset password with token
- `POST /password/change` - Change password (authenticated)
- `GET /verify/:token` - Verify email address
- `POST /verify/resend` - Resend verification email
- `GET /me` - Get current user

### Users (`/api/users`)
- `GET /search` - Search users
- `GET /:identifier` - Get user profile
- `PATCH /profile` - Update own profile
- `PATCH /settings` - Update user settings
- `POST /:userId/follow` - Follow user
- `DELETE /:userId/follow` - Unfollow user
- `GET /:userId/followers` - Get user followers
- `GET /:userId/following` - Get users followed by user
- `POST /:userId/block` - Block user
- `DELETE /:userId/block` - Unblock user
- `GET /:userId/stats` - Get user statistics
- `POST /deactivate` - Deactivate account
- `DELETE /account` - Delete account

### Chats (`/api/chats`)
- `GET /` - Get user's chats
- `GET /search` - Search chats
- `GET /unread/count` - Get unread message count
- `POST /individual` - Create/get individual chat
- `POST /group` - Create group chat
- `GET /:chatId` - Get chat by ID
- `PATCH /:chatId` - Update chat
- `POST /:chatId/participants` - Add participants
- `DELETE /:chatId/participants/:userId` - Remove participant
- `POST /:chatId/mute` - Mute chat
- `DELETE /:chatId/mute` - Unmute chat
- `POST /:chatId/archive` - Archive/unarchive chat
- `POST /:chatId/read` - Mark chat as read
- `DELETE /:chatId` - Delete chat

### Messages (`/api/messages`)
- `GET /starred` - Get starred messages
- `GET /:chatId` - Get chat messages
- `GET /:chatId/search` - Search messages
- `GET /:chatId/media` - Get media messages
- `POST /` - Send message
- `PATCH /:messageId` - Edit message
- `DELETE /:messageId` - Delete message
- `POST /:messageId/react` - React to message
- `DELETE /:messageId/react` - Remove reaction
- `POST /:messageId/read` - Mark message as read
- `POST /:messageId/pin` - Pin message
- `DELETE /:messageId/pin` - Unpin message
- `POST /:messageId/star` - Star message

### Stories (`/api/stories`)
- `GET /` - Get active stories
- `GET /friends` - Get friends' stories
- `GET /user/:userId` - Get user's stories
- `POST /` - Create story
- `GET /:storyId` - Get story by ID
- `POST /:storyId/like` - Like story
- `DELETE /:storyId/like` - Unlike story
- `POST /:storyId/reply` - Reply to story
- `POST /:storyId/share` - Share story
- `POST /:storyId/archive` - Archive story
- `DELETE /:storyId` - Delete story
- `GET /:storyId/views` - Get story views
- `GET /:storyId/stats` - Get story statistics

## 🔒 Security Features

### Authentication
- JWT-based authentication with refresh tokens
- Password hashing with bcrypt (10 rounds)
- Email verification required
- Account status validation (suspended/deleted)

### Rate Limiting
- **API**: 100 requests per 15 minutes
- **Auth**: 5 attempts per 15 minutes (login/register)
- **Messages**: 30 messages per minute
- **Stories**: 5 stories per minute

### Input Validation
- Request validation using express-validator
- MongoDB injection prevention with express-mongo-sanitize
- Helmet for security headers
- CORS configuration

### Error Handling
- Centralized error handler
- Mongoose error translation
- JWT error handling
- Development vs production error details

## 🧪 Testing

Tests use Jest with MongoDB Memory Server for isolated testing.

```bash
# Run all tests with coverage
npm test

# Watch mode for development
npm run test:watch

# Test specific layers
npm run test:models
npm run test:controllers
```

### Test Coverage
- **User Model**: 105/105 tests passing (100%)
- **Story Model**: 28/33 tests passing (85%)
- Target: 80% code coverage across all modules

## 🗃️ Database Models

### User
- Authentication (email/password)
- Profile (avatar, bio, location)
- Social features (followers, following, blocking)
- Privacy settings
- Account status tracking

### Story
- 24-hour TTL (auto-deletion)
- Media support (image/video/text)
- Privacy controls (public/friends/close friends)
- Engagement tracking (views, likes, replies)

### Chat
- Individual and group chats
- Participant management
- Permissions (admin/moderator)
- Muting and archiving

### Message
- Multiple types (text, image, video, audio, file, location)
- Reactions and replies
- Read receipts
- Edit/delete with timestamps
- Pin and star functionality

### Community
- Large groups with channels
- Role-based permissions
- Moderation features
- Join requests

### Post
- Community posts
- Media attachments
- Comments and reactions
- Moderation status

### Location
- Live location sharing
- Location history
- Geofencing support

### Notification
- Multi-channel (push, email, SMS)
- Notification grouping
- Priority levels
- Delivery tracking

### CallLog
- Voice and video call history
- Participant tracking
- Quality metrics
- Recording metadata

## 📦 Dependencies

### Core
- **express**: Web framework
- **mongoose**: MongoDB ODM
- **bcrypt**: Password hashing
- **jsonwebtoken**: JWT tokens
- **dotenv**: Environment configuration

### Security
- **helmet**: Security headers
- **cors**: CORS handling
- **express-mongo-sanitize**: NoSQL injection prevention
- **express-rate-limit**: Rate limiting
- **express-validator**: Request validation

### Development
- **nodemon**: Development server
- **jest**: Testing framework
- **mongodb-memory-server**: In-memory MongoDB for tests
- **supertest**: HTTP assertion testing

## 🌐 Environment Variables

Required environment variables (see `.env.example`):

```bash
# Server
PORT=3000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/websocket-chat

# Authentication
JWT_SECRET=your-secret-key
JWT_REFRESH_SECRET=your-refresh-secret
JWT_EXPIRES_IN=7d

# CORS
CORS_ORIGIN=http://localhost:5173

# Email
SENDGRID_API_KEY=your-sendgrid-key
FROM_EMAIL=noreply@yourdomain.com
```

## 🚧 Development Status

### ✅ Completed
- All 10 Mongoose models (~5,900 lines)
- 5 Core controllers (~2,580 lines)
- Authentication & authorization middleware
- Request validation
- Error handling
- Rate limiting
- 6 Route files with all endpoints
- Testing infrastructure
- Server setup

### 🔄 In Progress
- WebSocket/Socket.IO integration
- Service layer implementation
- Complete test coverage
- Frontend React application

### 📋 Pending
- File upload service
- Email notification service
- Search service
- Analytics service
- WebRTC signaling for calls
- Deployment configuration

## 📝 License

ISC
