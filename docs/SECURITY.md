# Security Guide - WebSocket Chat Application

Comprehensive security documentation and best practices.

## Table of Contents

1. [Security Overview](#security-overview)
2. [Authentication](#authentication)
3. [Authorization](#authorization)
4. [Data Protection](#data-protection)
5. [Input Validation](#input-validation)
6. [Rate Limiting](#rate-limiting)
7. [File Upload Security](#file-upload-security)
8. [WebSocket Security](#websocket-security)
9. [Database Security](#database-security)
10. [Deployment Security](#deployment-security)
11. [Security Checklist](#security-checklist)
12. [Incident Response](#incident-response)

---

## Security Overview

### Security Principles

1. **Defense in Depth**: Multiple layers of security
2. **Least Privilege**: Minimum necessary permissions
3. **Fail Secure**: Secure defaults, explicit permissions
4. **Security by Design**: Built-in from the start

### Threat Model

**Assets to Protect:**
- User credentials
- Personal information
- Private messages
- Uploaded files
- API endpoints

**Potential Threats:**
- Unauthorized access
- Data breaches
- SQL/NoSQL injection
- XSS attacks
- CSRF attacks
- DDoS attacks
- File upload exploits

---

## Authentication

### JWT Token Implementation

**Token Generation:**
```javascript
const jwt = require('jsonwebtoken');

function generateToken(user) {
  return jwt.sign(
    {
      id: user._id,
      email: user.email,
      role: user.role
    },
    process.env.JWT_SECRET,
    {
      expiresIn: '15m',
      issuer: 'websocket-chat',
      audience: 'api'
    }
  );
}
```

**Token Verification:**
```javascript
const authenticate = (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: 'websocket-chat',
      audience: 'api'
    });
    
    req.user = decoded;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    return res.status(401).json({ error: 'Invalid token' });
  }
};
```

### Password Security

**Hashing with bcrypt:**
```javascript
const bcrypt = require('bcryptjs');

// Hashing
const SALT_ROUNDS = 12;
const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

// Verification
const isValid = await bcrypt.compare(plainPassword, hashedPassword);
```

**Password Requirements:**
```javascript
const passwordSchema = {
  minLength: 8,
  maxLength: 128,
  requireUppercase: true,
  requireLowercase: true,
  requireNumber: true,
  requireSpecial: true
};

function validatePassword(password) {
  const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,128}$/;
  return regex.test(password);
}
```

### Two-Factor Authentication (2FA)

**Implementation:**
```javascript
const speakeasy = require('speakeasy');

// Generate secret
const secret = speakeasy.generateSecret({
  name: `WebSocket Chat (${user.email})`
});

// Store secret in user document
user.twoFactorSecret = secret.base32;
await user.save();

// Verify token
const verified = speakeasy.totp.verify({
  secret: user.twoFactorSecret,
  encoding: 'base32',
  token: userInputToken,
  window: 2
});
```

### Refresh Tokens

**Token Rotation:**
```javascript
async function refreshAccessToken(req, res) {
  const { refreshToken } = req.body;
  
  try {
    // Verify refresh token
    const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
    
    // Check if token is blacklisted
    const isBlacklisted = await redis.get(`blacklist:${refreshToken}`);
    if (isBlacklisted) {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }
    
    // Generate new tokens
    const user = await User.findById(decoded.id);
    const newAccessToken = generateToken(user);
    const newRefreshToken = generateRefreshToken(user);
    
    // Blacklist old refresh token
    await redis.setex(`blacklist:${refreshToken}`, 604800, '1');
    
    res.json({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken
    });
  } catch (error) {
    res.status(401).json({ error: 'Invalid refresh token' });
  }
}
```

---

## Authorization

### Role-Based Access Control (RBAC)

**Roles:**
```javascript
const ROLES = {
  USER: 'user',
  MODERATOR: 'moderator',
  ADMIN: 'admin'
};

const PERMISSIONS = {
  READ_MESSAGES: ['user', 'moderator', 'admin'],
  WRITE_MESSAGES: ['user', 'moderator', 'admin'],
  DELETE_ANY_MESSAGE: ['moderator', 'admin'],
  BAN_USER: ['moderator', 'admin'],
  MANAGE_SYSTEM: ['admin']
};
```

**Authorization Middleware:**
```javascript
function requireRole(roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    
    next();
  };
}

// Usage
router.delete('/messages/:id', 
  authenticate,
  requireRole(['moderator', 'admin']),
  messageController.delete
);
```

### Resource Ownership

**Check Ownership:**
```javascript
async function checkOwnership(req, res, next) {
  const resource = await Resource.findById(req.params.id);
  
  if (!resource) {
    return res.status(404).json({ error: 'Not found' });
  }
  
  if (resource.userId.toString() !== req.user.id) {
    return res.status(403).json({ error: 'Not authorized' });
  }
  
  req.resource = resource;
  next();
}
```

---

## Data Protection

### Encryption

**Data at Rest:**
```javascript
// Encrypt sensitive fields in MongoDB
const mongoose = require('mongoose');
const encrypt = require('mongoose-encryption');

const userSchema = new mongoose.Schema({
  email: String,
  sensitiveData: String
});

const encKey = process.env.ENCRYPTION_KEY;
const sigKey = process.env.SIGNING_KEY;

userSchema.plugin(encrypt, {
  encryptionKey: encKey,
  signingKey: sigKey,
  encryptedFields: ['sensitiveData']
});
```

**Data in Transit:**
```javascript
// HTTPS only
if (process.env.NODE_ENV === 'production') {
  app.use((req, res, next) => {
    if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
      next();
    } else {
      res.redirect(`https://${req.headers.host}${req.url}`);
    }
  });
}
```

### CORS Configuration

**Secure CORS:**
```javascript
const cors = require('cors');

const corsOptions = {
  origin: function (origin, callback) {
    const whitelist = process.env.ALLOWED_ORIGINS.split(',');
    
    if (!origin || whitelist.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86400 // 24 hours
};

app.use(cors(corsOptions));
```

### Security Headers

**Helmet.js Configuration:**
```javascript
const helmet = require('helmet');

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "wss:", "https:"],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"]
    }
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  },
  noSniff: true,
  xssFilter: true,
  referrerPolicy: { policy: 'same-origin' }
}));
```

---

## Input Validation

### Server-Side Validation

**Joi Schema:**
```javascript
const Joi = require('joi');

const messageSchema = Joi.object({
  content: Joi.string()
    .min(1)
    .max(5000)
    .required()
    .trim(),
  chatId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required(),
  attachments: Joi.array()
    .items(Joi.string().uri())
    .max(10)
});

function validateMessage(req, res, next) {
  const { error, value } = messageSchema.validate(req.body);
  
  if (error) {
    return res.status(400).json({ 
      error: error.details[0].message 
    });
  }
  
  req.validatedData = value;
  next();
}
```

### Sanitization

**XSS Prevention:**
```javascript
const xss = require('xss');

// Sanitize user input
function sanitizeInput(input) {
  return xss(input, {
    whiteList: {},        // No HTML allowed
    stripIgnoreTag: true,
    stripIgnoreTagBody: ['script', 'style']
  });
}

// Usage
const sanitizedContent = sanitizeInput(req.body.content);
```

**NoSQL Injection Prevention:**
```javascript
// Bad: Vulnerable to injection
const user = await User.findOne({ email: req.body.email });

// Good: Use schema validation
const email = Joi.string().email().validate(req.body.email).value;
const user = await User.findOne({ email });

// Or use mongoose-sanitize
const mongoSanitize = require('express-mongo-sanitize');
app.use(mongoSanitize());
```

---

## Rate Limiting

### API Rate Limiting

**Express Rate Limit:**
```javascript
const rateLimit = require('express-rate-limit');

// General API limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per window
  message: 'Too many requests, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      error: 'Too many requests',
      retryAfter: req.rateLimit.resetTime
    });
  }
});

