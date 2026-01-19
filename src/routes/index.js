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
const postRoutes = require('./post.routes');
const friendRoutes = require('./friend.routes');
const groupRoutes = require('./group.routes');
const vlogRoutes = require('./vlog.routes');
const dashboardRoutes = require('./dashboard.routes');

/**
 * Register all routes with Express app
 */
function registerRoutes(app) {
    // API routes - flat structure to match frontend expectations
    // Auth routes at /api/auth
    app.use('/api/auth', authRoutes);
    
    // Other routes with prefixes
    app.use('/api/users', userRoutes);
    app.use('/api/chats', chatRoutes);
    app.use('/api/messages', messageRoutes);
    app.use('/api/stories', storyRoutes);
    app.use('/api/communities', communityRoutes);
    app.use('/api/location', locationRoutes);
    app.use('/api/posts', postRoutes);
    app.use('/api/friends', friendRoutes);
    app.use('/api/groups', groupRoutes);
    app.use('/api/vlogs', vlogRoutes);
    
    // Dashboard endpoints - for home page stats
    app.get('/api/online-users', require('../middleware').authenticate, require('../controllers/dashboardController').getOnlineUsers);
    app.get('/api/voice-channels', require('../middleware').authenticate, require('../controllers/dashboardController').getVoiceChannels);
    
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
