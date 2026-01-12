# Architecture Documentation

Complete architectural overview of the WebSocket Chat Application.

## Table of Contents

1. [System Overview](#system-overview)
2. [Architecture Patterns](#architecture-patterns)
3. [Backend Architecture](#backend-architecture)
4. [Frontend Architecture](#frontend-architecture)
5. [Real-Time Communication](#real-time-communication)
6. [Data Flow](#data-flow)
7. [Security Architecture](#security-architecture)
8. [Scalability Strategy](#scalability-strategy)
9. [Deployment Architecture](#deployment-architecture)

---

## System Overview

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Client Layer                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Web App    │  │  Mobile Web  │  │   Future:    │      │
│  │   (React)    │  │   (React)    │  │  Native App  │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└────────────┬────────────────────────────────┬───────────────┘
             │                                │
             │  HTTPS/WSS                     │
             │                                │
┌────────────▼────────────────────────────────▼───────────────┐
│                     Load Balancer / CDN                      │
│                  (Nginx / Cloudflare)                        │
└────────────┬────────────────────────────────┬───────────────┘
             │                                │
             │                                │
┌────────────▼────────────────────────────────▼───────────────┐
│                    Application Layer                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Node.js    │  │   Node.js    │  │   Node.js    │      │
│  │   Server 1   │  │   Server 2   │  │   Server N   │      │
│  │  (Express +  │  │  (Express +  │  │  (Express +  │      │
│  │  Socket.IO)  │  │  Socket.IO)  │  │  Socket.IO)  │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└────────────┬────────────────────────────────┬───────────────┘
             │                                │
             │                                │
┌────────────▼────────────────────────────────▼───────────────┐
│                      Data Layer                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   MongoDB    │  │     Redis    │  │      S3      │      │
│  │  (Primary)   │  │   (Cache)    │  │   (Storage)  │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└──────────────────────────────────────────────────────────────┘
```

### Technology Stack

**Frontend:**
- React 18 (UI library)
- Redux Toolkit (state management)
- React Router (routing)
- Socket.IO Client (WebSocket)
- TailwindCSS (styling)
- Vite (build tool)

**Backend:**
- Node.js 18+ (runtime)
- Express.js (web framework)
- Socket.IO (WebSocket server)
- Mongoose (ODM)
- JWT (authentication)
- Multer (file uploads)

**Database & Storage:**
- MongoDB (primary database)
- Redis (caching, sessions)
- S3/Local (file storage)

**Infrastructure:**
- Nginx (reverse proxy)
- PM2 (process manager)
- Docker (containerization)
- Cloudflare (CDN/DNS)

---

## Architecture Patterns

### Overall Pattern: Microservices-Ready Monolith

The application follows a modular monolith pattern that can be split into microservices:

**Current State:** Monolithic application
**Future-Ready:** Services designed to be extracted

```javascript
// Service-oriented design
src/
├── services/
│   ├── authService.js       // Can become Auth Microservice
│   ├── messageService.js    // Can become Message Microservice
│   ├── userService.js       // Can become User Microservice
│   ├── storyService.js      // Can become Story Microservice
│   └── notificationService.js // Can become Notification Microservice
```

### Design Patterns Used

**1. MVC (Model-View-Controller)**
```
Request → Routes → Controller → Service → Model → Database
                     ↓
                  Response
```

**2. Repository Pattern**
```javascript
// Data access abstraction
class UserRepository {
  async findById(id) {
    return await User.findById(id);
  }
  
  async create(data) {
    return await User.create(data);
  }
}
```

**3. Service Layer Pattern**
```javascript
// Business logic separation
class MessageService {
  async sendMessage(senderId, receiverId, content) {
    // Validation
    // Business logic
    // Database operations
    // Notifications
  }
}
```

**4. Factory Pattern**
```javascript
// Platform-agnostic services
const StorageFactory = {
  create(platform) {
    switch(platform) {
      case 'aws': return new S3Storage();
      case 'azure': return new AzureStorage();
      default: return new LocalStorage();
    }
  }
};
```

**5. Observer Pattern**
```javascript
// Event-driven architecture
socket.on('message', handleMessage);
eventEmitter.on('user:online', notifyFollowers);
```

**6. Middleware Pattern**
```javascript
// Request processing pipeline
app.use(cors());
app.use(helmet());
app.use(authenticate);
app.use(authorize);
```

---

## Backend Architecture

### Layered Architecture

```
┌─────────────────────────────────────────┐
│          Presentation Layer             │
│    (Routes, Controllers, Middleware)    │
└───────────────┬─────────────────────────┘
                │
┌───────────────▼─────────────────────────┐
│          Business Logic Layer           │
│         (Services, Validators)          │
└───────────────┬─────────────────────────┘
                │
┌───────────────▼─────────────────────────┐
│          Data Access Layer              │
│        (Models, Repositories)           │
└───────────────┬─────────────────────────┘
                │
┌───────────────▼─────────────────────────┐
│           Database Layer                │
│           (MongoDB, Redis)              │
└─────────────────────────────────────────┘
```

### Request Lifecycle

```javascript
// 1. Request enters through route
router.post('/api/messages', 
  // 2. Middleware chain
  authenticate,      // Verify JWT
  validateMessage,   // Validate input
  rateLimit,         // Check rate limits
  
  // 3. Controller
  messageController.sendMessage
);

// 4. Controller delegates to service
async sendMessage(req, res) {
  const result = await messageService.send(req.body);
  res.json(result);
}

// 5. Service contains business logic
async send({ senderId, receiverId, content }) {
  // Validate users exist
  // Check permissions
  // Save to database
  // Send real-time notification
  // Return response
}

// 6. Model handles data
const message = await Message.create({
  sender: senderId,
  receiver: receiverId,
  content
});

// 7. Response sent back to client
```

### Folder Structure

```
src/
├── config/              # Configuration files
│   ├── database.js      # Database connection
│   ├── platform.js      # Platform abstraction
│   └── socket.js        # Socket.IO setup
│
├── controllers/         # Request handlers
│   ├── authController.js
│   ├── userController.js
│   ├── messageController.js
│   ├── chatController.js
│   └── storyController.js
│
├── models/             # Database schemas
│   ├── User.js
│   ├── Message.js
│   ├── Chat.js
│   └── Story.js
│
├── routes/             # API routes
│   ├── auth.routes.js
│   ├── user.routes.js
│   ├── message.routes.js
│   └── story.routes.js
│
├── services/           # Business logic
│   ├── authService.js
│   ├── messageService.js
│   ├── notificationService.js
│   └── uploadService.js
│
├── middleware/         # Express middleware
│   ├── auth.middleware.js
│   ├── error.middleware.js
│   ├── upload.middleware.js
│   └── rateLimiter.js
│
├── utils/             # Utility functions
│   ├── validators.js
│   ├── helpers.js
│   └── logger.js
│
└── server.js          # Application entry point
```

### Database Schema Design

**User Schema:**
```javascript
{
  _id: ObjectId,
  email: String (unique, indexed),
  handle: String (unique, indexed),
  password: String (hashed),
  name: String,
  avatar: String,
  bio: String,
  followers: [ObjectId] (indexed),
  following: [ObjectId] (indexed),
  createdAt: Date,
  updatedAt: Date
}
```

**Message Schema:**
```javascript
{
  _id: ObjectId,
  chatId: ObjectId (indexed),
  sender: ObjectId (indexed),
  content: String,
  type: String, // text, image, video, file
  fileUrl: String,
  readBy: [ObjectId],
  reactions: [{
    user: ObjectId,
    emoji: String
  }],
  createdAt: Date (indexed),
  updatedAt: Date
}

// Compound index for efficient queries
Index: { chatId: 1, createdAt: -1 }
```

**Chat Schema:**
```javascript
{
  _id: ObjectId,
  type: String, // 'direct' or 'group'
  participants: [ObjectId] (indexed),
  name: String,
  avatar: String,
  lastMessage: {
    content: String,
    sender: ObjectId,
    timestamp: Date
  },
  createdAt: Date,
  updatedAt: Date
}

// Index for finding user's chats
Index: { participants: 1, updatedAt: -1 }
```

**Story Schema:**
```javascript
{
  _id: ObjectId,
  userId: ObjectId (indexed),
  type: String, // text, image, video
  content: String,
  mediaUrl: String,
  backgroundColor: String,
  viewedBy: [ObjectId],
  expiresAt: Date (indexed, TTL),
  createdAt: Date
}

// TTL index for auto-deletion
Index: { expiresAt: 1 }, { expireAfterSeconds: 0 }
```

### API Design Principles

**RESTful Conventions:**
```javascript
// Resource-based URLs
GET    /api/users           // List users
GET    /api/users/:id       // Get user
POST   /api/users           // Create user
PUT    /api/users/:id       // Update user
DELETE /api/users/:id       // Delete user

// Nested resources
GET    /api/chats/:chatId/messages
POST   /api/chats/:chatId/messages
```

**Response Format:**
```javascript
// Success
{
  success: true,
  data: { ... },
  message: "Operation successful"
}

// Error
{
  success: false,
  error: "Error message",
  code: "ERROR_CODE"
}

// Pagination
{
  success: true,
  data: [...],
  pagination: {
    page: 1,
    limit: 20,
    total: 100,
    pages: 5
  }
}
```

---

## Frontend Architecture

### Component Architecture

```
client/src/
├── components/         # Reusable UI components
│   ├── common/        # Generic components
│   │   ├── Button.jsx
│   │   ├── Input.jsx
│   │   ├── Modal.jsx
│   │   └── Avatar.jsx
│   │
│   ├── chat/          # Chat-specific components
│   │   ├── ChatList.jsx
│   │   ├── ChatWindow.jsx
│   │   ├── MessageBubble.jsx
│   │   └── TypingIndicator.jsx
│   │
│   └── stories/       # Story components
│       ├── StoryViewer.jsx
│       ├── StoryCreator.jsx
│       └── StoryCard.jsx
│
├── features/          # Feature modules (Redux slices)
│   ├── auth/
│   │   ├── authSlice.js
│   │   ├── authThunks.js
│   │   └── authSelectors.js
│   │
│   ├── chat/
│   │   ├── chatSlice.js
│   │   └── chatThunks.js
│   │
│   └── stories/
│       └── storySlice.js
│
├── store/            # Redux store configuration
│   ├── index.js
│   └── middleware.js
│
├── hooks/            # Custom React hooks
│   ├── useAuth.js
│   ├── useSocket.js
│   ├── useDebounce.js
│   └── useInfiniteScroll.js
│
├── services/         # API client services
│   ├── api.js
│   ├── socket.js
│   └── upload.js
│
├── utils/           # Utility functions
│   ├── validators.js
│   ├── formatters.js
│   └── constants.js
│
└── App.jsx          # Root component
```

### State Management (Redux Toolkit)

**Store Structure:**
```javascript
{
  auth: {
    user: { ... },
    token: '...',
    isAuthenticated: true
  },
  chat: {
    chats: [...],
    activeChat: '...',
    messages: {...},
    typing: {...}
  },
  stories: {
    stories: [...],
    activeStory: null
  },
  users: {
    users: {...},
    searchResults: [...]
  },
  notifications: {
    unread: 5,
    items: [...]
  }
}
```

**Data Flow:**
```javascript
// 1. Component dispatches action
dispatch(sendMessage({ chatId, content }));

// 2. Thunk executes async logic
export const sendMessage = createAsyncThunk(
  'chat/sendMessage',
  async ({ chatId, content }) => {
    const response = await api.post('/messages', { chatId, content });
    return response.data;
  }
);

// 3. Slice updates state
extraReducers: {
  [sendMessage.fulfilled]: (state, action) => {
    state.messages[action.payload.chatId].push(action.payload.message);
  }
}

// 4. Component re-renders with new state
const messages = useSelector(state => state.chat.messages[chatId]);
```

### Component Patterns

**1. Container/Presentation Pattern**
```javascript
// Container (smart component)
function ChatWindowContainer() {
  const messages = useSelector(selectMessages);
  const dispatch = useDispatch();
  
  const handleSend = (content) => {
    dispatch(sendMessage({ chatId, content }));
  };
  
  return <ChatWindow messages={messages} onSend={handleSend} />;
}

// Presentation (dumb component)
function ChatWindow({ messages, onSend }) {
  return (
    <div>
      {messages.map(msg => <MessageBubble key={msg.id} message={msg} />)}
      <MessageInput onSend={onSend} />
    </div>
  );
}
```

**2. Compound Components**
```javascript
<Modal>
  <Modal.Header>Title</Modal.Header>
  <Modal.Body>Content</Modal.Body>
  <Modal.Footer>
    <Button>Cancel</Button>
    <Button primary>Confirm</Button>
  </Modal.Footer>
</Modal>
```

**3. Render Props**
```javascript
<InfiniteScroll
  loadMore={loadMoreMessages}
  hasMore={hasMore}
  render={(items) => (
    <MessageList messages={items} />
  )}
/>
```

**4. Custom Hooks**
```javascript
function useSocket() {
  const [socket, setSocket] = useState(null);
  const token = useSelector(state => state.auth.token);
  
  useEffect(() => {
    const newSocket = io(SOCKET_URL, {
      auth: { token }
    });
    setSocket(newSocket);
    
    return () => newSocket.disconnect();
  }, [token]);
  
  return socket;
}
```

---

## Real-Time Communication

### WebSocket Architecture

```
┌─────────────┐                           ┌─────────────┐
│   Client A  │                           │   Client B  │
└──────┬──────┘                           └──────┬──────┘
       │                                         │
       │ Connect + JWT                           │
       ├─────────────────┐                       │
       │                 │                       │
       │              ┌──▼─────────────────────┐ │
       │              │   Socket.IO Server     │ │
       │              │  (with Redis Adapter)  │ │
       │              └──┬─────────────────────┘ │
       │                 │                       │
       │ Emit 'join_chat'│                       │
       ├─────────────────►                       │
       │                 │                       │
       │                 ├─ Add to room         │
       │                 │                       │
       │                 │        Client B joins │
       │                 ◄───────────────────────┤
       │                 │                       │
       │ Emit 'message'  │                       │
       ├─────────────────►                       │
       │                 │                       │
       │                 ├─ Save to DB           │
       │                 ├─ Broadcast to room    │
       │                 │                       │
       │    'message'    │      'message'        │
       ◄─────────────────┼───────────────────────►
       │                 │                       │
```

### Socket.IO Events

**Client → Server:**
```javascript
// Authentication
socket.emit('authenticate', { token });

// Chat events
socket.emit('join_chat', { chatId });
socket.emit('leave_chat', { chatId });
socket.emit('typing', { chatId });
socket.emit('stop_typing', { chatId });

// Message events
socket.emit('send_message', { chatId, content });
socket.emit('message_read', { messageId });
socket.emit('message_reaction', { messageId, emoji });

// Presence
socket.emit('user_online');
socket.emit('user_offline');

// Calls
socket.emit('call_initiate', { userId, type });
socket.emit('call_answer', { callId });
socket.emit('call_reject', { callId });
socket.emit('call_end', { callId });
```

**Server → Client:**
```javascript
// Message events
socket.on('message', handleNewMessage);
socket.on('message_updated', handleMessageUpdate);
socket.on('message_deleted', handleMessageDelete);

// Typing indicators
socket.on('typing', handleTyping);
socket.on('stop_typing', handleStopTyping);

// Presence
socket.on('user_online', handleUserOnline);
socket.on('user_offline', handleUserOffline);

// Notifications
socket.on('notification', handleNotification);

// Calls
socket.on('incoming_call', handleIncomingCall);
socket.on('call_answered', handleCallAnswered);
socket.on('call_ended', handleCallEnded);
```

### Room Management

```javascript
// User joins chat room
socket.on('join_chat', async ({ chatId }) => {
  // Verify user has access
  const hasAccess = await verifyAccess(socket.user.id, chatId);
  if (!hasAccess) return;
  
  // Join room
  socket.join(`chat:${chatId}`);
  
  // Notify others
  socket.to(`chat:${chatId}`).emit('user_joined', {
    userId: socket.user.id,
    username: socket.user.name
  });
});

// Broadcasting to room
io.to(`chat:${chatId}`).emit('message', messageData);

// Broadcasting except sender
socket.to(`chat:${chatId}`).emit('typing', { userId });
```

### Scaling WebSockets

**Redis Adapter for Multi-Server:**
```javascript
const { Server } = require('socket.io');
const redisAdapter = require('@socket.io/redis-adapter');
const { createClient } = require('redis');

const io = new Server(server);

const pubClient = createClient({ url: process.env.REDIS_URL });
const subClient = pubClient.duplicate();

io.adapter(redisAdapter(pubClient, subClient));

// Now events broadcast across all servers
```

---

## Data Flow

### Message Sending Flow

```
1. User types message
   └─> React component state update
   
2. User clicks send
   └─> Dispatch Redux action
       └─> API call to POST /api/messages
           └─> Server validates & saves to DB
               └─> Server emits socket event
                   └─> All clients in room receive
                       └─> Redux state update
                           └─> Component re-renders
```

### Authentication Flow

```
1. User submits login
   └─> POST /api/auth/login
       └─> Server validates credentials
           └─> Generate JWT tokens
               ├─> Access token (15min)
               └─> Refresh token (7days)
           
2. Client stores tokens
   └─> localStorage.setItem('token', accessToken)
   └─> localStorage.setItem('refreshToken', refreshToken)
   
3. Subsequent requests
   └─> Include: Authorization: Bearer <accessToken>
       └─> Server verifies token
           ├─> Valid: Process request
           └─> Expired: Return 401
               └─> Client uses refresh token
                   └─> POST /api/auth/refresh
                       └─> Get new access token
```

### File Upload Flow

```
1. User selects file
   └─> Client validates (size, type)
       └─> Create FormData
           └─> POST /api/upload
               └─> Multer processes file
                   ├─> Local: Save to /uploads
                   └─> S3: Upload to bucket
               └─> Return file URL
                   └─> Create message with fileUrl
                       └─> Save to database
                           └─> Emit socket event
                               └─> Clients display file
```

---

## Security Architecture

### Authentication & Authorization

**JWT Token Structure:**
```javascript
{
  header: {
    alg: "HS256",
    typ: "JWT"
  },
  payload: {
    id: "user_id",
    email: "user@example.com",
    iat: 1234567890,
    exp: 1234568890
  },
  signature: "..."
}
```

**Authorization Levels:**
```javascript
// Middleware chain
router.post('/admin/users',
  authenticate,        // Verify JWT
  requireRole('admin'), // Check role
  controller.action
);
```

### Input Validation

```javascript
// Joi schema validation
const messageSchema = Joi.object({
  content: Joi.string().min(1).max(5000).required(),
  chatId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
});

// Express-validator
const validate = [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  }
];
```

### Rate Limiting

```javascript
// Different limits for different endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts
  message: 'Too many login attempts'
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100 // 100 requests
});

app.use('/api/auth', authLimiter);
app.use('/api', apiLimiter);
```

### Security Headers

```javascript
const helmet = require('helmet');

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
}));
```

---

## Scalability Strategy

### Horizontal Scaling

**Load Balancing:**
```nginx
upstream backend {
    least_conn;
    server app1:3000;
    server app2:3000;
    server app3:3000;
}

server {
    location / {
        proxy_pass http://backend;
    }
}
```

### Caching Strategy

**Multi-Level Caching:**
```
1. Client-side: React Query / Redux cache
2. CDN: Cloudflare for static assets
3. Application: Redis for frequent queries
4. Database: MongoDB query cache
```

**Redis Caching:**
```javascript
async function getUser(userId) {
  // Check cache first
  const cached = await redis.get(`user:${userId}`);
  if (cached) return JSON.parse(cached);
  
  // Query database
  const user = await User.findById(userId);
  
  // Cache for 1 hour
  await redis.setex(`user:${userId}`, 3600, JSON.stringify(user));
  
  return user;
}
```

### Database Optimization

**Indexing Strategy:**
```javascript
// Frequently queried fields
userSchema.index({ email: 1 });
userSchema.index({ handle: 1 });

// Compound indexes for complex queries
messageSchema.index({ chatId: 1, createdAt: -1 });
chatSchema.index({ participants: 1, updatedAt: -1 });

// Text search
userSchema.index({ name: 'text', bio: 'text' });
```

**Query Optimization:**
```javascript
// Bad: Loads all fields, creates mongoose documents
const messages = await Message.find({ chatId });

// Good: Selects specific fields, lean objects
const messages = await Message.find({ chatId })
  .select('content sender createdAt')
  .limit(50)
  .lean();
```

---

## Deployment Architecture

### Production Setup

```
                    Internet
                       │
                       ▼
                 Load Balancer
                  (nginx/ALB)
                       │
        ┌──────────────┼──────────────┐
        │              │              │
        ▼              ▼              ▼
    App Server 1   App Server 2   App Server 3
    (PM2 Cluster)  (PM2 Cluster)  (PM2 Cluster)
        │              │              │
        └──────────────┼──────────────┘
                       │
        ┌──────────────┼──────────────┐
        │              │              │
        ▼              ▼              ▼
    MongoDB       Redis Cache      S3 Storage
   (Replica Set)  (Sentinel)       (CDN)
```

### Monitoring & Observability

**Metrics to Track:**
- Response times
- Error rates
- Request throughput
- Active connections (WebSocket)
- Database query performance
- Memory/CPU usage
- Disk I/O

**Tools:**
- **PM2**: Process monitoring
- **Prometheus**: Metrics collection
- **Grafana**: Visualization
- **Sentry**: Error tracking
- **Morgan**: HTTP request logging

---

**For implementation details, see:**
- [Developer Guide](DEVELOPER_GUIDE.md)
- [API Documentation](API_DOCUMENTATION.md)
- [Deployment Guide](DEPLOYMENT_GUIDE.md)
