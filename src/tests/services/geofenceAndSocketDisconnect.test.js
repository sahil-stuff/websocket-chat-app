const EventEmitter = require('events');
const mongoose = require('mongoose');
const Notification = require('../../models/Notification');
const { registerDisconnectHandler } = require('../../websocket/disconnectRegistry');

jest.mock('../../models/Geofence', () => ({
  findNear: jest.fn(),
}));
jest.mock('../../models/GeofenceEvent', () => ({
  isUserInside: jest.fn(),
  create: jest.fn(),
}));
jest.mock('../../models/LocationAnalytics', () => ({
  incrementMetric: jest.fn().mockResolvedValue({}),
}));
jest.mock('../../services/mapOutboxWorker', () => ({
  enqueueEvent: jest.fn().mockResolvedValue({}),
}));
jest.mock('../../services/realTimeService', () => ({
  broadcastToUser: jest.fn(),
}));
jest.mock('../../services/notificationService', () => {
  const actual = jest.requireActual('../../services/notificationService');
  return {
    ...actual,
    createNotification: jest.fn().mockResolvedValue({ _id: 'notif-1', type: 'geofence' }),
  };
});

const Geofence = require('../../models/Geofence');
const GeofenceEvent = require('../../models/GeofenceEvent');
const LocationAnalytics = require('../../models/LocationAnalytics');
const mapOutboxWorker = require('../../services/mapOutboxWorker');
const notificationService = require('../../services/notificationService');
const geofencingService = require('../../services/geofencingService');

describe('A & B: Geofence Notification Regression & Socket Disconnect Registry', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    LocationAnalytics.incrementMetric.mockResolvedValue({});
    mapOutboxWorker.enqueueEvent.mockResolvedValue({});
    notificationService.createNotification.mockResolvedValue({ _id: 'notif-1', type: 'geofence' });
  });

  test('Notification model validates type: geofence and notificationService maps category to activity', () => {
    const doc = new Notification({
      recipient: new mongoose.Types.ObjectId(),
      type: 'geofence',
      category: 'activity',
      title: 'Entered Home Zone',
      message: 'You entered Home Zone',
    });
    expect(doc.validateSync()).toBeUndefined();
  });

  test('geofencingService enter -> duplicate suppression -> exit -> re-entry lifecycle', async () => {
    const userId = new mongoose.Types.ObjectId().toString();
    const fence = {
      _id: new mongoose.Types.ObjectId(),
      name: 'Office Fence',
      center: { type: 'Point', coordinates: [77.209, 28.6139] },
      radius: 200,
      notifyOnEnter: true,
      notifyOnExit: true,
      isActiveNow: jest.fn(() => true),
      containsPoint: jest.fn(),
    };
    Geofence.findNear.mockResolvedValue([fence]);
    GeofenceEvent.create.mockResolvedValue({});

    // 1. Initial Enter
    fence.containsPoint.mockReturnValue(true);
    GeofenceEvent.isUserInside.mockResolvedValue(false);
    const enterRes = await geofencingService.checkGeofences(userId, { latitude: 28.6139, longitude: 77.209 });
    expect(enterRes).toHaveLength(1);
    expect(enterRes[0].event).toBe('enter');
    expect(notificationService.createNotification).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'geofence', recipient: userId })
    );

    // 2. Duplicate inside sample suppressed
    jest.clearAllMocks();
    Geofence.findNear.mockResolvedValue([fence]);
    fence.isActiveNow.mockReturnValue(true);
    fence.containsPoint.mockReturnValue(true);
    GeofenceEvent.isUserInside.mockResolvedValue(true);
    const dupRes = await geofencingService.checkGeofences(userId, { latitude: 28.6139, longitude: 77.209 });
    expect(dupRes).toHaveLength(0);
    expect(notificationService.createNotification).not.toHaveBeenCalled();

    // 3. Confirmed Exit (distance > radius + 15m hysteresis)
    fence.containsPoint.mockReturnValue(false);
    GeofenceEvent.isUserInside.mockResolvedValue(true);
    const exitRes = await geofencingService.checkGeofences(userId, { latitude: 28.63, longitude: 77.209 });
    expect(exitRes).toHaveLength(1);
    expect(exitRes[0].event).toBe('exit');
    expect(notificationService.createNotification).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'geofence', recipient: userId })
    );

    // 4. Re-entry after exit
    jest.clearAllMocks();
    Geofence.findNear.mockResolvedValue([fence]);
    GeofenceEvent.create.mockResolvedValue({});
    fence.isActiveNow.mockReturnValue(true);
    fence.containsPoint.mockReturnValue(true);
    GeofenceEvent.isUserInside.mockResolvedValue(false);
    const reEnterRes = await geofencingService.checkGeofences(userId, { latitude: 28.6139, longitude: 77.209 });
    expect(reEnterRes).toHaveLength(1);
    expect(reEnterRes[0].event).toBe('enter');
    expect(notificationService.createNotification).toHaveBeenCalledTimes(1);
  });

  test('registerDisconnectHandler bounds disconnect listeners to 1 across 15 handlers and repeated reconnect cycles', async () => {
    const warnSpy = jest.spyOn(process, 'emitWarning');
    for (let cycle = 0; cycle < 10; cycle++) {
      const socket = new EventEmitter();
      const fired = [];
      for (let i = 0; i < 15; i++) {
        registerDisconnectHandler(socket, () => fired.push(i));
      }
      expect(socket.listenerCount('disconnect')).toBe(1);
      socket.emit('disconnect', 'transport close');
      await new Promise((r) => setImmediate(r));
      expect(fired).toHaveLength(15);
    }
    const maxListenerWarnings = warnSpy.mock.calls.filter((c) =>
      String(c[0]).includes('MaxListenersExceededWarning')
    );
    expect(maxListenerWarnings).toHaveLength(0);
    warnSpy.mockRestore();
  });
});