// Strict limiter for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  skipSuccessfulRequests: true
});

// Message sending limiter
const messageLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60, // 60 messages per minute
  keyGenerator: (req) => req.user.id
});

app.use('/api', apiLimiter);
app.use('/api/auth', authLimiter);
app.use('/api/messages', messageLimiter);
```

### Redis-Based Rate Limiting

**Distributed Rate Limiting:**
```javascript
const Redis = require('ioredis');
const redis = new Redis(process.env.REDIS_URL);

async function checkRateLimit(userId, action, limit, window) {
  const key = `ratelimit:${userId}:${action}`;
  const current = await redis.incr(key);
  
  if (current === 1) {
    await redis.expire(key, window);
  }
  
  if (current > limit) {
    const ttl = await redis.ttl(key);
    throw new Error(`Rate limit exceeded. Try again in ${ttl} seconds`);
  }
  
  return current;
}

// Usage
try {
  await checkRateLimit(req.user.id, 'message', 60, 60);
  // Process message
} catch (error) {
  res.status(429).json({ error: error.message });
}
```

---

## File Upload Security

### File Validation

**Secure Upload Configuration:**
```javascript
const multer = require('multer');
const path = require('path');

const ALLOWED_TYPES = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/gif': ['.gif'],
  'video/mp4': ['.mp4'],
  'application/pdf': ['.pdf']
};

const MAX_SIZE = {
  image: 10 * 1024 * 1024,  // 10MB
  video: 100 * 1024 * 1024, // 100MB
  document: 25 * 1024 * 1024 // 25MB
};

