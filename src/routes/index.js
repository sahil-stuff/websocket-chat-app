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
const location3DRoutes = require('./location3DRoutes');
const postRoutes = require('./post.routes');
const friendRoutes = require('./friend.routes');
const groupRoutes = require('./group.routes');
const vlogRoutes = require('./vlog.routes');
const dashboardRoutes = require('./dashboard.routes');
const callRoutes = require('./call.routes');
const uploadRoutes = require('./upload.routes');
const voiceChannelRoutes = require('./voiceChannel.routes');
const settingsRoutes = require('./settings.routes');
const notificationRoutes = require('./notification.routes');

// Maps & Location-Based Services routes
const discoveryRoutes = require('./discovery.routes');
const businessRoutes = require('./business.routes');
const eventRoutes = require('./event.routes');
const geofenceRoutes = require('./geofence.routes');
const analyticsRoutes = require('./analytics.routes');
const mapRoutes = require('./map.routes');

// Dating System routes (Dual-Profile Architecture)
const datingRoutes = require('./dating.routes');

// Meetings Engagement routes
const pollRoutes = require('./poll.routes');
const questionRoutes = require('./question.routes');

/**
 * Register all routes with Express app
 */
function registerRoutes(app) {
    // API routes - flat structure to match frontend expectations
    // Auth routes at /api/auth
    app.use('/api/auth', authRoutes);
    
    // Friend routes MUST come before user routes to avoid conflict with /:identifier
    app.use('/api/friends', friendRoutes);
    // ALSO mount friend routes at /api/users/friends for frontend compatibility
    app.use('/api/users/friends', friendRoutes);
    
    // Other routes with prefixes
    app.use('/api/users', userRoutes);
    app.use('/api/chats', chatRoutes);
    app.use('/api/messages', messageRoutes);
    app.use('/api/stories', storyRoutes);
    app.use('/api/communities', communityRoutes);
    app.use('/api/location', locationRoutes);
    app.use('/api/location3d', location3DRoutes);
    app.use('/api/posts', postRoutes);
    app.use('/api/groups', groupRoutes);
    app.use('/api/vlogs', vlogRoutes);
    app.use('/api/calls', callRoutes);
    app.use('/api/voice-channels', voiceChannelRoutes);
    // Meetings alias - professional meetings and webinars platform
    app.use('/api/meetings', voiceChannelRoutes);
    // Rooms alias - backward compatibility
    app.use('/api/rooms', voiceChannelRoutes);
    app.use('/api/settings', settingsRoutes);
    app.use('/api/notifications', notificationRoutes);
    app.use('/api/upload', uploadRoutes(app)); // Upload routes need app for multer configs
    
    // Maps & Location-Based Services routes
    app.use('/api/discovery', discoveryRoutes);
    // Preferences alias - mount at /api/preferences to match architecture spec
    app.use('/api/preferences', discoveryRoutes);
    app.use('/api/businesses', businessRoutes);
    app.use('/api/events', eventRoutes);
    app.use('/api/geofences', geofenceRoutes);
    app.use('/api/analytics', analyticsRoutes);
    app.use('/api/map', mapRoutes);
    
    // Dating System routes (Dual-Profile Architecture)
    app.use('/api/dating', datingRoutes);
    
    // Meetings Engagement routes (Polls & Q&A)
    app.use('/api', pollRoutes);
    app.use('/api', questionRoutes);
    
    // Dashboard routes - for home page stats
    app.use('/api', dashboardRoutes);
    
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
