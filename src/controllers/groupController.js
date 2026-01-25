const Group = require('../models/Group');
const Message = require('../models/Message');

/**
 * Create group
 * POST /api/groups
 */
exports.createGroup = async (req, res) => {
    try {
        const { name, description, members } = req.body;
        const createdBy = req.user.handle;
        
        if (!name) {
            return res.status(400).json({ 
                success: false, 
                message: 'Group name is required' 
            });
        }
        
        const group = new Group({
            name,
            description,
            creator: createdBy,
            members: [createdBy],
            admins: [createdBy]
        });
        
        if (members && Array.isArray(members)) {
            members.forEach(member => {
                if (!group.members.includes(member)) {
                    group.members.push(member);
                }
            });
        }
        
        await group.save();
        
        res.json({ 
            success: true, 
            data: { group } 
        });
    } catch (error) {
        console.error('Error creating group:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to create group', 
            error: error.message 
        });
    }
};

/**
 * Get user's groups
 * GET /api/groups
 */
exports.getUserGroups = async (req, res) => {
    try {
        const handle = req.user.handle;
        
        const groups = await Group.find({ 
            members: handle 
        }).sort({ createdAt: -1 });
        
        res.json({ 
            success: true, 
            data: { groups } 
        });
    } catch (error) {
        console.error('Error getting groups:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to get groups' 
        });
    }
};

/**
 * Get specific group
 * GET /api/groups/:groupId
 */
exports.getGroup = async (req, res) => {
    try {
        const { groupId } = req.params;
        
        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ 
                success: false, 
                message: 'Group not found' 
            });
        }
        
        res.json({ 
            success: true, 
            data: { group } 
        });
    } catch (error) {
        console.error('Error getting group:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to get group' 
        });
    }
};

/**
 * Add member to group
 * POST /api/groups/:groupId/members
 */
exports.addMember = async (req, res) => {
    try {
        const { groupId } = req.params;
        const { handle } = req.body;
        const adminHandle = req.user.handle;
        
        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ 
                success: false, 
                message: 'Group not found' 
            });
        }
        
        if (!group.admins.includes(adminHandle)) {
            return res.status(403).json({ 
                success: false, 
                message: 'Only admins can add members' 
            });
        }
        
        if (group.members.includes(handle)) {
            return res.status(400).json({ 
                success: false, 
                message: 'User already in group' 
            });
        }
        
        group.members.push(handle);
        await group.save();
        
        res.json({ 
            success: true, 
            data: { group } 
        });
    } catch (error) {
        console.error('Error adding member:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to add member' 
        });
    }
};

/**
 * Remove member from group
 * DELETE /api/groups/:groupId/members/:handle
 */
exports.removeMember = async (req, res) => {
    try {
        const { groupId, handle } = req.params;
        const adminHandle = req.user.handle;
        
        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ 
                success: false, 
                message: 'Group not found' 
            });
        }
        
        if (!group.admins.includes(adminHandle)) {
            return res.status(403).json({ 
                success: false, 
                message: 'Only admins can remove members' 
            });
        }
        
        group.members = group.members.filter(m => m !== handle);
        group.admins = group.admins.filter(a => a !== handle);
        await group.save();
        
        res.json({ 
            success: true, 
            data: { group } 
        });
    } catch (error) {
        console.error('Error removing member:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to remove member' 
        });
    }
};

/**
 * Get group messages
 * GET /api/groups/:groupId/messages
 */
exports.getMessages = async (req, res) => {
    try {
        const { groupId } = req.params;
        const limit = parseInt(req.query.limit) || 50;
        const skip = parseInt(req.query.skip) || 0;
        
        const messages = await Message.find({ groupId })
            .sort({ timestamp: -1 })
            .limit(limit)
            .skip(skip);
        
        res.json({ 
            success: true, 
            data: { messages } 
        });
    } catch (error) {
        console.error('Error getting messages:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to get messages' 
        });
    }
};

/**
 * Get group suggestions
 * GET /api/groups/suggestions
 */
exports.getGroupSuggestions = async (req, res) => {
    try {
        const handle = req.user.handle;
        
        // Get groups user is not a member of
        const suggestions = await Group.find({ 
            members: { $ne: handle }
        })
        .sort({ createdAt: -1 })
        .limit(10);
        
        res.json({ 
            success: true, 
            data: { groups: suggestions } 
        });
    } catch (error) {
        console.error('Error getting group suggestions:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to get group suggestions',
            error: error.message
        });
    }
};