const fileFilter = (req, file, cb) => {
  // Check MIME type
  if (!ALLOWED_TYPES[file.mimetype]) {
    return cb(new Error('Invalid file type'));
  }
  
  // Check extension
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_TYPES[file.mimetype].includes(ext)) {
    return cb(new Error('File extension mismatch'));
  }
  
  cb(null, true);
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
      // Sanitize filename
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      const ext = path.extname(file.originalname);
      cb(null, `file-${uniqueSuffix}${ext}`);
    }
  }),
  fileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB max
  }
});
```

### File Scanning

**Virus Scanning:**
```javascript
const ClamScan = require('clamscan');

const clamscan = await new ClamScan().init({
  clamdscan: {
    host: 'localhost',
    port: 3310
  }
});

async function scanFile(filePath) {
  const { isInfected, viruses } = await clamscan.isInfected(filePath);
  
  if (isInfected) {
    // Delete infected file
    fs.unlinkSync(filePath);
    throw new Error(`File infected with: ${viruses.join(', ')}`);
  }
}
```

---

## WebSocket Security

### Socket Authentication

**JWT-Based Socket Auth:**
```javascript
const io = new Server(server, {
  cors: corsOptions
});

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    
    if (!token) {
      return next(new Error('Authentication error'));
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    
    if (!user) {
      return next(new Error('User not found'));
    }
    
    socket.user = user;
    next();
  } catch (error) {
    next(new Error('Authentication error'));
  }
});
```

### Room Authorization

**Verify Room Access:**
```javascript
socket.on('join_chat', async ({ chatId }) => {
  try {
    const chat = await Chat.findById(chatId);
    
    // Verify user is participant
    if (!chat.participants.includes(socket.user._id)) {
      socket.emit('error', { message: 'Not authorized to join this chat' });
      return;
    }
    
    socket.join(`chat:${chatId}`);
  } catch (error) {
    socket.emit('error', { message: 'Failed to join chat' });
  }
});
```

---

## Database Security

### MongoDB Security

**Connection Security:**
```javascript
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  authSource: 'admin',
  ssl: true,
  sslValidate: true
});
```

**Query Parameterization:**
```javascript
// Prevent NoSQL injection
const user = await User.findOne({
  email: sanitizeInput(email)
});

// Use typed queries
const messages = await Message.find({
  chatId: mongoose.Types.ObjectId(chatId)
});
```

### Database Access Control

**User Roles:**
```javascript
// MongoDB user creation
db.createUser({
  user: "app_user",
  pwd: "strong_password",
  roles: [
    { role: "readWrite", db: "websocket_chat" }
  ]
});

// Read-only user for analytics
db.createUser({
  user: "analytics_user",
  pwd: "strong_password",
  roles: [
    { role: "read", db: "websocket_chat" }
  ]
});
```

---

## Deployment Security

### Environment Variables

**Secure Storage:**
```bash
# Never commit .env files
echo ".env" >> .gitignore

# Use secret management
# AWS Secrets Manager, Azure Key Vault, etc.

# Rotate secrets regularly
JWT_SECRET=$(openssl rand -base64 64)
```

### SSL/TLS Configuration

**Nginx SSL:**
```nginx
server {
    listen 443 ssl http2;
    server_name yourdomain.com;
    
    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;
    
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
}
```

### Firewall Configuration

**UFW Rules:**
```bash
# Allow only necessary ports
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw enable
```

---

## Security Checklist

### Pre-Deployment

- [ ] All secrets in environment variables
- [ ] HTTPS/SSL configured
- [ ] Security headers enabled
- [ ] Rate limiting implemented
- [ ] Input validation on all endpoints
- [ ] CORS properly configured
- [ ] File upload restrictions
- [ ] Database access controlled
- [ ] Error messages don't leak info
- [ ] Logging configured
- [ ] Monitoring set up

### Regular Maintenance

- [ ] Update dependencies weekly
- [ ] Run security audits (`npm audit`)
- [ ] Review access logs
- [ ] Rotate secrets quarterly
- [ ] Update SSL certificates
- [ ] Test backup restoration
- [ ] Review user permissions
- [ ] Check for suspicious activity

---

## Incident Response

### Security Incident Procedure

**1. Detection:**
- Monitor logs for anomalies
- Set up alerts for suspicious activity
- User reports

**2. Containment:**
```bash
# Immediately revoke compromised credentials
# Block suspicious IPs
sudo ufw deny from <suspicious-ip>

# Invalidate all sessions
redis-cli FLUSHDB
```

**3. Investigation:**
- Review logs
- Identify scope
- Document timeline

**4. Recovery:**
- Patch vulnerabilities
- Restore from backups if needed
- Reset compromised credentials

**5. Post-Incident:**
- Update security measures
- Notify affected users
- Document lessons learned

---

**Security is an ongoing process. Stay vigilant!** 🔒

For security issues, email: security@example.com
