const { registerDisconnectHandler } = require('./disconnectRegistry');
/**
 * SFU (Selective Forwarding Unit) WebSocket Handlers
 *
 * Handles mediasoup signaling between clients and the SFU server.
 * Only active when mediasoup is installed (sfuService.isAvailable() === true).
 * Falls back gracefully for P2P rooms.
 *
 * Socket event protocol:
 *   Client → Server:
 *     sfu:get-topology            { channelId }
 *     sfu:get-rtp-capabilities    { channelId }
 *     sfu:create-transport        { channelId, direction: 'send'|'recv' }
 *     sfu:connect-transport       { channelId, transportId, dtlsParameters }
 *     sfu:produce                 { channelId, transportId, kind, rtpParameters }
 *     sfu:consume                 { channelId, producerId, rtpCapabilities }
 *     sfu:resume-consumer         { channelId, consumerId }
 *     sfu:get-producers           { channelId }
 *
 *   Server → Client:
 *     sfu:topology                { topology: 'p2p'|'sfu', participantCount }
 *     sfu:rtp-capabilities        { rtpCapabilities }
 *     sfu:transport-created       { transport: { id, iceParameters, iceCandidates, dtlsParameters }, direction }
 *     sfu:transport-connected     { transportId }
 *     sfu:produced                { producerId }
 *     sfu:consumed                { consumerId, producerId, kind, rtpParameters, type, producerPaused }
 *     sfu:consumer-resumed        { consumerId }
 *     sfu:existing-producers      { producers: [{ producerId, peerId, kind }] }
 *     sfu:new-producer            { producerId, peerId, kind }  → broadcast to room
 *     sfu:producer-closed         { producerId, peerId }        → broadcast to room
 *     sfu:error                   { message }
 *
 * @module websocket/sfuHandlers
 */

const logger = require('../utils/logger');
const sfuService = require('../services/sfuService');
const VoiceChannel = require('../models/VoiceChannel');

/**
 * Register SFU handlers for a socket connection
 * @param {Object} io - Socket.IO server instance
 * @param {Object} socket - Socket connection
 */
