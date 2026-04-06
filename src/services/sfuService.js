/**
 * SFU (Selective Forwarding Unit) Service
 * 
 * Scaffold for mediasoup-based SFU to replace mesh P2P topology
 * for calls with 3+ participants. This provides the service layer
 * that will manage mediasoup workers, routers, and transports.
 * 
 * Prerequisites: npm install mediasoup (when ready to deploy)
 * 
 * @module services/sfuService
 */

const logger = require('../utils/logger');

// Configuration for mediasoup (activated when mediasoup is installed)
const SFU_CONFIG = {
    worker: {
        rtcMinPort: parseInt(process.env.SFU_RTC_MIN_PORT) || 10000,
        rtcMaxPort: parseInt(process.env.SFU_RTC_MAX_PORT) || 10100,
        logLevel: 'warn',
        logTags: ['info', 'ice', 'dtls', 'rtp', 'srtp', 'rtcp']
    },
    router: {
        mediaCodecs: [
            {
                kind: 'audio',
                mimeType: 'audio/opus',
                clockRate: 48000,
                channels: 2
            },
            {
                kind: 'video',
                mimeType: 'video/VP8',
                clockRate: 90000,
                parameters: {
                    'x-google-start-bitrate': 1000
                }
            },
            {
                kind: 'video',
                mimeType: 'video/H264',
                clockRate: 90000,
                parameters: {
                    'packetization-mode': 1,
                    'profile-level-id': '42e01f',
                    'level-asymmetry-allowed': 1
                }
            }
        ]
    },
    webRtcTransport: {
        listenIps: [
            { ip: '0.0.0.0', announcedIp: process.env.SFU_ANNOUNCED_IP || null }
        ],
        initialAvailableOutgoingBitrate: 1000000,
        minimumAvailableOutgoingBitrate: 600000,
        maxSctpMessageSize: 262144,
        maxIncomingBitrate: 1500000
    },
    // Threshold: use SFU for 3+ participants, P2P for 2
    sfuThreshold: 3
};

// In-memory state (will be populated when mediasoup is initialized)
let mediasoupWorkers = [];
let nextWorkerIdx = 0;
const rooms = new Map(); // roomId -> { router, peers: Map<peerId, peer> }

/**
 * Check if mediasoup is available
 * @returns {boolean}
 */
function isAvailable() {
    try {
        require.resolve('mediasoup');
        return true;
    } catch {
        return false;
    }
}

/**
 * Initialize mediasoup workers
 * @returns {Promise<void>}
 */
async function initialize() {
    if (!isAvailable()) {
        logger.warn('SFU: mediasoup not installed, SFU features disabled. Install with: npm install mediasoup');
        return;
    }

    try {
        const mediasoup = require('mediasoup');
        const numWorkers = require('os').cpus().length;
        
        for (let i = 0; i < numWorkers; i++) {
            const worker = await mediasoup.createWorker({
                logLevel: SFU_CONFIG.worker.logLevel,
                logTags: SFU_CONFIG.worker.logTags,
                rtcMinPort: SFU_CONFIG.worker.rtcMinPort,
                rtcMaxPort: SFU_CONFIG.worker.rtcMaxPort
            });

            worker.on('died', () => {
                logger.error('SFU: mediasoup worker died', { pid: worker.pid });
            });

            mediasoupWorkers.push(worker);
        }

        logger.info('SFU: initialized mediasoup workers', { count: numWorkers });
    } catch (error) {
        logger.error('SFU: failed to initialize', { error: error.message });
    }
}

/**
 * Get next available worker (round-robin)
 * @returns {Object} mediasoup Worker
 */
function getNextWorker() {
    const worker = mediasoupWorkers[nextWorkerIdx];
    nextWorkerIdx = (nextWorkerIdx + 1) % mediasoupWorkers.length;
    return worker;
}

/**
 * Create or get a room's router
 * @param {string} roomId - Room/meeting ID
 * @returns {Promise<Object>} { router, peers }
 */
async function getOrCreateRoom(roomId) {
    if (rooms.has(roomId)) {
        return rooms.get(roomId);
    }

    const worker = getNextWorker();
    if (!worker) {
        throw new Error('SFU not initialized');
    }

    const router = await worker.createRouter({
        mediaCodecs: SFU_CONFIG.router.mediaCodecs
    });

    const room = {
        router,
        peers: new Map()
    };
    rooms.set(roomId, room);

    logger.info('SFU: created room', { roomId });
    return room;
}

/**
 * Create a WebRTC transport for a peer
 * @param {string} roomId - Room ID
 * @param {string} peerId - Peer/user ID
 * @param {string} direction - 'send' or 'recv'
 * @returns {Promise<Object>} Transport info for client
 */
async function createTransport(roomId, peerId, direction) {
    const room = await getOrCreateRoom(roomId);
    
    const transport = await room.router.createWebRtcTransport(SFU_CONFIG.webRtcTransport);

    if (!room.peers.has(peerId)) {
        room.peers.set(peerId, { sendTransport: null, recvTransport: null, producers: [], consumers: [] });
    }

    const peer = room.peers.get(peerId);
    if (direction === 'send') {
        peer.sendTransport = transport;
    } else {
        peer.recvTransport = transport;
    }

    logger.info('SFU: created transport', { roomId, peerId, direction, transportId: transport.id });

    return {
        id: transport.id,
        iceParameters: transport.iceParameters,
        iceCandidates: transport.iceCandidates,
        dtlsParameters: transport.dtlsParameters,
        sctpParameters: transport.sctpParameters
    };
}

/**
 * Remove peer from room
 * @param {string} roomId - Room ID
 * @param {string} peerId - Peer ID
 */
async function removePeer(roomId, peerId) {
    const room = rooms.get(roomId);
    if (!room) return;

    const peer = room.peers.get(peerId);
    if (peer) {
        peer.producers.forEach(p => p.close());
        peer.consumers.forEach(c => c.close());
        if (peer.sendTransport) peer.sendTransport.close();
        if (peer.recvTransport) peer.recvTransport.close();
        room.peers.delete(peerId);
    }

    // Clean up empty rooms
    if (room.peers.size === 0) {
        room.router.close();
        rooms.delete(roomId);
        logger.info('SFU: room closed (empty)', { roomId });
    }

    logger.info('SFU: peer removed', { roomId, peerId });
}

/**
 * Get router RTP capabilities for a room
 * @param {string} roomId - Room ID
 * @returns {Promise<Object>} RTP capabilities
 */
async function getRouterCapabilities(roomId) {
    const room = await getOrCreateRoom(roomId);
    return room.router.rtpCapabilities;
}

/**
 * Determine if a call should use SFU or P2P
 * @param {number} participantCount - Number of participants
 * @returns {string} 'sfu' or 'p2p'
 */
function getTopology(participantCount) {
    return participantCount >= SFU_CONFIG.sfuThreshold ? 'sfu' : 'p2p';
}

/**
 * Get SFU service status
 * @returns {Object} Status info
 */
function getStatus() {
    return {
        available: isAvailable(),
        workers: mediasoupWorkers.length,
        activeRooms: rooms.size,
        config: {
            sfuThreshold: SFU_CONFIG.sfuThreshold,
            rtcPortRange: `${SFU_CONFIG.worker.rtcMinPort}-${SFU_CONFIG.worker.rtcMaxPort}`
        }
    };
}

module.exports = {
    initialize,
    isAvailable,
    getOrCreateRoom,
    createTransport,
    removePeer,
    getRouterCapabilities,
    getTopology,
    getStatus,
    SFU_CONFIG
};
