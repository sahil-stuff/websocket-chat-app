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

    // Create AudioLevelObserver for active speaker detection
    let audioLevelObserver = null;
    try {
        audioLevelObserver = await router.createAudioLevelObserver({
            maxEntries: 1,
            threshold: -65,
            interval: 300
        });

        audioLevelObserver.on('volumes', (volumes) => {
            const { producer, volume } = volumes[0];
            const roomData = rooms.get(roomId);
            if (!roomData) return;

            // Find peer associated with this producer
            for (const [peerId, peer] of roomData.peers.entries()) {
                if (peer.producers.some(p => p.id === producer.id)) {
                    if (global.io) {
                        global.io.to(`voice-channel:${roomId}`).emit('sfu:active-speaker', {
                            channelId: roomId,
                            peerId,
                            producerId: producer.id,
                            volume
                        });
                    }
                    break;
                }
            }
        });

        audioLevelObserver.on('silence', () => {
            if (global.io) {
                global.io.to(`voice-channel:${roomId}`).emit('sfu:active-speaker', {
                    channelId: roomId,
                    peerId: null
                });
            }
        });
    } catch (obsErr) {
        logger.warn('SFU: AudioLevelObserver creation failed', { error: obsErr.message });
    }

    const room = {
        router,
        audioLevelObserver,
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

/**
 * Connect a transport (called after client receives transport params)
 * @param {string} roomId - Room ID
 * @param {string} peerId - Peer ID
 * @param {string} transportId - Transport ID
 * @param {Object} dtlsParameters - DTLS parameters from client
 */
async function connectTransport(roomId, peerId, transportId, dtlsParameters) {
    const room = rooms.get(roomId);
    if (!room) throw new Error('Room not found');

    const peer = room.peers.get(peerId);
    if (!peer) throw new Error('Peer not found');

    const transport =
        peer.sendTransport?.id === transportId ? peer.sendTransport :
        peer.recvTransport?.id === transportId ? peer.recvTransport :
        null;

    if (!transport) throw new Error('Transport not found');

    await transport.connect({ dtlsParameters });
    logger.info('SFU: transport connected', { roomId, peerId, transportId });
}

/**
 * Create a producer (client starts sending media)
 * @param {string} roomId - Room ID
 * @param {string} peerId - Peer ID
 * @param {string} transportId - Send transport ID
 * @param {Object} rtpParameters - RTP parameters from client
 * @param {string} kind - 'audio' or 'video'
 * @returns {Promise<Object>} { producerId }
 */
async function produce(roomId, peerId, transportId, rtpParameters, kind) {
    const room = rooms.get(roomId);
    if (!room) throw new Error('Room not found');

    const peer = room.peers.get(peerId);
    if (!peer) throw new Error('Peer not found');

    if (!peer.sendTransport || peer.sendTransport.id !== transportId) {
        throw new Error('Send transport not found');
    }

    const producer = await peer.sendTransport.produce({ kind, rtpParameters });

    peer.producers.push(producer);

    // If audio producer, observe volume for active speaker detection
    if (kind === 'audio' && room.audioLevelObserver) {
        try {
            await room.audioLevelObserver.addProducer({ producerId: producer.id });
        } catch (obsErr) {
            logger.warn('SFU: failed to add producer to AudioLevelObserver', { error: obsErr.message });
        }
    }

    producer.on('transportclose', () => {
        producer.close();
        peer.producers = peer.producers.filter(p => p.id !== producer.id);
        logger.info('SFU: producer closed (transport closed)', { roomId, peerId, producerId: producer.id });
    });

    logger.info('SFU: producer created', { roomId, peerId, producerId: producer.id, kind });
    return { producerId: producer.id };
}

/**
 * Pause a producer
 * @param {string} roomId - Room ID
 * @param {string} peerId - Peer ID
 * @param {string} producerId - Producer ID to pause
 */
async function pauseProducer(roomId, peerId, producerId) {
    const room = rooms.get(roomId);
    if (!room) throw new Error('Room not found');

    const peer = room.peers.get(peerId);
    if (!peer) throw new Error('Peer not found');

    const producer = peer.producers.find(p => p.id === producerId);
    if (!producer) throw new Error('Producer not found');

    await producer.pause();
    logger.info('SFU: producer paused', { roomId, peerId, producerId });
}

/**
 * Resume a producer
 * @param {string} roomId - Room ID
 * @param {string} peerId - Peer ID
 * @param {string} producerId - Producer ID to resume
 */
async function resumeProducer(roomId, peerId, producerId) {
    const room = rooms.get(roomId);
    if (!room) throw new Error('Room not found');

    const peer = room.peers.get(peerId);
    if (!peer) throw new Error('Peer not found');

    const producer = peer.producers.find(p => p.id === producerId);
    if (!producer) throw new Error('Producer not found');

    await producer.resume();
    logger.info('SFU: producer resumed', { roomId, peerId, producerId });
}

/**
 * Create a consumer (client wants to receive from a producer)
 * @param {string} roomId - Room ID
 * @param {string} peerId - Consuming peer ID
 * @param {string} producerId - Producer ID to consume
 * @param {Object} rtpCapabilities - Client's RTP capabilities
 * @returns {Promise<Object>} Consumer params for client
 */
async function consume(roomId, peerId, producerId, rtpCapabilities) {
    const room = rooms.get(roomId);
    if (!room) throw new Error('Room not found');

    // Check if the router can consume this producer
    if (!room.router.canConsume({ producerId, rtpCapabilities })) {
        throw new Error('Router cannot consume producer with given RTP capabilities');
    }

    const peer = room.peers.get(peerId);
    if (!peer) throw new Error('Peer not found');

    if (!peer.recvTransport) throw new Error('Recv transport not found for peer');

    const consumer = await peer.recvTransport.consume({
        producerId,
        rtpCapabilities,
        paused: true // Start paused; client resumes after setup
    });

    peer.consumers.push(consumer);

    consumer.on('transportclose', () => {
        consumer.close();
        peer.consumers = peer.consumers.filter(c => c.id !== consumer.id);
    });

    consumer.on('producerclose', () => {
        consumer.close();
        peer.consumers = peer.consumers.filter(c => c.id !== consumer.id);
    });

    logger.info('SFU: consumer created', {
        roomId, peerId,
        consumerId: consumer.id,
        producerId,
        kind: consumer.kind
    });

    return {
        consumerId: consumer.id,
        producerId,
        kind: consumer.kind,
        rtpParameters: consumer.rtpParameters,
        type: consumer.type,
        producerPaused: consumer.producerPaused
    };
}

/**
 * Resume a paused consumer
 * @param {string} roomId - Room ID
 * @param {string} peerId - Peer ID
 * @param {string} consumerId - Consumer ID to resume
 */
async function resumeConsumer(roomId, peerId, consumerId) {
    const room = rooms.get(roomId);
    if (!room) throw new Error('Room not found');

    const peer = room.peers.get(peerId);
    if (!peer) throw new Error('Peer not found');

    const consumer = peer.consumers.find(c => c.id === consumerId);
    if (!consumer) throw new Error('Consumer not found');

    await consumer.resume();
    logger.info('SFU: consumer resumed', { roomId, peerId, consumerId });
}

/**
 * Get all active producers in a room (excluding a specific peer's own producers)
 * @param {string} roomId - Room ID
 * @param {string} excludePeerId - Peer ID to exclude (the requesting client)
 * @returns {Array} List of { producerId, peerId, kind }
 */
function getProducers(roomId, excludePeerId) {
    const room = rooms.get(roomId);
    if (!room) return [];

    const producers = [];
    for (const [pId, peer] of room.peers.entries()) {
        if (pId === excludePeerId) continue;
        for (const producer of peer.producers) {
            if (!producer.closed) {
                producers.push({ producerId: producer.id, peerId: pId, kind: producer.kind });
            }
        }
    }
    return producers;
}

module.exports = {
    initialize,
    isAvailable,
    getOrCreateRoom,
    createTransport,
    connectTransport,
    produce,
    pauseProducer,
    resumeProducer,
    consume,
    resumeConsumer,
    getProducers,
    removePeer,
    getRouterCapabilities,
    getTopology,
    getStatus,
    SFU_CONFIG
};

