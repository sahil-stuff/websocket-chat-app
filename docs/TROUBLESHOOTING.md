# Troubleshooting Guide - WebSocket Chat Application

Comprehensive troubleshooting guide for common issues and their solutions.

## Table of Contents

1. [Installation Issues](#installation-issues)
2. [Connection Problems](#connection-problems)
3. [Authentication Errors](#authentication-errors)
4. [Database Issues](#database-issues)
5. [WebSocket Problems](#websocket-problems)
6. [File Upload Errors](#file-upload-errors)
7. [Performance Issues](#performance-issues)
8. [Build & Deployment](#build--deployment)
9. [API Errors](#api-errors)
10. [Frontend Issues](#frontend-issues)

---

## Installation Issues

### npm install fails

**Error:** `npm ERR! code EACCES`

**Solution:**
```bash
# Fix npm permissions
sudo chown -R $USER:$USER ~/.npm
sudo chown -R $USER:$USER /usr/local/lib/node_modules

# Or use nvm (recommended)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 18
nvm use 18
```

**Error:** `ENOENT: no such file or directory`

**Solution:**
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and package-lock.json
rm -rf node_modules package-lock.json

# Reinstall
npm install
```

**Error:** `peer dependency errors`

**Solution:**
```bash
# Use legacy peer deps
npm install --legacy-peer-deps

# Or force install
npm install --force
```

### Python/node-gyp errors

**Error:** `gyp ERR! find Python`

**Solution:**
```bash
# Ubuntu/Debian
sudo apt install python3 build-essential

# macOS
xcode-select --install

# Windows
npm install --global windows-build-tools
```

---

## Connection Problems

### Cannot connect to MongoDB

**Error:** `MongoServerError: Authentication failed`

**Diagnosis:**
```bash
# Test connection
mongo "mongodb+srv://cluster.mongodb.net/test" --username youruser

# Check connection string format
mongodb+srv://username:password@cluster.mongodb.net/database?retryWrites=true&w=majority
```

**Solutions:**

1. **Wrong credentials:**
   ```bash
   # Update .env file
   MONGODB_URI=mongodb+srv://correct-user:correct-pass@cluster.mongodb.net/dbname
   ```

2. **IP not whitelisted:**
   - Go to MongoDB Atlas
   - Network Access → Add IP Address
   - Add `0.0.0.0/0` for development (not recommended for production)

3. **Connection string encoding:**
   ```javascript
   // If password contains special characters
   const password = encodeURIComponent('p@ssw0rd!');
   const uri = `mongodb+srv://user:${password}@cluster.mongodb.net/db`;
   ```

### Cannot connect to backend

**Error:** `Network Error` or `Failed to fetch`

**Diagnosis:**
```bash
# Check if backend is running
curl http://localhost:3000/health

# Check port
sudo lsof -i :3000

# Check logs
npm run dev
```

**Solutions:**

1. **Backend not running:**
   ```bash
   npm run dev
   ```

2. **Wrong API URL:**
   ```javascript
   // client/.env
   VITE_API_URL=http://localhost:3000
   VITE_SOCKET_URL=http://localhost:3000
   ```

3. **CORS error:**
   ```javascript
   // src/server.js
   const corsOptions = {
     origin: process.env.CLIENT_URL || 'http://localhost:5173',
     credentials: true
   };
   app.use(cors(corsOptions));
   ```

4. **Firewall blocking:**
   ```bash
   # Allow port 3000
   sudo ufw allow 3000/tcp
   ```

---

## Authentication Errors

### Login fails with "Invalid credentials"

**Diagnosis:**
```javascript
// Check user exists
db.users.findOne({ email: "user@example.com" })

// Check password hash
// Passwords are hashed with bcrypt
```

**Solutions:**

1. **User doesn't exist:**
   - Sign up first
   - Or use correct email

2. **Password incorrect:**
   - Use password reset
   - Check for typos

3. **Email not verified:**
   ```javascript
   // Temporarily disable email verification (dev only)
   // src/controllers/authController.js
   // Comment out email verification check
   ```

### JWT token invalid

**Error:** `JsonWebTokenError: invalid token`

**Solutions:**

1. **Token expired:**
   ```javascript
   // Refresh token
   const response = await fetch('/api/auth/refresh', {
     method: 'POST',
     headers: {
       'Content-Type': 'application/json'
     },
     body: JSON.stringify({ refreshToken })
   });
   ```

2. **Wrong JWT_SECRET:**
   ```bash
   # Ensure .env has correct secret
   JWT_SECRET=your-secret-key-minimum-32-characters
   
   # Restart server
   npm run dev
   ```

3. **Token malformed:**
   ```javascript
   // Clear local storage and log in again
   localStorage.clear();
   ```

### Session expired repeatedly

**Solutions:**

1. **Increase token expiration:**
   ```bash
   # .env
   JWT_EXPIRE=30d
   REFRESH_TOKEN_EXPIRE=90d
   ```

2. **Check system time:**
   ```bash
   # Sync time
   sudo timedatectl set-ntp true
   ```

---

## Database Issues

### Slow queries

**Diagnosis:**
```javascript
// Enable MongoDB profiling
db.setProfilingLevel(2)

// Check slow queries
db.system.profile.find({ millis: { $gt: 100 } }).sort({ ts: -1 }).limit(10)
```

**Solutions:**

1. **Create indexes:**
   ```javascript
   // Run in MongoDB shell
   db.users.createIndex({ email: 1 });
   db.users.createIndex({ handle: 1 });
   db.messages.createIndex({ chatId: 1, createdAt: -1 });
   db.chats.createIndex({ participants: 1 });
   db.stories.createIndex({ userId: 1, expiresAt: 1 });
   ```

2. **Optimize queries:**
   ```javascript
   // Before (slow)
   const messages = await Message.find({ chatId: id });
   
   // After (fast)
   const messages = await Message.find({ chatId: id })
     .select('content sender createdAt')
     .limit(50)
     .lean();
   ```

### Database connection pool exhausted

**Error:** `MongoServerError: connection pool exhausted`

**Solutions:**

1. **Increase pool size:**
   ```javascript
   // src/config/database.js
   mongoose.connect(uri, {
     maxPoolSize: 20,
     minPoolSize: 5
   });
   ```

2. **Close unused connections:**
   ```javascript
   // Always close connections in tests
   afterAll(async () => {
     await mongoose.connection.close();
   });
   ```

### Data not updating

**Diagnosis:**
```javascript
// Check update operation
const result = await User.updateOne(
  { _id: userId },
  { $set: { name: 'New Name' } }
);
console.log(result); // Check modifiedCount
```

**Solutions:**

1. **Document doesn't exist:**
   ```javascript
   // Check if document exists first
   const user = await User.findById(userId);
   if (!user) throw new Error('User not found');
   ```

2. **Validation error:**
   ```javascript
   // Check validation errors
   try {
     await user.save();
   } catch (error) {
     console.log(error.errors);
   }
   ```

---

## WebSocket Problems

### WebSocket connection fails

**Error:** `WebSocket connection to 'ws://localhost:3000' failed`

**Diagnosis:**
```javascript
// Check WebSocket endpoint
const socket = io('http://localhost:3000', {
  transports: ['websocket', 'polling']
});

socket.on('connect_error', (error) => {
  console.log('Connection error:', error);
});
```

**Solutions:**

1. **Server not running:**
   ```bash
   npm run dev
   ```

2. **Wrong socket URL:**
   ```javascript
   // client/src/config/api.js
   export const SOCKET_URL = process.env.VITE_SOCKET_URL || 'http://localhost:3000';
   ```

3. **CORS issue:**
   ```javascript
   // src/config/socket.js
   const io = new Server(server, {
     cors: {
       origin: process.env.CLIENT_URL,
       credentials: true
     }
   });
   ```

4. **Behind proxy/load balancer:**
   ```nginx
   # nginx.conf
   location /socket.io/ {
       proxy_pass http://localhost:3000;
       proxy_http_version 1.1;
       proxy_set_header Upgrade $http_upgrade;
       proxy_set_header Connection "upgrade";
   }
   ```

### Messages not received in real-time

**Diagnosis:**
```javascript
// Check socket events
socket.on('message', (data) => {
  console.log('Message received:', data);
});

// Verify emit
socket.emit('join_chat', { chatId: '123' });
```

**Solutions:**

1. **Not joined to room:**
   ```javascript
   // Ensure user joins chat room
   useEffect(() => {
     if (socket && chatId) {
       socket.emit('join_chat', { chatId });
     }
   }, [socket, chatId]);
   ```

2. **Socket disconnected:**
   ```javascript
   // Auto-reconnect
   socket.on('disconnect', () => {
     console.log('Disconnected, reconnecting...');
   });
   
   socket.on('connect', () => {
     console.log('Reconnected');
     // Rejoin rooms
     socket.emit('join_chat', { chatId });
   });
   ```

3. **Event name mismatch:**
   ```javascript
   // Backend emits 'new_message'
   socket.emit('new_message', data);
   
   // Frontend must listen to 'new_message', not 'message'
   socket.on('new_message', handleMessage);
   ```

### Memory leak with socket connections

**Diagnosis:**
```javascript
// Check active connections
console.log(io.sockets.sockets.size);
```

**Solutions:**

1. **Clean up listeners:**
   ```javascript
   useEffect(() => {
     socket.on('message', handleMessage);
     
     return () => {
       socket.off('message', handleMessage);
     };
   }, []);
   ```

2. **Disconnect on unmount:**
   ```javascript
   useEffect(() => {
     return () => {
       socket.disconnect();
     };
   }, []);
   ```

---

## File Upload Errors

### File upload fails

**Error:** `File too large` or `Invalid file type`

**Diagnosis:**
```bash
# Check request
curl -X POST http://localhost:3000/api/upload \
  -H "Authorization: Bearer token" \
  -F "file=@image.jpg"
```

**Solutions:**

1. **File too large:**
   ```javascript
   // src/middleware/upload.js
   const multer = require('multer');
   
   const upload = multer({
     limits: {
       fileSize: 10 * 1024 * 1024 // 10MB
     }
   });
   ```

2. **Invalid file type:**
   ```javascript
   // Add file filter
   const fileFilter = (req, file, cb) => {
     const allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
     if (allowedTypes.includes(file.mimetype)) {
       cb(null, true);
     } else {
       cb(new Error('Invalid file type'));
     }
   };
   ```

3. **Upload directory doesn't exist:**
   ```javascript
   // Create upload directory
   const fs = require('fs');
   const uploadDir = './uploads';
   if (!fs.existsSync(uploadDir)) {
     fs.mkdirSync(uploadDir, { recursive: true });
   }
   ```

### Uploaded files not accessible

**Solutions:**

1. **Serve static files:**
   ```javascript
   // src/server.js
   app.use('/uploads', express.static('uploads'));
   ```

2. **Fix file permissions:**
   ```bash
   chmod -R 755 uploads/
   ```

3. **Check file path:**
   ```javascript
   // Ensure correct URL
   const fileUrl = `${process.env.API_URL}/uploads/${filename}`;
   ```

---

## Performance Issues

### Slow API responses

**Diagnosis:**
```javascript
// Add response time logging
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.path} - ${duration}ms`);
  });
  next();
});
```

**Solutions:**

1. **Add database indexes:**
   ```javascript
   // See Database Issues → Slow queries
   ```

2. **Implement caching:**
   ```javascript
   const redis = require('redis');
   const client = redis.createClient();
   
   async function getCachedData(key) {
     const cached = await client.get(key);
     if (cached) return JSON.parse(cached);
     
     const data = await fetchFromDB();
     await client.setex(key, 3600, JSON.stringify(data));
     return data;
   }
   ```

3. **Optimize queries:**
   ```javascript
   // Use lean() for read-only queries
   const users = await User.find().lean();
   
   // Select only needed fields
   const users = await User.find().select('name email avatar');
   
   // Limit results
   const users = await User.find().limit(50);
   ```

4. **Enable compression:**
   ```javascript
   const compression = require('compression');
   app.use(compression());
   ```

### High memory usage

**Diagnosis:**
```bash
# Check memory usage
node --inspect index.js

# Or use PM2
pm2 monit
```

**Solutions:**

1. **Increase Node.js memory:**
   ```bash
   node --max-old-space-size=4096 index.js
   ```

2. **Fix memory leaks:**
   ```javascript
   // Remove event listeners
   socket.removeAllListeners();
   
   // Clear intervals/timeouts
   clearInterval(intervalId);
   clearTimeout(timeoutId);
   
   // Close connections
   await mongoose.connection.close();
   ```

3. **Use streaming for large files:**
   ```javascript
   const fs = require('fs');
   const stream = fs.createReadStream('large-file.json');
   stream.pipe(res);
   ```

---

## Build & Deployment

### Build fails

**Error:** `Cannot find module` or `Module not found`

**Solutions:**

1. **Install dependencies:**
   ```bash
   npm install
   
   # For frontend
   cd client && npm install
   ```

2. **Clear cache:**
   ```bash
   rm -rf node_modules package-lock.json
   npm cache clean --force
   npm install
   ```

3. **Check import paths:**
   ```javascript
   // Relative paths
   import Component from './Component';
   
   // Not
   import Component from 'Component';
   ```

### Production build errors

**Error:** `ReferenceError: process is not defined`

**Solutions:**

1. **Environment variables:**
   ```javascript
   // vite.config.js
   define: {
     'process.env': process.env
   }
   ```

2. **Build for production:**
   ```bash
   cd client
   NODE_ENV=production npm run build
   ```

### Deployment fails on Render

**Solutions:**

1. **Check build command:**
   ```yaml
   # render.yaml
   services:
     - type: web
       buildCommand: npm install && npm run build
       startCommand: npm start
   ```

2. **Environment variables:**
   - Set in Render dashboard
   - Don't commit secrets

3. **Node version:**
   ```json
   // package.json
   "engines": {
     "node": ">=18.0.0"
   }
   ```

---

## API Errors

### 401 Unauthorized

**Causes:**
- Missing or invalid token
- Token expired
- Wrong Authorization header

**Solutions:**

1. **Include token:**
   ```javascript
   fetch('/api/users', {
     headers: {
       'Authorization': `Bearer ${token}`
     }
   });
   ```

2. **Refresh token:**
   ```javascript
   if (error.status === 401) {
     const newToken = await refreshToken();
     // Retry request
   }
   ```

### 403 Forbidden

**Causes:**
- Insufficient permissions
- Trying to access other user's data

**Solutions:**

1. **Check ownership:**
   ```javascript
   // Only allow user to update their own profile
   if (user._id.toString() !== req.user.id) {
     return res.status(403).json({ error: 'Forbidden' });
   }
   ```

### 429 Too Many Requests

**Causes:**
- Rate limit exceeded

**Solutions:**

1. **Wait before retrying:**
   ```javascript
   if (error.status === 429) {
     const retryAfter = error.headers.get('Retry-After');
     await sleep(retryAfter * 1000);
     // Retry
   }
   ```

2. **Increase rate limits (dev only):**
   ```javascript
   // src/middleware/rateLimiter.js
   const limiter = rateLimit({
     windowMs: 15 * 60 * 1000,
     max: 1000 // Increase from 100
   });
   ```

### 500 Internal Server Error

**Diagnosis:**
```bash
# Check server logs
pm2 logs

# Or in development
npm run dev
```

**Solutions:**

1. **Check error logs:**
   - Read error message
   - Check stack trace
   - Identify failing code

2. **Add error handling:**
   ```javascript
   try {
     // Your code
   } catch (error) {
     console.error('Error:', error);
     res.status(500).json({ error: error.message });
   }
   ```

---

## Frontend Issues

### React component not rendering

**Diagnosis:**
```javascript
// Add debug logs
useEffect(() => {
  console.log('Component mounted');
  console.log('Props:', props);
  console.log('State:', state);
}, []);
```

**Solutions:**

1. **Check conditionals:**
   ```javascript
   // Ensure data exists before rendering
   {data && <Component data={data} />}
   ```

2. **Fix key props:**
   ```javascript
   // Use unique keys
   {items.map(item => (
     <div key={item.id}>{item.name}</div>
   ))}
   ```

### State not updating

**Solutions:**

1. **Use functional updates:**
   ```javascript
   // Instead of
   setCount(count + 1);
   
   // Use
   setCount(prev => prev + 1);
   ```

2. **Don't mutate state:**
   ```javascript
   // Wrong
   array.push(item);
   setArray(array);
   
   // Correct
   setArray([...array, item]);
   ```

### Infinite re-renders

**Causes:**
- Missing dependencies in useEffect
- Setting state in render

**Solutions:**

1. **Add dependencies:**
   ```javascript
   useEffect(() => {
     fetchData();
   }, [dependency]); // Add dependencies
   ```

2. **Don't set state in render:**
   ```javascript
   // Wrong
   function Component() {
     setCount(count + 1); // Causes infinite loop
   }
   
   // Correct
   function Component() {
     useEffect(() => {
       setCount(count + 1);
     }, []);
   }
   ```

### Styling not applied

**Solutions:**

1. **Import CSS:**
   ```javascript
   import './Component.css';
   ```

2. **Check Tailwind classes:**
   ```bash
   # Rebuild Tailwind
   npm run build
   ```

3. **Purge cache:**
   ```bash
   rm -rf node_modules/.vite
   npm run dev
   ```

---

## Getting More Help

### Enable Debug Logging

```bash
# Backend
DEBUG=* npm run dev

# Frontend
VITE_DEBUG=true npm run dev
```

### Check Service Status

```bash
# Check all services
docker-compose ps

# Check specific service
systemctl status nginx
systemctl status mongod
```

### Collect System Info

```bash
# System info
uname -a
node --version
npm --version
cat /etc/os-release

# App info
npm list
git log -1
```

### Report Issues

When reporting bugs, include:

1. **Error message** (full stack trace)
2. **Steps to reproduce**
3. **Expected behavior**
4. **Actual behavior**
5. **Environment:**
   - OS
   - Node version
   - Browser (for frontend)
6. **Logs** (server and browser console)
7. **Screenshots** (if applicable)

**Submit at:** https://github.com/yourusername/websocket-chat/issues

---

## Quick Reference

### Common Commands

```bash
# Development
npm run dev              # Start dev server
npm test                 # Run tests
npm run lint             # Check code quality

# Production
npm run build            # Build for production
npm start                # Start production server

# Database
mongosh                  # MongoDB shell
npm run migrate          # Run migrations
npm run seed             # Seed database

# PM2
pm2 start index.js       # Start app
pm2 logs                 # View logs
pm2 restart all          # Restart app
pm2 monit                # Monitor resources
```

### Environment Variables Checklist

```bash
✓ NODE_ENV=production
✓ PORT=3000
✓ MONGODB_URI=mongodb+srv://...
✓ JWT_SECRET=...
✓ CLIENT_URL=https://...
✓ SMTP_HOST, SMTP_USER, SMTP_PASS
✓ AWS_ACCESS_KEY (if using S3)
```

---

**Still stuck?** Contact support at support@example.com or join our [Discord community](https://discord.gg/example).
