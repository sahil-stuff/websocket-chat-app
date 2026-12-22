const voiceChannelService = require('../services/voiceChannelService');

/**
 * Get all voice channels
 */
async function getChannels(req, res, next) {
  try {
    const filters = { ...req.query, userId: req.user?.id };
    const channels = await voiceChannelService.getVoiceChannels(filters);
    res.json({ success: true, data: channels });
  } catch (error) {
    next(error);
  }
}

/**
 * Create voice channel
 */
async function createChannel(req, res, next) {
  try {
    const userId = req.user.id;
    const channel = await voiceChannelService.createVoiceChannel(userId, req.body);
    res.status(201).json({ success: true, data: channel });
  } catch (error) {
    next(error);
  }
}

/**
 * Get channel by ID
 */
async function getChannel(req, res, next) {
  try {
    const { id } = req.params;
    const channel = await voiceChannelService.getVoiceChannelById(id);
    res.json({ success: true, data: channel });
  } catch (error) {
    next(error);
  }
}

/**
 * Update channel
 */
async function updateChannel(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const channel = await voiceChannelService.updateVoiceChannel(id, userId, req.body);
    res.json({ success: true, data: channel });
  } catch (error) {
    next(error);
  }
}

/**
 * Delete channel
 */
async function deleteChannel(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    await voiceChannelService.deleteVoiceChannel(id, userId);
    res.json({ success: true, message: 'Channel deleted successfully' });
  } catch (error) {
    next(error);
  }
}

/**
 * Join channel
 */
async function joinChannel(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const channel = await voiceChannelService.joinVoiceChannel(id, userId);
    res.json({ success: true, data: channel });
  } catch (error) {
    next(error);
  }
}

/**
 * Leave channel
 */
async function leaveChannel(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const channel = await voiceChannelService.leaveVoiceChannel(id, userId);
    res.json({ success: true, data: channel });
  } catch (error) {
    next(error);
  }
}

/**
 * Join by code
 */
async function joinByCode(req, res, next) {
  try {
    const { code } = req.body;
    const userId = req.user.id;
    const channel = await voiceChannelService.joinByCode(code, userId);
    res.json({ success: true, data: channel });
  } catch (error) {
    next(error);
  }
}

/**
 * Invite user
 */
async function inviteUser(req, res, next) {
  try {
    const { id } = req.params;
    const { userId: inviteeId } = req.body;
    const inviterId = req.user.id;
    const invitation = await voiceChannelService.createInvitation(id, inviterId, inviteeId);
    res.json({ success: true, data: invitation });
  } catch (error) {
    next(error);
  }
}

/**
 * Get invitations
 */
async function getInvitations(req, res, next) {
  try {
    const userId = req.user.id;
    const invitations = await voiceChannelService.getInvitations(userId);
    res.json({ success: true, data: invitations });
  } catch (error) {
    next(error);
  }
}

/**
 * Accept invitation
 */
async function acceptInvitation(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const channel = await voiceChannelService.acceptInvitation(id, userId);
    res.json({ success: true, data: channel });
  } catch (error) {
    next(error);
  }
}

/**
 * Decline invitation
 */
async function declineInvitation(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    await voiceChannelService.declineInvitation(id, userId);
    res.json({ success: true, message: 'Invitation declined' });
  } catch (error) {
    next(error);
  }
}

/**
 * Bookmark channel
 */
async function bookmarkChannel(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const bookmark = await voiceChannelService.bookmarkChannel(id, userId);
    res.json({ success: true, data: bookmark });
  } catch (error) {
    next(error);
  }
}

/**
 * Remove bookmark
 */
async function unbookmarkChannel(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    await voiceChannelService.unbookmarkChannel(id, userId);
    res.json({ success: true, message: 'Bookmark removed' });
  } catch (error) {
    next(error);
  }
}

/**
 * Get bookmarks
 */
async function getBookmarks(req, res, next) {
  try {
    const userId = req.user.id;
    const channels = await voiceChannelService.getBookmarkedChannels(userId);
    res.json({ success: true, data: channels });
  } catch (error) {
    next(error);
  }
}

/**
 * Moderate user
 */
async function moderateUser(req, res, next) {
  try {
    const { id } = req.params;
    const { action, userId: targetUserId, reason } = req.body;
    const moderatorId = req.user.id;
    const channel = await voiceChannelService.moderateUser(id, moderatorId, targetUserId, action, reason);
    res.json({ success: true, data: channel });
  } catch (error) {
    next(error);
  }
}

/**
 * Get activity log
 */
async function getActivity(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const filters = req.query;
    const activities = await voiceChannelService.getChannelActivity(id, userId, filters);
    res.json({ success: true, data: activities });
  } catch (error) {
    next(error);
  }
}

/**
 * Get by category
 */
async function getByCategory(req, res, next) {
  try {
    const { category } = req.params;
    const channels = await voiceChannelService.getChannelsByCategory(category);
    res.json({ success: true, data: channels });
  } catch (error) {
    next(error);
  }
}

/**
 * Search by tags
 */
async function searchByTags(req, res, next) {
  try {
    const { tags } = req.query;
    const tagArray = tags ? tags.split(',') : [];
    const channels = await voiceChannelService.searchChannelsByTags(tagArray);
    res.json({ success: true, data: channels });
  } catch (error) {
    next(error);
  }
}

/**
 * Get online friends
 */
async function getOnlineFriends(req, res, next) {
  try {
    const userId = req.user.id;
    const friends = await voiceChannelService.getOnlineFriends(userId);
    res.json({ success: true, data: friends });
  } catch (error) {
    next(error);
  }
}

/**
 * End channel for all participants
 */
async function endChannel(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const result = await voiceChannelService.endChannelForAll(id, userId);
    res.json({ 
      success: true, 
      message: 'Channel ended for all participants',
      data: result.channel 
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getChannels,
  createChannel,
  getChannel,
  updateChannel,
  deleteChannel,
  joinChannel,
  leaveChannel,
  joinByCode,
  inviteUser,
  getInvitations,
  acceptInvitation,
  declineInvitation,
  bookmarkChannel,
  unbookmarkChannel,
  getBookmarks,
  moderateUser,
  getActivity,
  getByCategory,
  searchByTags,
  getOnlineFriends,
  endChannel
};
