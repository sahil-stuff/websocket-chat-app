const Community = require('../models/Community');
const crypto = require('crypto');
const { APIError } = require('../utils/errors');

/**
 * Get all communities (with filters)
 */
exports.getCommunities = async (req, res, next) => {
  try {
    const { search, category, isPrivate, sort = '-createdAt', page = 1, limit = 20 } = req.query;
    
    const query = {};
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (category) {
      query.category = category;
    }
    
    if (isPrivate !== undefined) {
      query['settings.isPublic'] = isPrivate === 'false';
    }
    
    const skip = (page - 1) * limit;
    
    const [communities, total] = await Promise.all([
      Community.find(query)
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Community.countDocuments(query)
    ]);
    
    res.json({
      success: true,
      communities,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get user's communities
 */
exports.getMyCommunities = async (req, res, next) => {
  try {
    const communities = await Community.find({
      members: req.user.id
    })
      .populate('owner', 'name photo handle')
      .sort('-createdAt');
    
    res.json({
      success: true,
      communities
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Discover communities
 */
exports.discoverCommunities = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const User = require('../models/User');
    const { toPublicUserDTO } = require('../dtos/PublicUserDTO');

    // Find users who have blocked current user OR are not active
    const blockingOrInactiveUsers = await User.find({
        $or: [
            { accountStatus: { $ne: 'active' } },
            { blockedUsers: userId }
        ]
    }).select('_id');

    const currentUser = await User.findById(userId).select('blockedUsers');
    const blockingOrInactiveIds = blockingOrInactiveUsers.map(u => u._id);
    const myBlockedIds = currentUser?.blockedUsers || [];
    
    // Combine and deduplicate
    const excludedOwnerIds = [...new Set([...blockingOrInactiveIds, ...myBlockedIds])];

    const query = {
      members: { $ne: userId },
      'settings.isPublic': true,
      owner: { $nin: excludedOwnerIds }
    };

    let communities = await Community.find(query)
      .populate('owner', 'name photo avatar handle isOnline lastSeen lastActive privacySettings')
      .sort('-memberCount')
      .limit(20)
      .lean();
    
    // Fetch friend IDs for context
    const friendIds = new Set();
    if (currentUser && currentUser.friends) {
        currentUser.friends.forEach(id => friendIds.add(id.toString()));
    }

    communities = communities.map(community => {
        // Sanitize owner
        if (community.owner) {
            const isSelf = community.owner._id.toString() === userId.toString();
            const isFriend = friendIds.has(community.owner._id.toString());
            community.owner = toPublicUserDTO(community.owner, { isSelf, isFriend });
        }

        // Filter private channels
        if (community.channels) {
            community.channels = community.channels.filter(channel => !channel.isPrivate);
        }
        return community;
    });

    res.json({
      success: true,
      communities
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get single community
 */
exports.getCommunity = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const User = require('../models/User');
    const { toPublicUserDTO } = require('../dtos/PublicUserDTO');

    let community = await Community.findById(req.params.id)
      .populate('owner', 'name avatar photo handle isOnline lastSeen lastActive privacySettings')
      .populate('members', 'name avatar photo handle isOnline lastSeen lastActive privacySettings')
      .lean();
    
    if (!community) {
      throw new APIError('Community not found', 404);
    }
    
    // Fetch friend IDs for context
    let friendIds = new Set();
    if (userId) {
        const currentUser = await User.findById(userId).select('friends').lean();
        if (currentUser && currentUser.friends) {
            currentUser.friends.forEach(id => friendIds.add(id.toString()));
        }
    }

    // Sanitize owner
    if (community.owner) {
        const isSelf = community.owner._id.toString() === userId.toString();
        const isFriend = friendIds.has(community.owner._id.toString());
        community.owner = toPublicUserDTO(community.owner, { isSelf, isFriend });
    }

    // Sanitize members
    if (community.members) {
        community.members = community.members.map(member => {
            if (!member) return member;
            const isSelf = member._id.toString() === userId.toString();
            const isFriend = friendIds.has(member._id.toString());
            return toPublicUserDTO(member, { isSelf, isFriend });
        }).filter(Boolean);
    }

    // Compute membership flags (handling both _id and PublicUserDTO id)
    const isOwner = Boolean(community.owner && String(community.owner._id || community.owner.id || community.owner) === String(userId));
    const isAdmin = isOwner || Boolean(community.admins && community.admins.some(admin => String(admin?._id || admin?.id || admin) === String(userId)));
    const isMember = isOwner || isAdmin || Boolean(community.members && community.members.some(m => String(m?._id || m?.id || m) === String(userId)));

    // Filter private channels
    
    // Find custom roles the user belongs to
    let userCustomRoleIds = new Set();
    if (community.customRoles) {
        community.customRoles.forEach(role => {
            if (role.members && role.members.some(m => m.toString() === userId.toString())) {
                userCustomRoleIds.add(role._id.toString());
            }
        });
    }
    if (community.channels && !isAdmin) {
        community.channels = community.channels.filter(channel => {
            if (!channel.isPrivate) return true;
            // It's private, check allowedRoles
            if (channel.allowedRoles && channel.allowedRoles.length > 0) {
                return channel.allowedRoles.some(roleId => userCustomRoleIds.has(roleId.toString()));
            }
            return false; // private with no roles allowed (should be admin only)
        });
    }

    community.isOwner = isOwner;
    community.isAdmin = isAdmin;
    community.isMember = isMember;
    community.joined = isMember;

    res.json({
      success: true,
      community
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create community
 */
exports.createCommunity = async (req, res, next) => {
  try {
    const { name, description, category, isPrivate, handle } = req.body;
    
    // Generate handle if not provided
    let communityHandle = (handle || name || 'community').toLowerCase().replace(/[^a-z0-9_-]/g, '_').substring(0, 30);
    if (communityHandle.length < 3) {
      communityHandle = (communityHandle + '_grp').substring(0, 30);
    }
    const uniqueCode = (req.body.uniqueCode || crypto.randomBytes(4).toString('hex')).toUpperCase();
    
    const community = await Community.create({
      name,
      handle: communityHandle,
      uniqueCode,
      description,
      category: category || 'other',
      settings: {
        isPublic: isPrivate === undefined ? true : !isPrivate
      },
      owner: req.user.id,
      members: [req.user.id],
      admins: [req.user.id]
    });
    
    await community.populate('owner', 'name avatar handle');
    
    res.status(201).json({
      success: true,
      community
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update community
 */
exports.updateCommunity = async (req, res, next) => {
  try {
    const community = await Community.findById(req.params.id);
    
    if (!community) {
      throw new APIError('Community not found', 404);
    }
    
    // Compute membership & authorization flags
    const isOwner = String(community.owner) === String(req.user.id);
    const isAdmin = isOwner || community.admins.some(id => String(id) === String(req.user.id));
    const isMember = isOwner || isAdmin || community.members.some(id => String(id) === String(req.user.id));

    if (!isAdmin) {
      throw new APIError('Not authorized to update this community', 403);
    }
    
    const { name, description, category, isPrivate, icon, coverImage } = req.body;
    
    if (name) community.name = name;
    if (description !== undefined) community.description = description;
    if (category) community.category = category;
    if (isPrivate !== undefined) {
      if (!community.settings) community.settings = {};
      community.settings.isPublic = !isPrivate;
    }
    if (icon) community.icon = icon;
    if (coverImage) community.coverImage = coverImage;
    
    await community.save();

    const communityObj = community.toObject();
    communityObj.isOwner = isOwner;
    communityObj.isAdmin = isAdmin;
    communityObj.isMember = isMember;
    communityObj.joined = isMember;

    res.json({
      success: true,
      community: communityObj
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete community
 */
exports.deleteCommunity = async (req, res, next) => {
  try {
    const community = await Community.findById(req.params.id);
    
    if (!community) {
      throw new APIError('Community not found', 404);
    }
    
    // Only owner can delete
    if (String(community.owner) !== String(req.user.id)) {
      throw new APIError('Not authorized to delete this community', 403);
    }
    
    await community.deleteOne();
    
    res.json({
      success: true,
      message: 'Community deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Join community
 */
exports.joinCommunity = async (req, res, next) => {
  try {
    const community = await Community.findById(req.params.id);
    
    if (!community) {
      throw new APIError('Community not found', 404);
    }
    
    if (typeof community.isUserBanned === 'function' && community.isUserBanned(req.user.id)) {
      throw new APIError('You are banned from this community', 403);
    }

    if (community.settings && community.settings.isPublic === false) {
      const suppliedCode = (req.body?.uniqueCode || req.body?.code || req.body?.inviteCode || '').toString().trim().toUpperCase();
      if (!suppliedCode || suppliedCode !== String(community.uniqueCode || '').toUpperCase()) {
        throw new APIError('Invite code required to join private community', 403);
      }
    }

    if (community.members.some(id => String(id) === String(req.user.id))) {
      throw new APIError('Already a member of this community', 400);
    }
    
    community.members.push(req.user.id);
    community.memberCount = community.members.length;
    await community.save();
    
    res.json({
      success: true,
      message: 'Joined community successfully'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Leave community
 */
exports.leaveCommunity = async (req, res, next) => {
  try {
    const community = await Community.findById(req.params.id);
    
    if (!community) {
      throw new APIError('Community not found', 404);
    }
    
    if (!community.members.some(id => String(id) === String(req.user.id))) {
      throw new APIError('Not a member of this community', 400);
    }
    
    // Can't leave if owner
    if (String(community.owner) === String(req.user.id)) {
      throw new APIError('Owner cannot leave community. Transfer ownership or delete the community.', 400);
    }
    
    community.members = community.members.filter(id => id.toString() !== req.user.id);
    community.admins = community.admins.filter(id => id.toString() !== req.user.id);
    community.memberCount = community.members.length;
    await community.save();
    
    res.json({
      success: true,
      message: 'Left community successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = exports;
