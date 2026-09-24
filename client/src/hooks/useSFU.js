/**
 * useSFU — mediasoup-client hook for SFU-mode voice channels
 *
 * Manages the mediasoup-client Device lifecycle:
 *  1. Load device with router RTP capabilities
 *  2. Create send transport → produce audio/video tracks
 *  3. Create recv transports → consume remote producers
 *  4. Handle sfu:new-producer events for latecomers
 *  5. Handle sfu:producer-closed events for cleanup
 *
 * Usage:
 *   const sfu = useSFU(socket, channelId);
 *   await sfu.initialize();               // sets up device & transports
 *   await sfu.produceTrack(audioTrack);   // starts sending audio
 *   const streams = sfu.remoteStreams;    // Map<peerId, MediaStream>
 *   sfu.close();                          // cleanup on leave
 *
 * @module hooks/useSFU
 */

import { useState, useRef, useCallback, useEffect } from 'react';

// Dynamic import of mediasoup-client to gracefully degrade when not installed
let mediasoupClient = null;
try {
  mediasoupClient = await import('mediasoup-client').catch(() => null);
} catch {
  // mediasoup-client not available — SFU mode will be disabled
}

/**
 * SFU hook — manages mediasoup-client Device, transports, producers, consumers
 * @param {Object} socket - Socket.IO socket instance
 * @param {string} channelId - Voice channel ID
 * @returns {Object} SFU API
 */
