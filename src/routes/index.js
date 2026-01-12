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
    // API routes
    app.use('/api/auth', authRoutes);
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
}

module.exports = { registerRoutes };
