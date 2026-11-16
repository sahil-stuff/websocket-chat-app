/**
 * Express Application Setup
 * 
 * Main application configuration and middleware setup
 * 
 * @module app
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const mongoSanitize = require('express-mongo-sanitize');
const path = require('path');
const { registerRoutes } = require('./routes');
const { errorHandler, notFound, apiLimiter } = require('./middleware');

// Create Express app
const app = express();
app.set('trust proxy', 1);

// Enable HTTP response compression
app.use(compression());

// CORS - Allow configured origins
const corsOptions = {
    origin: function (origin, callback) {
        // Allow requests with no origin (mobile apps, curl, etc.)
        if (!origin) return callback(null, true);
        
        const allowedOrigins = [
            'http://localhost:5173',
            'http://localhost:5174',
            'http://localhost:3000',
            'http://localhost:4000',
            'http://localhost:8082',  // Expo web dev server
            'http://10.0.2.2:8082',   // Android emulator
            'https://websocket-chat-app-x7xr.onrender.com',
            'https://run.pinggy-free.link',
            process.env.CORS_ORIGIN,
            process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null
        ].filter(Boolean);
        
        // Check wildcard patterns
        const isAllowed = allowedOrigins.some(allowed => {
            if (allowed && allowed.includes('*')) {
                const regex = new RegExp('^' + allowed.replace(/\*/g, '.*') + '$');
                return regex.test(origin);
            }
            return allowed === origin;
        });
        
        if (isAllowed || process.env.NODE_ENV !== 'production' || process.env.CORS_ORIGIN === '*') {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'), false);
        }
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    credentials: true
};

app.use(cors(corsOptions));

// Security middleware - Enabled with WebRTC-compatible config
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            connectSrc: ["'self'", 'https:', 'wss:', 'blob:'],
            mediaSrc: ["'self'", 'blob:', 'data:'],
            imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
            scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            fontSrc: ["'self'", 'data:', 'https:'],
            frameSrc: ["'self'"],
            workerSrc: ["'self'", 'blob:']
        }
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
    crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" }
}));

app.use(mongoSanitize()); // Prevent NoSQL injection

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Apply global rate limiter
app.use('/api/', apiLimiter);

// Static files
app.use(express.static('public'));
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// Register routes
registerRoutes(app);

// 404 handler
app.use(notFound);

// Global error handler
app.use(errorHandler);

module.exports = app;
