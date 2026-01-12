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

// Security middleware
app.use(helmet()); // Set security headers
app.use(cors({
    origin: process.env.CORS_ORIGIN || '*',
    credentials: true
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
