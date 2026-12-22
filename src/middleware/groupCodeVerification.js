/**
 * Group Code Verification Middleware
 * 
 * Verifies 8-character alphanumeric codes for private groups
 * 
 * @module middleware/groupCodeVerification
 */

const Group = require('../models/Group');
const GroupMember = require('../models/GroupMember');
const { NotFoundError, ValidationError, ForbiddenError } = require('../utils/errors');
const logger = require('../utils/logger');

/**
 * Verify group code for private groups
 */
async function verifyGroupCode(req, res, next) {
  try {
    const groupId = req.params.groupId || req.params.id;
    const { code } = req.body;
    
    // Find group
    const group = await Group.findById(groupId);
    
    if (!group) {
      throw new NotFoundError('Group not found');
    }
    
    // If group is public, no code needed
    if (group.type === 'public') {
      logger.info('Public group, skipping code verification', { groupId });
      return next();
    }

    // Allow group owners/admins to add members directly without requiring uniqueCode
    const requesterId = req.user?.id || req.user?._id;
    if (requesterId) {
      if (String(group.owner) === String(requesterId)) {
        return next();
      }
      const requesterMembership = await GroupMember.findOne({
        group: groupId,
        user: requesterId,
        role: { $in: ['owner', 'admin'] },
        isBanned: { $ne: true }
      }).select('_id').lean();
      if (requesterMembership) {
        return next();
      }
    }
    
    // Private group requires code
    if (!code) {
      throw new ValidationError('Group code is required for private groups');
    }
    
    // Verify code (case-insensitive)
    if (code.toUpperCase() !== group.uniqueCode) {
      logger.warn('Invalid group code attempt', { 
        groupId, 
        userId: req.user.id,
        attemptedCode: code.toUpperCase()
      });
      throw new ForbiddenError('Invalid group code');
    }
    
    logger.info('Group code verified successfully', { 
      groupId, 
      userId: req.user.id 
    });
    
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = {
  verifyGroupCode
};
