const EventEmitter = require('events');

jest.mock('../../models', () => ({
  Business: {
    findById: jest.fn(),
  },
  Promotion: {
    findById: jest.fn(),
  },
}));

jest.mock('../../models/Business', () => {
  const mockModel = jest.fn().mockImplementation(function (data) {
    Object.assign(this, data);
    this._id = this._id || 'biz-new-1';
    this.__v = 0;
    this.save = jest.fn().mockResolvedValue(this);
    this.toObject = jest.fn(() => ({ ...this }));
  });
  mockModel.findById = jest.fn();
  mockModel.findOne = jest.fn();
  return mockModel;
});

jest.mock('../../models/Review', () => ({}));

const { Business: ModelsBusiness } = require('../../models');
const BusinessModel = require('../../models/Business');
const businessHandlers = require('../../websocket/businessHandlers');
const businessService = require('../../services/businessService');
const businessController = require('../../controllers/businessController');

describe('Phase D P1.02 Business Security, Concurrency & Real-Time Consistency', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    BusinessModel.mockImplementation(function (data) {
      Object.assign(this, data);
      this._id = this._id || 'biz-new-1';
      this.__v = 0;
      this.save = jest.fn().mockResolvedValue(this);
      this.toObject = jest.fn(() => ({ ...this }));
    });
  });

  describe('WebSocket businessHandlers business:notify_update', () => {
    test('rejects non-owner with business:error and does not broadcast', async () => {
      const socket = new EventEmitter();
      socket.userId = 'attacker-1';
      socket.join = jest.fn();
      socket.leave = jest.fn();
      const origEmit = socket.emit.bind(socket);
      const emittedToSocket = [];
      socket.emit = (ev, payload) => {
        emittedToSocket.push({ ev, payload });
        return origEmit(ev, payload);
      };

      const roomEmit = jest.fn();
      const io = { to: jest.fn(() => ({ emit: roomEmit })) };

      ModelsBusiness.findById.mockReturnValue({
        select: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue({ _id: 'biz-1', owner: 'owner-1' }),
        }),
      });

      businessHandlers(io, socket);
      await socket.listeners('business:notify_update')[0]({
        businessId: 'biz-1',
        updates: { name: 'Hacked' },
      });

      expect(roomEmit).not.toHaveBeenCalled();
      expect(emittedToSocket).toEqual([
        expect.objectContaining({
          ev: 'business:error',
          payload: expect.objectContaining({ businessId: 'biz-1' }),
        }),
      ]);
    });

    test('allows verified owner to broadcast business:updated', async () => {
      const socket = new EventEmitter();
      socket.userId = 'owner-1';
      socket.join = jest.fn();
      socket.leave = jest.fn();
      const roomEmit = jest.fn();
      const io = { to: jest.fn(() => ({ emit: roomEmit })) };

      ModelsBusiness.findById.mockReturnValue({
        select: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue({ _id: 'biz-1', owner: 'owner-1' }),
        }),
      });

      businessHandlers(io, socket);
      await socket.listeners('business:notify_update')[0]({
        businessId: 'biz-1',
        updates: { name: 'Updated Cafe' },
      });

      expect(io.to).toHaveBeenCalledWith('business:biz-1');
      expect(roomEmit).toHaveBeenCalledWith(
        'business:updated',
        expect.objectContaining({ businessId: 'biz-1', updates: { name: 'Updated Cafe' } })
      );
    });
  });

  describe('businessService ownership, duplicate, and optimistic concurrency', () => {
    test('createBusiness throws 409 on duplicate active listing at same coordinates', async () => {
      BusinessModel.findOne.mockReturnValue({
        lean: jest.fn().mockResolvedValue({ _id: 'existing-biz' }),
      });

      await expect(
        businessService.createBusiness({
          name: 'Cafe One',
          category: 'cafe',
          owner: 'owner-1',
          location: { type: 'Point', coordinates: [77.2, 28.6] },
        })
      ).rejects.toMatchObject({ statusCode: 409 });
    });

    test('updateBusiness throws 403 when non-owner tries to update', async () => {
      BusinessModel.findById.mockResolvedValue({
        _id: 'biz-1',
        owner: 'owner-1',
        isActive: true,
        __v: 0,
      });

      await expect(
        businessService.updateBusiness('biz-1', { name: 'Hijacked' }, 'other-user')
      ).rejects.toMatchObject({ statusCode: 403 });
    });

    test('updateBusiness throws 409 on stale __v version', async () => {
      BusinessModel.findById.mockResolvedValue({
        _id: 'biz-1',
        owner: 'owner-1',
        isActive: true,
        __v: 2,
      });

      await expect(
        businessService.updateBusiness('biz-1', { name: 'Stale', __v: 1 }, 'owner-1')
      ).rejects.toMatchObject({ statusCode: 409 });
    });

    test('deleteBusiness throws 403 when non-owner tries to delete', async () => {
      BusinessModel.findById.mockResolvedValue({
        _id: 'biz-1',
        owner: 'owner-1',
        isActive: true,
      });

      await expect(
        businessService.deleteBusiness('biz-1', 'other-user')
      ).rejects.toMatchObject({ statusCode: 403 });
    });

    test('createBusiness and updateBusiness strip privileged mass-assignment fields', async () => {
      BusinessModel.findOne.mockReturnValue({
        lean: jest.fn().mockResolvedValue(null),
      });

      const created = await businessService.createBusiness({
        name: 'Clean Biz',
        category: 'cafe',
        owner: 'owner-1',
        location: { type: 'Point', coordinates: [77.2, 28.6] },
        isVerified: true,
        isPremium: true,
        rating: 5,
        reviewCount: 999,
      });
      expect(created.isVerified).toBeUndefined();
      expect(created.isPremium).toBeUndefined();
      expect(created.rating).toBeUndefined();
      expect(created.reviewCount).toBeUndefined();

      const doc = {
        _id: 'biz-1',
        owner: 'owner-1',
        isActive: true,
        __v: 0,
        isVerified: false,
        save: jest.fn().mockResolvedValue(true),
      };
      BusinessModel.findById.mockResolvedValue(doc);
      await businessService.updateBusiness(
        'biz-1',
        { name: 'Legit Rename', isVerified: true, isPremium: true, owner: 'attacker', promotions: [] },
        'owner-1'
      );
      expect(doc.name).toBe('Legit Rename');
      expect(doc.isVerified).toBe(false);
      expect(doc.owner).toBe('owner-1');
    });

    test('updateBusiness maps Mongoose VersionError on save() to 409 conflict', async () => {
      const versionErr = new Error('No matching document found');
      versionErr.name = 'VersionError';
      BusinessModel.findById.mockResolvedValue({
        _id: 'biz-1',
        owner: 'owner-1',
        isActive: true,
        __v: 0,
        save: jest.fn().mockRejectedValue(versionErr),
      });

      await expect(
        businessService.updateBusiness('biz-1', { name: 'Concurrent', __v: 0 }, 'owner-1')
      ).rejects.toMatchObject({ statusCode: 409 });
    });
  });

  describe('businessController real-time map event consistency', () => {
    test('updateBusiness emits entity:revoked when mapVisibility becomes false', async () => {
      const roomEmit = jest.fn();
      const io = {
        emit: jest.fn(),
        to: jest.fn(() => ({ emit: roomEmit })),
      };
      const updatedDoc = {
        _id: 'biz-1',
        name: 'Hidden Biz',
        mapVisibility: false,
        isActive: true,
        toObject: () => ({ _id: 'biz-1', name: 'Hidden Biz', mapVisibility: false }),
      };
      BusinessModel.findById.mockResolvedValue({
        _id: 'biz-1',
        owner: 'owner-1',
        isActive: true,
        __v: 0,
        save: jest.fn().mockResolvedValue(updatedDoc),
        toObject: updatedDoc.toObject,
      });

      const req = {
        params: { id: 'biz-1' },
        body: { mapVisibility: false },
        user: { id: 'owner-1' },
        app: { get: jest.fn(() => io) },
      };
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      await businessController.updateBusiness(req, res, jest.fn());

      expect(io.emit).toHaveBeenCalledWith('entity:revoked', { id: 'biz-1', type: 'business' });
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
    });
  });
});