const useSFU = (socket, channelId) => {
  const [remoteStreams, setRemoteStreams] = useState(new Map()); // peerId → MediaStream
  const [activeSpeakerPeerId, setActiveSpeakerPeerId] = useState(null);
  const [sfuError, setSfuError] = useState(null);
  const [isInitialized, setIsInitialized] = useState(false);

  // Mediasoup-client internals (refs so they don't trigger re-renders)
  const deviceRef = useRef(null);       // mediasoup-client Device
  const sendTransportRef = useRef(null); // send transport
  const recvTransportRef = useRef(null); // single recv transport (multiplexed via consumers)
  const producersRef = useRef(new Map()); // kind → Producer
  const consumersRef = useRef(new Map()); // consumerId → { consumer, peerId, kind, stream }

  // Check if mediasoup-client is available
  const isSFUAvailable = useCallback(() => {
    return mediasoupClient !== null && mediasoupClient.Device !== undefined;
  }, []);

  /**
   * Emit a socket event and wait for a specific response event (Promise-based)
   */
  const emitAsync = useCallback((event, data, responseEvent, timeoutMs = 10000) => {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`SFU timeout waiting for ${responseEvent}`));
      }, timeoutMs);

      socket.once(responseEvent, (response) => {
        clearTimeout(timer);
        resolve(response);
      });

      socket.once('sfu:error', (err) => {
        clearTimeout(timer);
        reject(new Error(err.message || 'SFU error'));
      });

      socket.emit(event, data);
    });
  }, [socket]);

  /**
   * Initialize the SFU device and create send/recv transports
   */
  const initialize = useCallback(async () => {
    if (!isSFUAvailable()) {
      setSfuError('mediasoup-client not available');
      return false;
    }

    if (!socket || !channelId) {
      setSfuError('Socket or channelId not available');
      return false;
    }

    try {
      // Step 1: Get router RTP capabilities from server
      const { rtpCapabilities } = await emitAsync(
        'sfu:get-rtp-capabilities',
        { channelId },
        'sfu:rtp-capabilities'
      );

      // Step 2: Create and load mediasoup-client Device
      const device = new mediasoupClient.Device();
      await device.load({ routerRtpCapabilities: rtpCapabilities });
      deviceRef.current = device;

      // Step 3: Create send transport
      const { transport: sendParams } = await emitAsync(
        'sfu:create-transport',
        { channelId, direction: 'send' },
        'sfu:transport-created'
      );

      const sendTransport = device.createSendTransport({
        id: sendParams.id,
        iceParameters: sendParams.iceParameters,
        iceCandidates: sendParams.iceCandidates,
        dtlsParameters: sendParams.dtlsParameters,
        sctpParameters: sendParams.sctpParameters
      });

      sendTransport.on('connect', async ({ dtlsParameters }, callback, errback) => {
        try {
          await emitAsync(
            'sfu:connect-transport',
            { channelId, transportId: sendTransport.id, dtlsParameters },
            'sfu:transport-connected'
          );
          callback();
        } catch (err) {
          errback(err);
        }
      });

      sendTransport.on('produce', async ({ kind, rtpParameters }, callback, errback) => {
        try {
          const { producerId } = await emitAsync(
            'sfu:produce',
            { channelId, transportId: sendTransport.id, kind, rtpParameters },
            'sfu:produced'
          );
          callback({ id: producerId });
        } catch (err) {
          errback(err);
        }
      });

      sendTransportRef.current = sendTransport;

      // Step 4: Create recv transport
      const { transport: recvParams } = await emitAsync(
        'sfu:create-transport',
        { channelId, direction: 'recv' },
        'sfu:transport-created'
      );

      const recvTransport = device.createRecvTransport({
        id: recvParams.id,
        iceParameters: recvParams.iceParameters,
        iceCandidates: recvParams.iceCandidates,
        dtlsParameters: recvParams.dtlsParameters,
        sctpParameters: recvParams.sctpParameters
      });

      recvTransport.on('connect', async ({ dtlsParameters }, callback, errback) => {
        try {
          await emitAsync(
            'sfu:connect-transport',
            { channelId, transportId: recvTransport.id, dtlsParameters },
            'sfu:transport-connected'
          );
          callback();
        } catch (err) {
          errback(err);
        }
      });

      recvTransportRef.current = recvTransport;

      setIsInitialized(true);
      setSfuError(null);
      return true;
    } catch (err) {
      console.error('[useSFU] initialize error:', err);
      setSfuError(err.message);
      return false;
    }
  }, [socket, channelId, emitAsync, isSFUAvailable]);

  /**
   * Produce a local media track (send it to the SFU)
   * @param {MediaStreamTrack} track - Audio or video track
   * @returns {Promise<Producer>} mediasoup Producer
   */
  const produceTrack = useCallback(async (track) => {
    if (!sendTransportRef.current || !deviceRef.current) {
      throw new Error('SFU not initialized — call initialize() first');
    }

    const kind = track.kind; // 'audio' or 'video'

    // Close existing producer of the same kind (e.g., renegotiation)
    const existing = producersRef.current.get(kind);
    if (existing && !existing.closed) {
      existing.close();
      producersRef.current.delete(kind);
    }

    const producer = await sendTransportRef.current.produce({
      track,
      encodings: kind === 'video' ? [
        { maxBitrate: 100000, scaleResolutionDownBy: 4 },
        { maxBitrate: 300000, scaleResolutionDownBy: 2 },
        { maxBitrate: 900000 }
      ] : undefined,
      codecOptions: kind === 'audio' ? {
        opusStereo: true,
        opusDtx: true,
        opusFec: true,
        opusNack: true
      } : undefined
    });

    producersRef.current.set(kind, producer);

    producer.on('trackended', () => {
      producer.close();
      producersRef.current.delete(kind);
    });

    producer.on('transportclose', () => {
      producersRef.current.delete(kind);
    });

    return producer;
  }, []);

  /**
   * Pause a producer (mute)
   * @param {string} kind - 'audio' or 'video'
   */
  const pauseProducer = useCallback((kind) => {
    const producer = producersRef.current.get(kind);
    if (producer && !producer.paused) {
      producer.pause();
      socket?.emit('sfu:pause-producer', { channelId, producerId: producer.id });
    }
  }, [socket, channelId]);

  /**
   * Resume a producer (unmute)
   * @param {string} kind - 'audio' or 'video'
   */
  const resumeProducer = useCallback((kind) => {
    const producer = producersRef.current.get(kind);
    if (producer && producer.paused) {
      producer.resume();
      socket?.emit('sfu:resume-producer', { channelId, producerId: producer.id });
    }
  }, [socket, channelId]);

  /**
   * Consume a remote producer — creates a consumer and adds its track to remoteStreams
   * @param {string} producerId - Server-side producer ID
   * @param {string} peerId - Remote user ID
   * @param {string} kind - 'audio' or 'video'
   */
  const consumeProducer = useCallback(async (producerId, peerId, kind) => {
    if (!recvTransportRef.current || !deviceRef.current) return;

    try {
      // Ask server to create a consumer for us
      const consumerParams = await emitAsync(
        'sfu:consume',
        {
          channelId,
          producerId,
          rtpCapabilities: deviceRef.current.rtpCapabilities
        },
        'sfu:consumed'
      );

      // Create the local consumer
      const consumer = await recvTransportRef.current.consume({
        id: consumerParams.consumerId,
        producerId: consumerParams.producerId,
        kind: consumerParams.kind,
        rtpParameters: consumerParams.rtpParameters
      });

      // Add track to remote stream for this peer
      setRemoteStreams(prev => {
        const updated = new Map(prev);
        let stream = updated.get(peerId) || new MediaStream();
        stream.addTrack(consumer.track);
        updated.set(peerId, stream);
        return updated;
      });

      consumersRef.current.set(consumerParams.consumerId, { consumer, peerId, kind });

      // Consumer starts paused — resume it
      await emitAsync(
        'sfu:resume-consumer',
        { channelId, consumerId: consumerParams.consumerId },
        'sfu:consumer-resumed'
      );

      consumer.on('transportclose', () => {
        consumersRef.current.delete(consumerParams.consumerId);
      });

      consumer.on('producerclose', () => {
        consumersRef.current.delete(consumerParams.consumerId);
        setRemoteStreams(prev => {
          const updated = new Map(prev);
          const stream = updated.get(peerId);
          if (stream) {
            stream.removeTrack(consumer.track);
            if (stream.getTracks().length === 0) {
              updated.delete(peerId);
            }
          }
          return updated;
        });
      });
    } catch (err) {
      console.error('[useSFU] consumeProducer error:', err, { producerId, peerId });
    }
  }, [channelId, emitAsync]);

  /**
   * Consume all existing producers in the room (called on join)
   */
  const consumeExistingProducers = useCallback(async () => {
    if (!socket || !channelId || !isInitialized) return;

    socket.emit('sfu:get-producers', { channelId });
  }, [socket, channelId, isInitialized]);

  /**
   * Close all SFU resources (call on leave)
   */
  const close = useCallback(() => {
    // Close all producers
    for (const producer of producersRef.current.values()) {
      if (!producer.closed) producer.close();
    }
    producersRef.current.clear();

    // Close all consumers
    for (const { consumer } of consumersRef.current.values()) {
      if (!consumer.closed) consumer.close();
    }
    consumersRef.current.clear();

    // Close transports
    if (sendTransportRef.current && !sendTransportRef.current.closed) {
      sendTransportRef.current.close();
    }
    if (recvTransportRef.current && !recvTransportRef.current.closed) {
      recvTransportRef.current.close();
    }

    sendTransportRef.current = null;
    recvTransportRef.current = null;
    deviceRef.current = null;

    setRemoteStreams(new Map());
    setIsInitialized(false);
  }, []);

  // ─── Socket Event Listeners ───────────────────────────────────────────────

  useEffect(() => {
    if (!socket || !isInitialized) return;

    /**
     * New producer arrived — consume it
     */
    const handleNewProducer = ({ producerId, peerId, kind }) => {
      if (peerId === socket.userId) return; // ignore own producers
      consumeProducer(producerId, peerId, kind);
    };

    /**
     * Existing producers list received (on join)
     */
    const handleExistingProducers = ({ producers }) => {
      for (const { producerId, peerId, kind } of producers) {
        if (peerId !== socket.userId) {
          consumeProducer(producerId, peerId, kind);
        }
      }
    };

    /**
     * A remote producer closed (user left or stopped their track)
     */
    const handleProducerClosed = ({ producerId, peerId }) => {
      // Find consumers for this producer and clean up
      for (const [consumerId, entry] of consumersRef.current.entries()) {
        if (entry.consumer.producerId === producerId) {
          if (!entry.consumer.closed) entry.consumer.close();
          consumersRef.current.delete(consumerId);

          setRemoteStreams(prev => {
            const updated = new Map(prev);
            const stream = updated.get(peerId);
            if (stream) {
              stream.getVideoTracks().forEach(t => t.stop());
              stream.getAudioTracks().forEach(t => t.stop());
              updated.delete(peerId);
            }
            return updated;
          });
          break;
        }
      }
    };

    /**
     * Active speaker update from SFU AudioLevelObserver
     */
    const handleActiveSpeaker = ({ peerId }) => {
      setActiveSpeakerPeerId(peerId);
    };

    socket.on('sfu:new-producer', handleNewProducer);
    socket.on('sfu:existing-producers', handleExistingProducers);
    socket.on('sfu:producer-closed', handleProducerClosed);
    socket.on('sfu:active-speaker', handleActiveSpeaker);

    // Request existing producers on init
    consumeExistingProducers();

    return () => {
      socket.off('sfu:new-producer', handleNewProducer);
      socket.off('sfu:existing-producers', handleExistingProducers);
      socket.off('sfu:producer-closed', handleProducerClosed);
      socket.off('sfu:active-speaker', handleActiveSpeaker);
    };
  }, [socket, isInitialized, consumeProducer, consumeExistingProducers]);

  // Cleanup on unmount
  useEffect(() => {
    return () => close();
  }, [close]);

  return {
    // State
    isInitialized,
    sfuError,
    remoteStreams,       // Map<peerId, MediaStream>
    activeSpeakerPeerId, // peerId of currently active speaker on SFU
    isSFUAvailable,

    // Actions
    initialize,
    produceTrack,
    pauseProducer,
    resumeProducer,
    consumeProducer,
    consumeExistingProducers,
    close
  };
};

export default useSFU;
