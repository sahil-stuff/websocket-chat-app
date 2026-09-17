/**
 * Vlog Controller
 * 
 * Handles video log (vlog) endpoints
 * CRUD operations for vlogs
 */

const { Vlog, User } = require('../models');

/**
 * Get discover vlogs - public feed
 */
const discoverVlogs = async (req, res) => {
  try {
    const { page = 1, limit = 10, category, sort = 'latest' } = req.query;
    const skip = (page - 1) * limit;

    let query = {};
    if (category) {
      query.category = category;
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'trending') {
      sortObj = { views: -1, likes: -1 };
    } else if (sort === 'popular') {
      sortObj = { likes: -1, views: -1 };
    }

    const vlogs = await Vlog.find(query)
      .select('_id creator title description videoUrl thumbnailUrl views likes createdAt category duration')
      .populate('creator', 'name handle avatar photo')
      .sort(sortObj)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Vlog.countDocuments(query);

    return res.status(200).json({
      success: true,
      vlogs: vlogs,
      pagination: {
        total,
        pages: Math.ceil(total / limit),
        currentPage: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('❌ Error discovering vlogs:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Error discovering vlogs',
      error: error.message
    });
  }
};

/**
 * Get user's vlogs
 */
const getUserVlogs = async (req, res) => {
  try {
    const { handle } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const mongoose = require('mongoose');
    const isObjectId = mongoose.Types.ObjectId.isValid(handle);
    const targetUser = await User.findOne({
      $or: [
        { handle },
        ...(isObjectId ? [{ _id: handle }] : [])
      ]
    });

    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const vlogs = await Vlog.find({ creator: targetUser._id })
      .select('_id creator title description videoUrl thumbnailUrl views likes createdAt category duration')
      .populate('creator', 'name handle avatar photo')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Vlog.countDocuments({ creator: targetUser._id });

    return res.status(200).json({
      success: true,
      vlogs: vlogs,
      pagination: {
        total,
        pages: Math.ceil(total / limit),
        currentPage: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('❌ Error fetching user vlogs:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Error fetching user vlogs',
      error: error.message
    });
  }
};

/**
 * Get single vlog
 */
const getVlogById = async (req, res) => {
  try {
    const { vlogId } = req.params;

    const vlog = await Vlog.findByIdAndUpdate(
      vlogId,
      { $inc: { views: 1 } },
      { new: true }
    ).populate('creator', 'name handle avatar photo');

    if (!vlog) {
      return res.status(404).json({
        success: false,
        message: 'Vlog not found'
      });
    }

    return res.status(200).json({
      success: true,
      vlog: vlog
    });
  } catch (error) {
    console.error('❌ Error fetching vlog:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Error fetching vlog',
      error: error.message
    });
  }
};

/**
 * Create vlog
 */
const createVlog = async (req, res) => {
  try {
    const { title, description, videoUrl, thumbnailUrl, category } = req.body;
    
    // Find author user
    const userHandle = req.user?.handle;
    const authorUser = await User.findOne({ $or: [{ _id: req.user?.id || req.user?._id }, { handle: userHandle }] });
    if (!authorUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (!title || !videoUrl) {
      return res.status(400).json({
        success: false,
        message: 'Title and video URL are required'
      });
    }

    const vlog = new Vlog({
      creator: authorUser._id,
      title,
      description,
      videoUrl,
      thumbnailUrl,
      category,
      views: 0,
      likes: []
    });

    await vlog.save();
    await vlog.populate('creator', 'name handle avatar photo');

    return res.status(201).json({
      success: true,
      message: 'Vlog created successfully',
      vlog: vlog
    });
  } catch (error) {
    console.error('❌ Error creating vlog:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Error creating vlog',
      error: error.message
    });
  }
};

/**
 * Like/unlike vlog
 */
const toggleLikeVlog = async (req, res) => {
  try {
    const { vlogId } = req.params;
    const userId = req.user?.id || req.user?._id;

    const vlog = await Vlog.findById(vlogId).populate('creator', 'name handle avatar photo');
    if (!vlog) {
      return res.status(404).json({
        success: false,
        message: 'Vlog not found'
      });
    }

    const likeIndex = vlog.likes.indexOf(userId);
    if (likeIndex > -1) {
      vlog.likes.splice(likeIndex, 1);
    } else {
      vlog.likes.push(userId);
    }

    await vlog.save();

    return res.status(200).json({
      success: true,
      message: likeIndex > -1 ? 'Like removed' : 'Like added',
      vlog: vlog
    });
  } catch (error) {
    console.error('❌ Error toggling like:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Error toggling like',
      error: error.message
    });
  }
};

/**
 * Delete vlog
 */
const deleteVlog = async (req, res) => {
  try {
    const { vlogId } = req.params;
    const userId = req.user?.id || req.user?._id;

    const vlog = await Vlog.findById(vlogId);
    if (!vlog) {
      return res.status(404).json({
        success: false,
        message: 'Vlog not found'
      });
    }

    // Check ownership - compare ObjectIds
    const creatorId = vlog.creator._id || vlog.creator;
    if (creatorId.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized to delete this vlog'
      });
    }

    await Vlog.findByIdAndDelete(vlogId);

    return res.status(200).json({
      success: true,
      message: 'Vlog deleted successfully'
    });
  } catch (error) {
    console.error('❌ Error deleting vlog:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Error deleting vlog',
      error: error.message
    });
  }
};

module.exports = {
  discoverVlogs,
  getUserVlogs,
  getVlogById,
  createVlog,
  toggleLikeVlog,
  deleteVlog
};
