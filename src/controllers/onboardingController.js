const UserOnboarding = require('../models/UserOnboarding');

/**
 * Get onboarding status
 * GET /api/onboarding/status
 */
exports.getStatus = async (req, res) => {
    try {
        let onboarding = await UserOnboarding.findOne({ user: req.user.id });
        
        if (!onboarding) {
            // Default to false if not found
            return res.json({
                success: true,
                data: {
                    isOnboarded: false
                }
            });
        }
        
        res.json({
            success: true,
            data: {
                isOnboarded: onboarding.isOnboarded
            }
        });
    } catch (error) {
        console.error('Error getting onboarding status:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching onboarding status'
        });
    }
};

/**
 * Complete onboarding
 * PATCH /api/onboarding/complete
 */
exports.completeOnboarding = async (req, res) => {
    try {
        // Idempotent upsert
        const onboarding = await UserOnboarding.findOneAndUpdate(
            { user: req.user.id },
            { $set: { isOnboarded: true } },
            { new: true, upsert: true }
        );
        
        res.json({
            success: true,
            data: {
                isOnboarded: onboarding.isOnboarded
            }
        });
    } catch (error) {
        console.error('Error completing onboarding:', error);
        res.status(500).json({
            success: false,
            message: 'Error completing onboarding'
        });
    }
};