function registerSFUHandlers(io, socket) {
  // If mediasoup is not installed, still handle topology requests
  // so the client knows to fall back to P2P.
  if (!sfuService.isAvailable()) {
    socket.on('sfu:get-topology', ({ channelId }) => {
      socket.emit('sfu:topology', { topology: 'p2p', reason: 'sfu_unavailable' });
    });
    return;
  }

  /**
   * Get topology for a channel — tells the client whether to use SFU or P2P
   */
  socket.on('sfu:get-topology', async ({ channelId }) => {
    try {
      const channel = await VoiceChannel.findById(channelId).select('participants');
      const participantCount = channel?.participants?.length ?? 0;
      const topology = sfuService.getTopology(participantCount);

      logger.info('SFU topology requested', { channelId, participantCount, topology, userId: socket.userId });
      socket.emit('sfu:topology', { topology, participantCount });
    } catch (error) {
      logger.error('SFU get-topology error', { error: error.message, channelId });
      socket.emit('sfu:topology', { topology: 'p2p', reason: 'error' });
    }
  });

  /**
   * Get router RTP capabilities — client needs this to create a mediasoup-client Device
   */
  socket.on('sfu:get-rtp-capabilities', async ({ channelId }) => {
    try {
      const rtpCapabilities = await sfuService.getRouterCapabilities(channelId);
      logger.info('SFU rtp-capabilities sent', { channelId, userId: socket.userId });
      socket.emit('sfu:rtp-capabilities', { rtpCapabilities });
    } catch (error) {
      logger.error('SFU get-rtp-capabilities error', { error: error.message, channelId });
      socket.emit('sfu:error', { message: 'Failed to get RTP capabilities' });
    }
  });

  /**
   * Create a WebRTC transport for this peer
   * direction: 'send' (client → SFU) or 'recv' (SFU → client)
   */
  socket.on('sfu:create-transport', async ({ channelId, direction }) => {
    try {
      if (!['send', 'recv'].includes(direction)) {
        socket.emit('sfu:error', { message: 'Invalid transport direction' });
        return;
      }

      const transportParams = await sfuService.createTransport(channelId, socket.userId, direction);

      logger.info('SFU transport created', {
        channelId, userId: socket.userId, direction, transportId: transportParams.id
      });

      socket.emit('sfu:transport-created', { transport: transportParams, direction });
    } catch (error) {
      logger.error('SFU create-transport error', { error: error.message, channelId });
      socket.emit('sfu:error', { message: 'Failed to create transport' });
    }
  });

  /**
   * Connect transport — called after client creates its local transport with DTLS parameters
   */
  socket.on('sfu:connect-transport', async ({ channelId, transportId, dtlsParameters }) => {
    try {
      await sfuService.connectTransport(channelId, socket.userId, transportId, dtlsParameters);
      logger.info('SFU transport connected', { channelId, userId: socket.userId, transportId });
      socket.emit('sfu:transport-connected', { transportId });
    } catch (error) {
      logger.error('SFU connect-transport error', { error: error.message, channelId, transportId });
      socket.emit('sfu:error', { message: 'Failed to connect transport' });
    }
  });

  /**
   * Produce — client is ready to send a media track
   * After creating producer, notify all other peers so they can consume it
   */
  socket.on('sfu:produce', async ({ channelId, transportId, kind, rtpParameters }) => {
    try {
      if (!['audio', 'video'].includes(kind)) {
        socket.emit('sfu:error', { message: 'Invalid media kind' });
        return;
      }

      const { producerId } = await sfuService.produce(
        channelId, socket.userId, transportId, rtpParameters, kind
      );

      logger.info('SFU producer created', { channelId, userId: socket.userId, producerId, kind });

      // Confirm to the producer
      socket.emit('sfu:produced', { producerId });

      // Notify all other peers in the room so they can consume this track
      socket.to(`voice-channel:${channelId}`).emit('sfu:new-producer', {
        producerId,
        peerId: socket.userId,
        kind
      });
    } catch (error) {
      logger.error('SFU produce error', { error: error.message, channelId, kind });
      socket.emit('sfu:error', { message: 'Failed to create producer' });
    }
  });

  /**
   * Pause producer (mute)
   */
  socket.on('sfu:pause-producer', async ({ channelId, producerId }) => {
    try {
      await sfuService.pauseProducer(channelId, socket.userId, producerId);
      socket.emit('sfu:producer-paused', { producerId });
      socket.to(`voice-channel:${channelId}`).emit('sfu:peer-paused-producer', {
        peerId: socket.userId, producerId
      });
    } catch (error) {
      logger.error('SFU pause-producer error', { error: error.message, channelId, producerId });
    }
  });

  /**
   * Resume producer (unmute)
   */
  socket.on('sfu:resume-producer', async ({ channelId, producerId }) => {
    try {
      await sfuService.resumeProducer(channelId, socket.userId, producerId);
      socket.emit('sfu:producer-resumed', { producerId });
      socket.to(`voice-channel:${channelId}`).emit('sfu:peer-resumed-producer', {
        peerId: socket.userId, producerId
      });
    } catch (error) {
      logger.error('SFU resume-producer error', { error: error.message, channelId, producerId });
    }
  });

  /**
   * Consume — client wants to receive a specific producer's media
   */
  socket.on('sfu:consume', async ({ channelId, producerId, rtpCapabilities }) => {
    try {
      const consumerParams = await sfuService.consume(
        channelId, socket.userId, producerId, rtpCapabilities
      );

      logger.info('SFU consumer created', {
        channelId, userId: socket.userId,
        consumerId: consumerParams.consumerId, producerId, kind: consumerParams.kind
      });

      socket.emit('sfu:consumed', consumerParams);
    } catch (error) {
      logger.error('SFU consume error', { error: error.message, channelId, producerId });
      socket.emit('sfu:error', { message: 'Failed to create consumer' });
    }
  });

  /**
   * Resume consumer — called by client once it has set up the consumer locally
   * Consumers start paused to prevent audio/video delivery before the client is ready
   */
  socket.on('sfu:resume-consumer', async ({ channelId, consumerId }) => {
    try {
      await sfuService.resumeConsumer(channelId, socket.userId, consumerId);
      logger.info('SFU consumer resumed', { channelId, userId: socket.userId, consumerId });
      socket.emit('sfu:consumer-resumed', { consumerId });
    } catch (error) {
      logger.error('SFU resume-consumer error', { error: error.message, channelId, consumerId });
      socket.emit('sfu:error', { message: 'Failed to resume consumer' });
    }
  });

  /**
   * Get existing producers in the room
   * Called when a new peer joins an already-active SFU room so they can
   * consume all existing tracks without waiting for sfu:new-producer events
   */
  socket.on('sfu:get-producers', ({ channelId }) => {
    try {
      const producers = sfuService.getProducers(channelId, socket.userId);
      logger.info('SFU get-producers', { channelId, userId: socket.userId, count: producers.length });
      socket.emit('sfu:existing-producers', { producers });
    } catch (error) {
      logger.error('SFU get-producers error', { error: error.message, channelId });
      socket.emit('sfu:error', { message: 'Failed to get producers' });
    }
  });

  /**
   * Cleanup on socket disconnect — remove peer from SFU room and notify remaining peers
   */
  registerDisconnectHandler(socket, async () => {
    try {
      // Find all voice-channel rooms this socket was in
      const socketRooms = Array.from(socket.rooms).filter(r => r.startsWith('voice-channel:'));

      for (const room of socketRooms) {
        const channelId = room.replace('voice-channel:', '');

        // Find this peer's producers to announce their closure
        const allProducers = sfuService.getProducers(channelId, null);
        const peerProducers = allProducers.filter(p => p.peerId === socket.userId);

        for (const { producerId } of peerProducers) {
          io.to(`voice-channel:${channelId}`).emit('sfu:producer-closed', {
            producerId,
            peerId: socket.userId
          });
        }

        // Clean up the SFU peer state
        await sfuService.removePeer(channelId, socket.userId);

        logger.info('SFU peer cleaned up on disconnect', {
          channelId, userId: socket.userId, producerCount: peerProducers.length
        });
      }
    } catch (error) {
      logger.error('SFU disconnect cleanup error', { userId: socket.userId, error: error.message });
    }
  });
}

module.exports = { registerSFUHandlers };
