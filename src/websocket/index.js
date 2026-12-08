/**
 * WebSocket Server Setup
 * 
 * Socket.IO server configuration and initialization
 * Handles real-time communication for chat, calls, presence
 * 
 * @module websocket/index
 */

const socketIO = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const logger = require('../utils/logger');

// Import handlers
const chatHandlers = require('./chatHandlers');
const presenceHandlers = require('./presenceHandlers');
const callHandlers = require('./callHandlers');
const notificationHandlers = require('./notificationHandlers');
const voiceChannelHandlers = require('./voiceChannelHandlers');
const meetingHandlers = require('./meetingHandlers');
const groupHandlers = require('./groupHandlers');
const breakoutRoomHandlers = require('./breakoutRoomHandlers');
const whiteboardHandlers = require('./whiteboardHandlers');
const { registerWebRTCHandlers } = require('./webRTCSignaling');
const { registerSFUHandlers } = require('./sfuHandlers');

// Maps & Location-Based Services handlers
const locationHandlers = require('./locationHandlers');
const discoveryHandlers = require('./discoveryHandlers');
const businessHandlers = require('./businessHandlers');
const eventHandlers = require('./eventHandlers');
const geofenceHandlers = require('./geofenceHandlers');
const mapMarkerHandlers = require('./mapMarkerHandlers');

// Dating System handlers
const datingHandlers = require('./datingHandlers');

// Room Conventions & Security Guard (P1.01)
const { protectSocketRooms, ROOM_CONVENTIONS } = require('./roomConvention');

/**
 * Initialize WebSocket server
 */
