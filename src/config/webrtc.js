/**
 * WebRTC Configuration
 * 
 * STUN/TURN server configuration for NAT traversal
 * 
 * @module config/webrtc
 */

const logger = require('../utils/logger');

/**
 * Get ICE server configuration.
 * Uses environment variables for TURN credentials, falls back to free STUN servers.
 * 
 * @returns {Array} Array of ICE server objects
 */
function getIceServers() {
    const iceServers = [
        // Free Google STUN servers
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' }
    ];

    // Add TURN server if configured (required for symmetric NAT / firewalls)
    if (process.env.TURN_SERVER_URL) {
        iceServers.push({
            urls: process.env.TURN_SERVER_URL.split(',').map(u => u.trim()),
            username: process.env.TURN_USERNAME || '',
            credential: process.env.TURN_CREDENTIAL || ''
        });

        logger.info('TURN server configured', {
            urls: process.env.TURN_SERVER_URL
        });
    } else {
        logger.warn('No TURN server configured — calls may fail behind symmetric NAT. Set TURN_SERVER_URL, TURN_USERNAME, TURN_CREDENTIAL env vars.');
    }

    return iceServers;
}

/**
 * WebRTC configuration object
 */
const webrtcConfig = {
    iceServers: getIceServers(),
    iceTransportPolicy: process.env.ICE_TRANSPORT_POLICY || 'all', // 'all' or 'relay'
    iceCandidatePoolSize: 5
};

module.exports = {
    getIceServers,
    webrtcConfig
};
