/**
 * ASTRA P0-CALL Backend WebSocket Authorization & Signaling Tests
 *
 * Verifies:
 * 1. Unauthorized third-party user (userC) is rejected on call:offer, call:answer,
 *    call:ice-candidate, call:accept, call:reject, call:join, call:toggle-video,
 *    and call:toggle-audio for an active call between userA and userB
 *    (no relay to userB, userA, or call:${callId}).
 * 2. Authorized participants (userA, userB) can relay call:offer, call:answer,
 *    call:ice-candidate, call:toggle-video, and call:toggle-audio with callId,
 *    userId, and enabled.
 * 3. Malformed or missing callId is rejected safely without throwing.
 * 4. Authorized call:reject emits call:ended with reason: 'declined'.
 */

const EventEmitter = require('events');

// Mock Mongoose model and helpers before requiring callHandlers
const mockCallLogModel = {
  findById: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  findByIdAndDelete: jest.fn()
};

jest.mock('../../models/CallLog', () => mockCallLogModel);

jest.mock('../../utils/callMessageHelper', () => ({
  createCallMessage: jest.fn().mockResolvedValue(true)
}));

jest.mock('../../utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn()
}));

const registerCallHandlers = require('../../websocket/callHandlers');

const flushAsync = () => new Promise((resolve) => setTimeout(resolve, 25));

class MockSocket extends EventEmitter {
  constructor(id, userId, io, userName = 'User') {
    super();
    this.id = id;
    this.userId = userId;
    this.user = { _id: userId, name: userName, handle: userName.toLowerCase() };
    this._io = io;
    this.rooms = new Set();
    this.emitted = [];

    if (userId) {
      this.join(`user:${userId}`);
    }
    this._io.sockets.sockets.set(this.id, this);
  }

  join(room) {
    this.rooms.add(room);
    if (!this._io.rooms.has(room)) {
      this._io.rooms.set(room, new Set());
    }
    this._io.rooms.get(room).add(this);
  }

  leave(room) {
    this.rooms.delete(room);
    const roomSet = this._io.rooms.get(room);
    if (roomSet) {
      roomSet.delete(this);
    }
  }

  to(room) {
    const self = this;
    return {
      emit(event, payload) {
        const roomSet = self._io.rooms.get(room) || new Set();
        roomSet.forEach((sock) => {
          if (sock !== self) {
            sock.emit(event, payload);
          }
        });
      }
    };
  }

  emit(event, payload) {
    this.emitted.push({ event, payload, timestamp: Date.now() });
    return true;
  }

  trigger(event, payload) {
    return EventEmitter.prototype.emit.call(this, event, payload);
  }
}

class MockServer {
  constructor() {
    this.rooms = new Map();
    this.sockets = {
      sockets: new Map()
    };
  }

  to(room) {
    const self = this;
    return {
      emit(event, payload) {
        const roomSet = self.rooms.get(room) || new Set();
        roomSet.forEach((sock) => {
          sock.emit(event, payload);
        });
      }
    };
  }

  in(room) {
    const self = this;
    return {
      fetchSockets: async () => Array.from(self.rooms.get(room) || [])
    };
  }
}

