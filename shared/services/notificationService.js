/**
 * Notification Service
 * Frontend API client for notification management
 * 
 * @module services/notificationService
 */

import api from './api';

/**
 * Mark notification as read
 */
const markAsRead = async (notificationId, userId) => {
    const response = await api.put(`/notifications/${notificationId}/read`);
    return response.data;
};

/**
 * Mark all notifications as read
 */
const markAllAsRead = async () => {
    const response = await api.put('/notifications/read-all');
    return response.data;
};

/**
 * Get unread count
 */
const getUnreadCount = async () => {
    const response = await api.get('/notifications/unread-count');
    return response.data;
};

/**
 * Delete notification
 */
const deleteNotification = async (notificationId) => {
    const response = await api.delete(`/notifications/${notificationId}`);
    return response.data;
};

/**
 * Get user notifications
 */
const getUserNotifications = async (options = {}) => {
    const {
        page = 1,
        limit = 20,
        unreadOnly = false
    } = options;
    
    const params = { page, limit };
    if (unreadOnly) params.unreadOnly = true;
    
    const response = await api.get('/notifications', { params });
    return response.data;
};

export default {
    markAsRead,
    markAllAsRead,
    getUnreadCount,
    deleteNotification,
    getUserNotifications
};