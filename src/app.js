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
const mongoSanitize = require('express-mongo-sanitize');
const { registerRoutes } = require('./routes');
const { errorHandler, notFound, apiLimiter } = require('./middleware');

// Create Express app
const app = express();

// CORS configuration - MUST be before helmet
const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:3000',
    'http://localhost:4000',
    'https://websocket-chat-app-x7xr.onrender.com',
    'https://run.pinggy-free.link',
    'https://*.vercel.app',
    process.env.CORS_ORIGIN,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null
].filter(Boolean);

app.use(cors({
    origin: function (origin, callback) {
        if (!origin) return callback(null, true);

        if (process.env.CORS_ORIGIN === '*') return callback(null, true);

        const isAllowed = allowedOrigins.some(allowed => {
            if (allowed === '*') return true;
            if (allowed.includes('*')) {
                const pattern = allowed.replace(/\*/g, '.*');
                return new RegExp(pattern).test(origin);
            }
            return allowed === origin;
        });

        if (isAllowed) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Security middleware - after CORS
app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginOpenerPolicy: { policy: 'unsafe-none' }
}));

app.use(mongoSanitize()); // Prevent NoSQL injection

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Apply global rate limiter
app.use('/api/', apiLimiter);

// Static files
app.use(express.static('public'));

// Register routes
registerRoutes(app);

// 404 handler
app.use(notFound);

// Global error handler
app.use(errorHandler);

module.exports = app;
