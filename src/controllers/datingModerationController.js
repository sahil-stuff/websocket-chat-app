/**
 * Dating Moderation & Privacy Controller
 * 
 * Handles HTTP requests for dating moderation (block, report) and privacy settings
 */
const datingModerationService = require('../services/datingModerationService');

const datingPrivacyService = require('../services/datingPrivacyService');

const datingProfileService = require('../services/datingProfileService');
const logger = require('../utils/logger');

// Update privacy settings
exports.updatePrivacySettings = async (req, res, next) => {
    try {
        const mainProfileId = req.user.id;
        const profile = await datingProfileService.getDatingProfile(mainProfileId);
        
        if (!profile) {
            return res.status(404).json({
                success: false,
                error: 'Dating profile not found',
                code: 'DATING_PROFILE_NOT_FOUND'
            });
        }
        
        const settings = req.body;
        await datingPrivacyService.updatePrivacySettings(profile._id, settings);
        
        logger.info('Privacy settings updated', { mainProfileId, datingProfileId: profile._id });
        
        res.json({
            success: true,
            message: 'Privacy settings updated successfully'
        });
    } catch (error) {
        next(error);
    }
};

// Report profile
exports.reportProfile = async (req, res, next) => {
    try {
        const mainProfileId = req.user.id;
        const { profileId } = req.params;
        const { reason } = req.body;
        
        const profile = await datingProfileService.getDatingProfile(mainProfileId);
        
        if (!profile) {
            return res.status(404).json({ success: false, error: 'Dating profile not found' });
        }
        
        const report = await datingModerationService.reportProfile(profile._id, profileId, reason);
        
        res.json({
            success: true,
            data: report,
            message: 'Profile reported successfully'
        });
    } catch (error) {
        next(error);
    }
};

// Block profile
exports.blockProfile = async (req, res, next) => {
    try {
        const mainProfileId = req.user.id;
        const { profileId } = req.params;
        
        const profile = await datingProfileService.getDatingProfile(mainProfileId);
        
        if (!profile) {
            return res.status(404).json({ success: false, error: 'Dating profile not found' });
        }
        
        await datingModerationService.blockProfile(profile._id, profileId);
        
        res.json({
            success: true,
            message: 'Profile blocked successfully'
        });
    } catch (error) {
        next(error);
    }
};

// Unblock profile
exports.unblockProfile = async (req, res, next) => {
    try {
        const mainProfileId = req.user.id;
        const { profileId } = req.params;
        
        const profile = await datingProfileService.getDatingProfile(mainProfileId);
        
        if (!profile) {
            return res.status(404).json({ success: false, error: 'Dating profile not found' });
        }
        
        await datingModerationService.unblockProfile(profile._id, profileId);
        
        res.json({
            success: true,
            message: 'Profile unblocked successfully'
        });
    } catch (error) {
        next(error);
    }
};