function initializeWebSocket(server) {
    // CORS configuration - support multiple origins
    const allowedOrigins = [
        'http://localhost:5173',
        'http://localhost:3000',
        'http://localhost:4000',
        'http://localhost:8082',   // Expo web dev server
        'http://10.0.2.2:8082',    // Android emulator (Expo)
        'http://10.0.2.2:4000',    // Android emulator (direct socket connection)
        'http://10.0.2.2:*',       // Android emulator (any port)
        'https://websocket-chat-app-x7xr.onrender.com',
        'https://run.pinggy-free.link',
        'https://*.vercel.app',    // Allow all Vercel deployments
        process.env.CORS_ORIGIN,
        process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null
    ].filter(Boolean);

    const io = socketIO(server, {
        cors: {
            origin: function (origin, callback) {
                // Allow requests with no origin (e.g., mobile apps, curl)
                if (!origin) return callback(null, true);
                
                // In non-production mode, allow local/dev origins (never allow wildcard '*' in production)
                if (process.env.NODE_ENV !== 'production') {
                    return callback(null, true);
                }

                // Check against allowed origins
                const isAllowed = allowedOrigins.some(allowed => {
                    if (allowed.includes('*')) {
                        // Handle wildcard patterns like https://*.vercel.app
                        const regex = new RegExp('^' + allowed.replace(/\*/g, '.*') + '$');
                        return regex.test(origin);
                    }
                    return allowed === origin;
                });
                
                if (isAllowed) {
                    callback(null, true);
                } else {
                    logger.warn('WebSocket CORS rejected origin', { origin, allowedOrigins });
                    callback(new Error('Not allowed by CORS'), false);
                }
            },
            methods: ['GET', 'POST'],
            credentials: true
        },
        pingTimeout: 60000,
        pingInterval: 25000
    });

    // Make io globally available for services
    global.io = io;

    // Authentication middleware
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];

            logger.debug('WebSocket authentication attempt', {
                hasToken: !!token,
                socketId: socket.id
            });

            if (!token) {
                logger.warn('WebSocket authentication failed: No token provided', {
                    socketId: socket.id
                });
                return next(new Error('Authentication error: No token provided'));
            }

            // Verify token
            if (!process.env.JWT_SECRET) {
                logger.error('JWT_SECRET not configured');
                return next(new Error('Authentication failed'));
            }
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            logger.debug('WebSocket token decoded successfully', {
                userId: decoded.id,
                socketId: socket.id
            });

            // Get user
            const user = await User.findById(decoded.id).select('-password');

            if (!user) {
                logger.warn('WebSocket authentication failed: User not found', {
                    userId: decoded.id,
                    socketId: socket.id
                });
                return next(new Error('Authentication error: User not found'));
            }

            if (user.accountStatus === 'suspended' || user.accountStatus === 'deleted') {
                logger.warn('WebSocket authentication failed: Account suspended or deleted', {
                    userId: user._id,
                    socketId: socket.id,
                    accountStatus: user.accountStatus
                });
                return next(new Error('Authentication error: Account suspended or deleted'));
            }

            // Attach user to socket
            socket.userId = user._id.toString();
            socket.user = user;

            logger.info('WebSocket authentication successful', {
                userId: socket.userId,
                handle: user.handle,
                socketId: socket.id
            });
            next();
        } catch (error) {
            logger.error('WebSocket authentication error', {
                error: error.message,
                socketId: socket.id
            });
            next(new Error('Authentication error: Invalid token'));
        }
    });

    // Rate limiting for WebSocket events (distributed Redis + bounded in-memory fallback)
    const socketRateLimit = new Map(); // socketId → { count, resetTime, events }
    const userRateLimit = new Map(); // userId → { count, resetTime }
    const userActiveSockets = new Map(); // userId → Set<socketId>
    const WS_RATE_LIMIT = 100; // max events per second per socket
    const WS_USER_RATE_LIMIT = 300; // max aggregate events per second per user across instances/sockets
    const WS_RATE_WINDOW = 1000; // 1 second window

    let redisConfig = null;
    try {
        redisConfig = require('../config/redis');
    } catch {
        // Optional in test environments without Redis
    }

    async function checkDistributedUserLimit(uid, now) {
        try {
            if (redisConfig && typeof redisConfig.isRedisConnected === 'function' && redisConfig.isRedisConnected()) {
                const client = redisConfig.getRedisClient();
                if (client && typeof client.incr === 'function') {
                    const bucketKey = `ws:ratelimit:user:${uid}:${Math.floor(now / WS_RATE_WINDOW)}`;
                    const count = await client.incr(bucketKey);
                    if (count === 1 && typeof client.pExpire === 'function') {
                        await client.pExpire(bucketKey, WS_RATE_WINDOW * 2);
                    } else if (count === 1 && typeof client.expire === 'function') {
                        await client.expire(bucketKey, 2);
                    }
                    return count <= WS_USER_RATE_LIMIT;
                }
            }
        } catch {
            // Redis unavailable; synchronous in-memory userRateLimit already enforced above
        }
        return true;
    }

    // Per-event-type rate limits
    const EVENT_RATE_LIMITS = {
        'chat:typing': { max: 1, window: 2000 },
        'message:react': { max: 5, window: 1000 },
        'chat:message': { max: 10, window: 1000 },
        'message:read': { max: 10, window: 1000 },
        'message:delete': { max: 5, window: 1000 },
        'presence:heartbeat': { max: 1, window: 5000 },
    };

    // Connection handler
    io.on('connection', (socket) => {
        const roomName = `user:${socket.userId}`;
        if (socket.userId) {
            const uidStr = String(socket.userId);
            if (!userActiveSockets.has(uidStr)) {
                userActiveSockets.set(uidStr, new Set());
            }
            userActiveSockets.get(uidStr).add(socket.id);
        }
        logger.info('User connected via WebSocket', {
            userId: socket.userId,
            socketId: socket.id,
            handle: socket.user.handle
        });

        // WebSocket rate limiter middleware
        const originalOnEvent = socket.onevent;
        socket.onevent = function(packet) {
            const now = Date.now();
            let bucket = socketRateLimit.get(socket.id);
            if (!bucket || now > bucket.resetTime) {
                bucket = { count: 0, resetTime: now + WS_RATE_WINDOW, events: new Map() };
                socketRateLimit.set(socket.id, bucket);
            }
            bucket.count++;
            if (bucket.count > WS_RATE_LIMIT) {
                logger.warn('WebSocket rate limit exceeded', { userId: socket.userId, socketId: socket.id });
                return;
            }

            if (socket.userId) {
                const uid = String(socket.userId);
                let uBucket = userRateLimit.get(uid);
                if (!uBucket || now > uBucket.resetTime) {
                    uBucket = { count: 0, resetTime: now + WS_RATE_WINDOW };
                    userRateLimit.set(uid, uBucket);
                }
                uBucket.count++;
                if (uBucket.count > WS_USER_RATE_LIMIT) {
                    logger.warn('WebSocket per-user aggregate rate limit exceeded', { userId: uid, socketId: socket.id });
                    return;
                }
                // Asynchronous distributed Redis counter check when Redis is connected
                checkDistributedUserLimit(uid, now).then((allowed) => {
                    if (!allowed) {
                        logger.warn('Distributed WebSocket per-user rate limit exceeded', { userId: uid, socketId: socket.id });
                    }
                }).catch(() => {});
            }

            // Per-event-type rate limiting
            const eventName = packet.data && packet.data[0];
            const eventLimit = EVENT_RATE_LIMITS[eventName];
            if (eventLimit) {
                let eventBucket = bucket.events.get(eventName);
                if (!eventBucket || now > eventBucket.resetTime) {
                    eventBucket = { count: 0, resetTime: now + eventLimit.window };
                    bucket.events.set(eventName, eventBucket);
                }
                eventBucket.count++;
                if (eventBucket.count > eventLimit.max) {
                    logger.warn('Per-event rate limit exceeded', {
                        userId: socket.userId, socketId: socket.id, event: eventName
                    });
                    return;
                }
            }

            originalOnEvent.call(socket, packet);
        };

        // Enforce room security and boundary protection (P1.01)
        protectSocketRooms(socket);

        // Join authenticated user room (both by ObjectId and by handle) via convention
        const userRoom = ROOM_CONVENTIONS.user(socket.userId);
        socket.join(userRoom);
        if (socket.user?.handle) {
            socket.join(ROOM_CONVENTIONS.userHandle(socket.user.handle));
        }
        logger.info('User joined notification rooms', {
            userId: socket.userId,
            handle: socket.user?.handle,
            room: userRoom
        });

        // Initialize handlers
        chatHandlers(io, socket);
        presenceHandlers(io, socket);
        callHandlers(io, socket);
        notificationHandlers(io, socket);
        voiceChannelHandlers(io, socket);
        meetingHandlers(io, socket);
        groupHandlers(io, socket);
        breakoutRoomHandlers(io, socket);
        whiteboardHandlers(io, socket);
        registerWebRTCHandlers(io, socket);
        registerSFUHandlers(io, socket);
        
        // Maps & Location-Based Services handlers
        locationHandlers(io, socket);
        discoveryHandlers(io, socket);
        businessHandlers(io, socket);
        eventHandlers(io, socket);
        geofenceHandlers(io, socket);
        mapMarkerHandlers(io, socket);
        
        // Dating System handlers - initialize once
        if (!io.datingHandlersInitialized) {
            datingHandlers.initializeDatingHandlers(io);
            io.datingHandlersInitialized = true;
        }

        // Periodic token re-validation (every 15 minutes)
        const tokenCheckInterval = setInterval(() => {
            try {
                const token = socket.handshake.auth.token;
                if (!token) {
                    socket.emit('auth:token-expired');
                    clearInterval(tokenCheckInterval);
                    setTimeout(() => socket.disconnect(true), 5000);
                    return;
                }
                if (!process.env.JWT_SECRET) {
                    logger.error('JWT_SECRET not configured for token re-validation');
                    socket.emit('auth:token-expired');
                    clearInterval(tokenCheckInterval);
                    setTimeout(() => socket.disconnect(true), 5000);
                    return;
                }
                jwt.verify(token, process.env.JWT_SECRET);
            } catch (error) {
                logger.warn('Socket token expired', { userId: socket.userId, socketId: socket.id });
                socket.emit('auth:token-expired');
                clearInterval(tokenCheckInterval);
                setTimeout(() => socket.disconnect(true), 5000);
            }
        }, 15 * 60 * 1000);

        // Handle token refresh from client
        socket.on('auth:refresh', (data) => {
            try {
                if (!data || !data.token) {
                    socket.emit('auth:token-expired');
                    return;
                }
                if (!process.env.JWT_SECRET) {
                    logger.error('JWT_SECRET not configured for token refresh');
                    socket.emit('auth:token-expired');
                    socket.disconnect(true);
                    return;
                }
                const decoded = jwt.verify(data.token, process.env.JWT_SECRET);
                if (socket.userId && String(decoded.id) !== String(socket.userId)) {
                    logger.warn('Socket auth:refresh identity mismatch rejected', {
                        expectedUserId: socket.userId,
                        tokenUserId: decoded.id,
                        socketId: socket.id,
                    });
                    socket.emit('auth:token-expired');
                    socket.disconnect(true);
                    return;
                }
                socket.handshake.auth.token = data.token;
                socket.userId = decoded.id;
                logger.info('Socket token refreshed', { userId: decoded.id, socketId: socket.id });
                socket.emit('auth:refreshed');
            } catch (error) {
                logger.warn('Socket token refresh failed', { userId: socket.userId, socketId: socket.id });
                socket.emit('auth:token-expired');
                socket.disconnect(true);
            }
        });

        // Disconnect handler
        socket.on('disconnect', (reason) => {
            clearInterval(tokenCheckInterval);
            socketRateLimit.delete(socket.id);
            if (socket.userId) {
                const uidStr = String(socket.userId);
                const set = userActiveSockets.get(uidStr);
                if (set) {
                    set.delete(socket.id);
                    if (set.size === 0) {
                        userActiveSockets.delete(uidStr);
                        userRateLimit.delete(uidStr);
                    }
                }
            }
            logger.info('User disconnected from WebSocket', {
                userId: socket.userId,
                socketId: socket.id,
                reason
            });
        });

        // Error handler
        socket.on('error', (error) => {
            logger.error('Socket error', {
                userId: socket.userId,
                socketId: socket.id,
                error: error.message
            });
        });
    });

    return io;
}

module.exports = { initializeWebSocket };
