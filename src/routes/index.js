/**
 * Routes Index
 * 
 * Central export and registration point for all routes
 * 
 * @module routes
 */

const authRoutes = require('./auth.routes');
const onboardingRoutes = require('./onboarding.routes');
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
const mediaRoutes = require('./media.routes');
const voiceChannelRoutes = require('./voiceChannel.routes');
const meetingRoutes = require('./meeting.routes'); // Meetings (separate from voice channels)
const settingsRoutes = require('./settings.routes');
const notificationRoutes = require('./notification.routes');

// Maps & Location-Based Services routes
const discoveryRoutes = require('./discovery.routes');
const eventRoutes = require('./event.routes');
const unifiedMapRoutes = require('./unifiedMap.routes');
const geofenceRoutes = require('./geofence.routes');
const analyticsRoutes = require('./analytics.routes');
const mapRoutes = require('./map.routes');

// Map Services Integration (MapTiler, Foursquare, Yelp, OpenRouteService)
const routingRoutes = require('./routing.routes');
const placesRoutes = require('./places.routes');

// Dating System routes (Dual-Profile Architecture)
const datingRoutes = require('./dating.routes');

// Synergy routes
const synergyRoutes = require('./synergyRoutes');

// Meetings Engagement routes
const pollRoutes = require('./poll.routes');
const questionRoutes = require('./question.routes');

const express = require('express');
const { isRedisConnected } = require('../config/redis');

/**
 * Register all routes with Express app
 * Routes are mounted at both /api/ (backward compat) and /api/v1/ (versioned)
 */
function registerRoutes(app) {
    const v1Router = express.Router();
    
    // Health check endpoint on API router
    v1Router.get('/health', (req, res) => {
        res.json({
            success: true,
            message: 'Server is running',
            timestamp: new Date().toISOString(),
            redis: isRedisConnected()
        });
    });
    
    // Auth routes
    v1Router.use('/auth', authRoutes);
    v1Router.use('/onboarding', onboardingRoutes);
    
    // Friend routes MUST come before user routes to avoid conflict with /:identifier
    v1Router.use('/friends', friendRoutes);
    v1Router.use('/users/friends', friendRoutes);
    
    // Core routes
    v1Router.use('/users', userRoutes);
    v1Router.use('/chats', chatRoutes);
    v1Router.use('/messages', messageRoutes);
    v1Router.use('/stories', storyRoutes);
    v1Router.use('/communities', communityRoutes);
    v1Router.use('/location', locationRoutes);
    v1Router.use('/location3d', location3DRoutes);
    v1Router.use('/posts', postRoutes);
    v1Router.use('/groups', groupRoutes);
    v1Router.use('/vlogs', vlogRoutes);
    v1Router.use('/calls', callRoutes);
    v1Router.use('/voice-channels', voiceChannelRoutes); // Voice Channels (Discord-style)
    v1Router.use('/meetings', meetingRoutes); // Meetings (separate system)
    v1Router.use('/rooms', meetingRoutes); // Meetings alias
    v1Router.use('/settings', settingsRoutes);
    v1Router.use('/notifications', notificationRoutes);
    v1Router.use('/upload', uploadRoutes(app));
    v1Router.use('/media', mediaRoutes);
    
    // Maps & Location-Based Services routes
    v1Router.use('/discovery', discoveryRoutes);
    v1Router.use('/preferences', discoveryRoutes);
    v1Router.use('/businesses', require('./business.routes')(app));
    v1Router.use('/events', eventRoutes);
    v1Router.use('/geofences', geofenceRoutes);
    v1Router.use('/analytics', analyticsRoutes);
    v1Router.use('/map', mapRoutes); // Universal map data endpoint
    v1Router.use('/map', unifiedMapRoutes(app)); // Unified map services endpoint
    
    // Map Services Integration
    v1Router.use('/routing', routingRoutes);
    v1Router.use('/places', placesRoutes);
    
    // Dating System routes
    v1Router.use('/dating', datingRoutes);
    
    // Synergy routes
    v1Router.use('/synergy', synergyRoutes);
    
    // Meetings Engagement routes (Polls & Q&A)
    v1Router.use('/', pollRoutes);
    v1Router.use('/', questionRoutes);
    
    // Dashboard routes
    v1Router.use('/', dashboardRoutes);
    
    // Mount versioned routes at /api/v1
    app.use('/api/v1', v1Router);
    
    // Backward compatibility: mount same routes at /api
    app.use('/api', v1Router);
    
    // Health check
    app.get('/health', (req, res) => {
        res.json({
            success: true,
            message: 'Server is running',
            timestamp: new Date().toISOString(),
            redis: isRedisConnected()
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
