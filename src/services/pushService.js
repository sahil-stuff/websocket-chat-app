/**
 * Push Notification Service
 * 
 * Centralized push notification dispatcher using Expo Push SDK.
 * Sends push notifications to offline devices when user receives messages, mentions, or alerts.
 */

const { Expo } = require('expo-server-sdk');
const User = require('../models/User');

const expo = new Expo();

/**
 * Send push notification to a specific user by userId
 * @param {string} userId - Recipient User ID
 * @param {Object} params
 * @param {string} params.title - Notification Title
 * @param {string} params.body - Notification Body Message
 * @param {Object} [params.data] - Custom payload data (e.g. { chatId, type: 'chat' })
 * @returns {Promise<{ success: boolean, count?: number, error?: string }>}
 */
exports.sendPushNotification = async (userId, { title, body, data = {} }) => {
    try {
        const user = await User.findById(userId);
        if (!user || !user.pushToken) {
            return { success: false, error: 'User does not have an active push token' };
        }

        // Check if user has push notifications enabled in settings
        if (user.notificationSettings && user.notificationSettings.push === false) {
            return { success: false, error: 'Push notifications disabled in user settings' };
        }

        const pushToken = user.pushToken.trim();
        if (!Expo.isExpoPushToken(pushToken)) {
            console.warn(`[PushService] Invalid Expo Push Token for user ${userId}: ${pushToken}`);
            return { success: false, error: 'Invalid push token format' };
        }

        const messages = [{
            to: pushToken,
            sound: 'default',
            title: title || 'WebSocket App',
            body: body || 'You have a new notification',
            data: data || {},
            badge: 1,
            priority: 'high'
        }];

        const chunks = expo.chunkPushNotifications(messages);
        const tickets = [];

        for (const chunk of chunks) {
            try {
                const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
                tickets.push(...ticketChunk);
            } catch (error) {
                console.error('[PushService] Error sending push notification chunk:', error);
            }
        }

        console.log(`[PushService] Push alert sent to user ${userId} (${pushToken})`);
        return { success: true, count: tickets.length };
    } catch (error) {
        console.error('[PushService] Exception sending push notification:', error);
        return { success: false, error: error.message };
    }
};

/**
 * Register or update push token for a user
 * @param {string} userId - User ID
 * @param {string} pushToken - Expo Push Token string
 */
exports.registerPushToken = async (userId, pushToken) => {
    if (!userId || !pushToken) return null;
    return await User.findByIdAndUpdate(
        userId,
        { pushToken: pushToken.trim() },
        { new: true }
    );
};
