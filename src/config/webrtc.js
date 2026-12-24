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
let cachedMeteredIce = null;
let cachedMeteredExpiresAt = 0;

function getIceServers() {
    const iceServers = [
        // Free Google STUN servers
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' }
    ];

    // Add TURN server if configured (required for symmetric NAT / firewalls)
    const turnUrl = process.env.TURN_SERVER_URL || process.env.TURN_URL;
    if (turnUrl) {
        iceServers.push({
            urls: turnUrl.split(',').map(u => u.trim()),
            username: process.env.TURN_USERNAME || '',
            credential: process.env.TURN_CREDENTIAL || ''
        });

        logger.info('TURN server configured', { urls: turnUrl });
    } else {
        // Free OpenRelay TURN fallback
        iceServers.push(
            {
                urls: 'turn:openrelay.metered.ca:80',
                username: 'openrelayproject',
                credential: 'openrelayproject'
            },
            {
                urls: 'turn:openrelay.metered.ca:443',
                username: 'openrelayproject',
                credential: 'openrelayproject'
            }
        );
    }

    return iceServers;
}

async function getIceServersAsync() {
    const baseServers = getIceServers();
    const apiKey = process.env.METERED_API_KEY && String(process.env.METERED_API_KEY).trim();
    if (!apiKey) return baseServers;

    if (cachedMeteredIce && Date.now() < cachedMeteredExpiresAt) {
        return cachedMeteredIce;
    }

    try {
        const appName = (process.env.METERED_APP_NAME || 'websocket').trim();
        const url = `https://${appName}.metered.live/api/v1/turn/credentials?apiKey=${encodeURIComponent(apiKey)}`;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3000);
        const res = await fetch(url, { signal: controller.signal });
        clearTimeout(timer);
        if (res.ok) {
            const meteredServers = await res.json();
            if (Array.isArray(meteredServers) && meteredServers.length > 0) {
                const merged = [
                    { urls: 'stun:stun.l.google.com:19302' },
                    { urls: 'stun:stun1.l.google.com:19302' },
                    ...meteredServers,
                ];
                cachedMeteredIce = merged;
                cachedMeteredExpiresAt = Date.now() + 10 * 60 * 1000;
                return merged;
            }
        }
    } catch (err) {
        logger.warn('Metered TURN fetch failed, using fallback ICE servers', { error: err.message });
    }

    return baseServers;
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
    getIceServersAsync,
    webrtcConfig
};
