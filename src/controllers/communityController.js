const Community = require('../models/Community');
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
    const communities = await Community.find({
      members: { $ne: req.user.id },
      'settings.isPublic': true
    })
      .populate('owner', 'name photo handle')
      .sort('-memberCount')
      .limit(20);
    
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
    const community = await Community.findById(req.params.id)
      .populate('owner', 'name avatar handle')
      .populate('members', 'name avatar handle');
    
    if (!community) {
      throw new APIError('Community not found', 404);
    }
    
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
    const communityHandle = handle || name.toLowerCase().replace(/[^a-z0-9]/g, '_').substring(0, 30);
    
    const community = await Community.create({
      name,
      handle: communityHandle,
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
    
    // Check if user is admin
    if (!community.admins.includes(req.user.id)) {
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
    
    res.json({
      success: true,
      community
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
    
    // Only creator can delete
    if (community.creator.toString() !== req.user.id) {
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
    
    if (community.members.includes(req.user.id)) {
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
    
    if (!community.members.includes(req.user.id)) {
      throw new APIError('Not a member of this community', 400);
    }
    
    // Can't leave if creator
    if (community.creator.toString() === req.user.id) {
      throw new APIError('Creator cannot leave community. Transfer ownership or delete the community.', 400);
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
