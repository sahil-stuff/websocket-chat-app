/**
 * Dating WebSocket Handlers
 * 
 * Handles real-time events for dating features
 * 
 * @module websocket/datingHandlers
 */

const logger = require('../utils/logger');

/**
 * Initialize dating event handlers
 * This is called once when the WebSocket server starts
 */
function initializeDatingHandlers(io) {
  logger.info('Dating WebSocket handlers initialized');
  
  // Store io instance globally for use by services
  global.datingIO = io;
}

/**
 * Emit like received event
 */
function emitLikeReceived(io, targetProfileId, likerProfile, isSuperLike = false) {
  try {
    // Get target profile's main profile ID to find their socket
    const DatingProfile = require('../models/DatingProfile');
    DatingProfile.findById(targetProfileId)
      .then(targetProfile => {
        if (targetProfile && targetProfile.mainProfile) {
          const eventName = isSuperLike ? 'dating:super_like_received' : 'dating:like_received';
          
          io.to(`user:${targetProfile.mainProfile}`).emit(eventName, {
            profile: {
              _id: likerProfile._id,
              displayName: likerProfile.displayName,
              age: likerProfile.age,
              gender: likerProfile.gender,
              photos: likerProfile.photos,
              isVerified: likerProfile.isVerified
            },
            isSuperLike,
            timestamp: new Date()
          });
          
          logger.info(`${isSuperLike ? 'Super like' : 'Like'} received event emitted`, {
            targetProfileId,
            likerProfileId: likerProfile._id
          });
        }
      })
      .catch(error => {
        logger.error('Failed to emit like received event', { error: error.message });
      });
  } catch (error) {
    logger.error('Error in emitLikeReceived', { error: error.message });
  }
}

/**
 * Emit match event
 */
function emitMatch(io, profile1Id, profile2Id, matchData) {
  try {
    const DatingProfile = require('../models/DatingProfile');
    
    // Emit to both users
    Promise.all([
      DatingProfile.findById(profile1Id),
      DatingProfile.findById(profile2Id)
    ]).then(([profile1, profile2]) => {
      if (profile1 && profile2) {
        // Emit to profile1
        io.to(`user:${profile1.mainProfile}`).emit('dating:match', {
          match: matchData,
          profile: {
            _id: profile2._id,
            displayName: profile2.displayName,
            age: profile2.age,
            gender: profile2.gender,
            photos: profile2.photos,
            isVerified: profile2.isVerified
          },
          timestamp: new Date()
        });
        
        // Emit to profile2
        io.to(`user:${profile2.mainProfile}`).emit('dating:match', {
          match: matchData,
          profile: {
            _id: profile1._id,
            displayName: profile1.displayName,
            age: profile1.age,
            gender: profile1.gender,
            photos: profile1.photos,
            isVerified: profile1.isVerified
          },
          timestamp: new Date()
        });
        
        logger.info('Match event emitted', {
          profile1Id,
          profile2Id,
          matchId: matchData._id
        });
      }
    }).catch(error => {
      logger.error('Failed to emit match event', { error: error.message });
    });
  } catch (error) {
    logger.error('Error in emitMatch', { error: error.message });
  }
}

/**
 * Emit profile view event
 */
function emitProfileView(io, targetProfileId, viewerProfile) {
  try {
    const DatingProfile = require('../models/DatingProfile');
    
    DatingProfile.findById(targetProfileId)
      .then(targetProfile => {
        if (targetProfile && targetProfile.mainProfile) {
          io.to(`user:${targetProfile.mainProfile}`).emit('dating:profile_view', {
            profile: {
              _id: viewerProfile._id,
              displayName: viewerProfile.displayName,
              age: viewerProfile.age,
              gender: viewerProfile.gender,
              photos: viewerProfile.photos,
              isVerified: viewerProfile.isVerified
            },
            timestamp: new Date()
          });
          
          logger.info('Profile view event emitted', {
            targetProfileId,
            viewerProfileId: viewerProfile._id
          });
        }
      })
      .catch(error => {
        logger.error('Failed to emit profile view event', { error: error.message });
      });
  } catch (error) {
    logger.error('Error in emitProfileView', { error: error.message });
  }
}

module.exports = {
  initializeDatingHandlers,
  emitLikeReceived,
  emitMatch,
  emitProfileView
};