describe('ASTRA P0-CALL callHandlers Authorization & Isolation', () => {
  const USER_A = '507f1f77bcf86cd799439001';
  const USER_B = '507f1f77bcf86cd799439002';
  const USER_C = '507f1f77bcf86cd799439003';
  const ACTIVE_CALL_ID = '507f1f77bcf86cd799439011';
  const CHAT_ID = '507f1f77bcf86cd799439022';

  let io;
  let socketA;
  let socketB;
  let socketC;
  let activeCallDoc;

  function makeCallDoc(overrides = {}) {
    return {
      _id: { toString: () => ACTIVE_CALL_ID },
      caller: { toString: () => USER_A },
      receiver: { toString: () => USER_B },
      chat: { toString: () => CHAT_ID },
      type: 'audio',
      status: 'ringing',
      participants: [
        { user: { toString: () => USER_A }, status: 'joined' },
        { user: { toString: () => USER_B }, status: 'ringing' }
      ],
      save: jest.fn().mockResolvedValue(true),
      ...overrides
    };
  }

  beforeEach(() => {
    jest.clearAllMocks();
    io = new MockServer();
    socketA = new MockSocket('sock-a', USER_A, io, 'Alice');
    socketB = new MockSocket('sock-b', USER_B, io, 'Bob');
    socketC = new MockSocket('sock-c', USER_C, io, 'Eve');

    activeCallDoc = makeCallDoc();
    mockCallLogModel.findById.mockImplementation((id) => {
      const doc = id === ACTIVE_CALL_ID ? activeCallDoc : null;
      const query = Promise.resolve(doc);
      query.lean = async () => doc;
      return query;
    });

    registerCallHandlers(io, socketA);
    registerCallHandlers(io, socketB);
    registerCallHandlers(io, socketC);

    // Simulate active call room with userA and userB
    socketA.join(`call:${ACTIVE_CALL_ID}`);
    socketB.join(`call:${ACTIVE_CALL_ID}`);
  });

  describe('1. Unauthorized third-party (userC) rejection', () => {
    test('rejects call:offer from userC without relaying to userB', async () => {
      socketC.trigger('call:offer', {
        callId: ACTIVE_CALL_ID,
        offer: { type: 'offer', sdp: 'forged-sdp' },
        to: USER_B
      });
      await flushAsync();

      expect(socketB.emitted.filter((e) => e.event === 'call:offer')).toHaveLength(0);
      expect(socketA.emitted.filter((e) => e.event === 'call:offer')).toHaveLength(0);
    });

    test('rejects call:answer from userC without relaying to userA or userB', async () => {
      socketC.trigger('call:answer', {
        callId: ACTIVE_CALL_ID,
        answer: { type: 'answer', sdp: 'forged-answer' },
        to: USER_A
      });
      await flushAsync();

      expect(socketA.emitted.filter((e) => e.event === 'call:answer')).toHaveLength(0);
      expect(socketB.emitted.filter((e) => e.event === 'call:answer')).toHaveLength(0);
    });

    test('rejects call:ice-candidate from userC (targeted and room broadcast)', async () => {
      socketC.trigger('call:ice-candidate', {
        callId: ACTIVE_CALL_ID,
        candidate: { candidate: 'candidate:forged-targeted' },
        to: USER_B
      });
      socketC.trigger('call:ice-candidate', {
        callId: ACTIVE_CALL_ID,
        candidate: { candidate: 'candidate:forged-broadcast' }
      });
      await flushAsync();

      expect(socketB.emitted.filter((e) => e.event === 'call:ice-candidate')).toHaveLength(0);
      expect(socketA.emitted.filter((e) => e.event === 'call:ice-candidate')).toHaveLength(0);
    });

    test('rejects call:accept from userC without notifying userA or mutating callLog', async () => {
      socketC.trigger('call:accept', {
        callId: ACTIVE_CALL_ID,
        answer: { type: 'answer', sdp: 'forged' }
      });
      await flushAsync();

      expect(socketA.emitted.filter((e) => e.event === 'call:accepted')).toHaveLength(0);
      expect(socketC.rooms.has(`call:${ACTIVE_CALL_ID}`)).toBe(false);
      expect(activeCallDoc.save).not.toHaveBeenCalled();
    });

    test('rejects call:reject from userC without ending call or notifying participants', async () => {
      socketC.trigger('call:reject', {
        callId: ACTIVE_CALL_ID,
        reason: 'declined'
      });
      await flushAsync();

      expect(socketA.emitted.filter((e) => e.event === 'call:ended')).toHaveLength(0);
      expect(socketB.emitted.filter((e) => e.event === 'call:ended')).toHaveLength(0);
      expect(activeCallDoc.save).not.toHaveBeenCalled();
    });

    test('rejects call:join from userC without joining room or notifying participants', async () => {
      socketC.trigger('call:join', { callId: ACTIVE_CALL_ID });
      await flushAsync();

      expect(socketC.rooms.has(`call:${ACTIVE_CALL_ID}`)).toBe(false);
      expect(socketC.emitted.filter((e) => e.event === 'call:joined')).toHaveLength(0);
      expect(socketA.emitted.filter((e) => e.event === 'call:user-joined')).toHaveLength(0);
      expect(socketB.emitted.filter((e) => e.event === 'call:user-joined')).toHaveLength(0);
    });

    test('rejects call:toggle-video from userC without broadcasting to userA or userB', async () => {
      socketC.trigger('call:toggle-video', { callId: ACTIVE_CALL_ID, enabled: false });
      await flushAsync();

      expect(socketA.emitted.filter((e) => e.event === 'call:video-toggled')).toHaveLength(0);
      expect(socketB.emitted.filter((e) => e.event === 'call:video-toggled')).toHaveLength(0);
    });

    test('rejects call:toggle-audio from userC without broadcasting to userA or userB', async () => {
      socketC.trigger('call:toggle-audio', { callId: ACTIVE_CALL_ID, enabled: false });
      await flushAsync();

      expect(socketA.emitted.filter((e) => e.event === 'call:audio-toggled')).toHaveLength(0);
      expect(socketB.emitted.filter((e) => e.event === 'call:audio-toggled')).toHaveLength(0);
    });
  });

  describe('2. Authorized participant (userA, userB) signaling relay', () => {
    test('relays call:offer from userA to userB with callId and from', async () => {
      const offer = { type: 'offer', sdp: 'v=0\r\noffer-sdp' };
      socketA.trigger('call:offer', {
        callId: ACTIVE_CALL_ID,
        offer,
        to: USER_B
      });
      await flushAsync();

      const relayed = socketB.emitted.find((e) => e.event === 'call:offer');
      expect(relayed).toBeDefined();
      expect(relayed.payload).toEqual({
        callId: ACTIVE_CALL_ID,
        offer,
        from: USER_A
      });
    });

    test('relays call:answer from userB to userA with callId and from', async () => {
      const answer = { type: 'answer', sdp: 'v=0\r\nanswer-sdp' };
      socketB.trigger('call:answer', {
        callId: ACTIVE_CALL_ID,
        answer,
        to: USER_A
      });
      await flushAsync();

      const relayed = socketA.emitted.find((e) => e.event === 'call:answer');
      expect(relayed).toBeDefined();
      expect(relayed.payload).toEqual({
        callId: ACTIVE_CALL_ID,
        answer,
        from: USER_B
      });
    });

    test('relays call:ice-candidate between userA and userB with callId and from', async () => {
      const candidate1 = { candidate: 'candidate:1 1 UDP 2122252543 10.0.0.1 12345 typ host' };
      socketA.trigger('call:ice-candidate', {
        callId: ACTIVE_CALL_ID,
        candidate: candidate1,
        to: USER_B
      });
      await flushAsync();

      const relayedToB = socketB.emitted.find((e) => e.event === 'call:ice-candidate');
      expect(relayedToB).toBeDefined();
      expect(relayedToB.payload).toEqual({
        callId: ACTIVE_CALL_ID,
        candidate: candidate1,
        from: USER_A
      });

      const candidate2 = { candidate: 'candidate:2 1 UDP 2122252543 10.0.0.2 54321 typ host' };
      socketB.trigger('call:ice-candidate', {
        callId: ACTIVE_CALL_ID,
        candidate: candidate2
      });
      await flushAsync();

      const relayedToA = socketA.emitted.find((e) => e.event === 'call:ice-candidate');
      expect(relayedToA).toBeDefined();
      expect(relayedToA.payload).toEqual({
        callId: ACTIVE_CALL_ID,
        candidate: candidate2,
        from: USER_B
      });
    });

    test('broadcasts call:video-toggled from userA to userB with callId, userId, enabled', async () => {
      socketA.trigger('call:toggle-video', { callId: ACTIVE_CALL_ID, enabled: false });
      await flushAsync();

      const toggled = socketB.emitted.find((e) => e.event === 'call:video-toggled');
      expect(toggled).toBeDefined();
      expect(toggled.payload).toEqual({
        callId: ACTIVE_CALL_ID,
        userId: USER_A,
        enabled: false
      });

      // Verify userA does not receive their own toggle
      expect(socketA.emitted.filter((e) => e.event === 'call:video-toggled')).toHaveLength(0);
    });

    test('broadcasts call:video-toggled from userB to userA with callId, userId, enabled', async () => {
      socketB.trigger('call:toggle-video', { callId: ACTIVE_CALL_ID, enabled: true });
      await flushAsync();

      const toggled = socketA.emitted.find((e) => e.event === 'call:video-toggled');
      expect(toggled).toBeDefined();
      expect(toggled.payload).toEqual({
        callId: ACTIVE_CALL_ID,
        userId: USER_B,
        enabled: true
      });
    });

    test('broadcasts call:audio-toggled from userA to userB with callId, userId, enabled', async () => {
      socketA.trigger('call:toggle-audio', { callId: ACTIVE_CALL_ID, enabled: false });
      await flushAsync();

      const toggled = socketB.emitted.find((e) => e.event === 'call:audio-toggled');
      expect(toggled).toBeDefined();
      expect(toggled.payload).toEqual({
        callId: ACTIVE_CALL_ID,
        userId: USER_A,
        enabled: false
      });

      // Verify userA does not receive their own toggle
      expect(socketA.emitted.filter((e) => e.event === 'call:audio-toggled')).toHaveLength(0);
    });

    test('broadcasts call:audio-toggled from userB to userA with callId, userId, enabled', async () => {
      socketB.trigger('call:toggle-audio', { callId: ACTIVE_CALL_ID, enabled: true });
      await flushAsync();

      const toggled = socketA.emitted.find((e) => e.event === 'call:audio-toggled');
      expect(toggled).toBeDefined();
      expect(toggled.payload).toEqual({
        callId: ACTIVE_CALL_ID,
        userId: USER_B,
        enabled: true
      });
    });
  });

  describe('3. Malformed or missing callId handling', () => {
    const invalidPayloads = [
      undefined,
      null,
      {},
      { callId: '' },
      { callId: null },
      { callId: 'not-a-valid-objectid' },
      { callId: 12345 }
    ];

    const events = [
      'call:join',
      'call:leave',
      'call:offer',
      'call:answer',
      'call:ice-candidate',
      'call:accept',
      'call:reject',
      'call:end',
      'call:toggle-video',
      'call:toggle-audio'
    ];

    test.each(events)('%s safely rejects malformed/missing callId without throwing', async (eventName) => {
      for (const payload of invalidPayloads) {
        const enriched =
          payload && typeof payload === 'object'
            ? { ...payload, to: USER_B, offer: { type: 'offer' }, answer: { type: 'answer' }, candidate: { candidate: 'x' }, enabled: true }
            : payload;

        expect(() => socketA.trigger(eventName, enriched)).not.toThrow();
      }
      await flushAsync();

      // Ensure nothing was relayed to userB
      expect(
        socketB.emitted.filter((e) =>
          ['call:offer', 'call:answer', 'call:ice-candidate', 'call:accepted', 'call:user-joined', 'call:video-toggled', 'call:audio-toggled'].includes(e.event)
        )
      ).toHaveLength(0);
    });

    const toggleInvalidEnabledPayloads = [
      { callId: ACTIVE_CALL_ID, enabled: 'true' },
      { callId: ACTIVE_CALL_ID, enabled: 1 },
      { callId: ACTIVE_CALL_ID, enabled: null },
      { callId: ACTIVE_CALL_ID, enabled: undefined },
      { callId: ACTIVE_CALL_ID, enabled: {} },
      { callId: ACTIVE_CALL_ID } // missing enabled
    ];

    const toggleEvents = ['call:toggle-video', 'call:toggle-audio'];

    test.each(toggleEvents)('%s safely rejects non-boolean enabled without throwing or emitting', async (eventName) => {
      for (const payload of toggleInvalidEnabledPayloads) {
        expect(() => socketA.trigger(eventName, payload)).not.toThrow();
      }
      await flushAsync();

      // Ensure nothing was relayed to userB
      expect(
        socketB.emitted.filter((e) =>
          ['call:video-toggled', 'call:audio-toggled'].includes(e.event)
        )
      ).toHaveLength(0);
    });
  });

  describe('4. call:reject emits call:ended with reason declined', () => {
    test('authorized receiver rejecting call emits call:ended with reason: "declined" to both participants', async () => {
      socketB.trigger('call:reject', {
        callId: ACTIVE_CALL_ID,
        reason: 'declined'
      });
      await flushAsync();

      const endedA = socketA.emitted.find((e) => e.event === 'call:ended');
      const endedB = socketB.emitted.find((e) => e.event === 'call:ended');

      expect(endedA).toBeDefined();
      expect(endedA.payload.callId).toBe(ACTIVE_CALL_ID);
      expect(endedA.payload.reason).toBe('declined');
      expect(endedA.payload.endedBy).toBe(USER_B);

      expect(endedB).toBeDefined();
      expect(endedB.payload.callId).toBe(ACTIVE_CALL_ID);
      expect(endedB.payload.reason).toBe('declined');
      expect(endedB.payload.endedBy).toBe(USER_B);
    });
  });
});
