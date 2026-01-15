/**
 * Routes Index
 * 
 * Central export and registration point for all routes
 * 
 * @module routes
 */

const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const chatRoutes = require('./chat.routes');
const messageRoutes = require('./message.routes');
const storyRoutes = require('./story.routes');
const communityRoutes = require('./community.routes');
const locationRoutes = require('./location');

/**
 * Register all routes with Express app
 */
function registerRoutes(app) {
    // API routes - flat structure to match frontend expectations
    // Auth routes at root level
    app.use('/api', authRoutes);
    
    // Other routes with prefixes
    app.use('/api/users', userRoutes);
    app.use('/api/chats', chatRoutes);
    app.use('/api/messages', messageRoutes);
    app.use('/api/stories', storyRoutes);
    app.use('/api/communities', communityRoutes);
    app.use('/api/location', locationRoutes);
    
    // Health check
    app.get('/health', (req, res) => {
        res.json({
            success: true,
            message: 'Server is running',
            timestamp: new Date().toISOString()
        });
    });
    
    // API info endpoint
    app.get('/api', (req, res) => {
        res.json({
            success: true,
            message: 'WebSocket Chat API',
            version: '1.0.0',
            endpoints: {
                auth: '/api/login, /api/register, /api/logout',
                users: '/api/users/*',
                chats: '/api/chats/*',
                messages: '/api/messages/*',
                stories: '/api/stories/*',
                communities: '/api/communities/*',
                location: '/api/location/*'
            }
        });
    });
}

module.exports = { registerRoutes };
