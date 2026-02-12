import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../utils/api'

// Async thunk to fetch notifications
export const fetchNotifications = createAsyncThunk(
  'notifications/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('/notifications');
      
      // api.get() from utils/api.js returns the data directly, not response.data
      // Backend returns { success: true, notifications: [...], pagination: {...} }
      const notifications = response.notifications || [];
      
      return notifications;
    } catch (error) {
      console.error('[NotificationSlice] Error fetching notifications:', error);
      return rejectWithValue(error.message || 'Failed to fetch notifications');
    }
  }
);

// Async thunk to fetch unread count
export const fetchUnreadCount = createAsyncThunk(
  'notifications/fetchUnreadCount',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('/notifications/unread-count');
      // api.get() returns data directly
      return response.count || 0;
    } catch (error) {
      console.error('Error fetching unread count:', error);
      return rejectWithValue(error.message || 'Failed to fetch unread count');
    }
  }
);

const initialState = {
  notifications: [],
  unreadCount: 0,
  loading: false,
  error: null,
}

const notificationSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    addNotification: (state, action) => {
      // Add new notification to the beginning
      state.notifications.unshift(action.payload);
      
      // Increment unread count if notification is unread
      // Backend uses 'isRead', frontend might use 'read'
      const isUnread = action.payload.isRead === false || action.payload.read === false;
      if (isUnread) {
        state.unreadCount += 1;
      }
    },
    markAsRead: (state, action) => {
      const notification = state.notifications.find(n => n._id === action.payload);
      if (notification) {
        const wasUnread = notification.isRead === false || notification.read === false;
        notification.isRead = true;
        notification.read = true;
        if (wasUnread) {
          state.unreadCount = Math.max(0, state.unreadCount - 1);
        }
      }
    },
    markAllAsRead: (state) => {
      state.notifications.forEach(n => {
        n.isRead = true;
        n.read = true;
      });
      state.unreadCount = 0;
    },
    deleteNotification: (state, action) => {
      const notification = state.notifications.find(n => n._id === action.payload);
      if (notification) {
        const wasUnread = notification.isRead === false || notification.read === false;
        if (wasUnread) {
          state.unreadCount = Math.max(0, state.unreadCount - 1);
        }
      }
      state.notifications = state.notifications.filter(n => n._id !== action.payload);
    },
    clearAll: (state) => {
      state.notifications = [];
      state.unreadCount = 0;
    },
    setNotifications: (state, action) => {
      state.notifications = action.payload;
      // Count unread using both 'isRead' and 'read' fields
      state.unreadCount = action.payload.filter(n => n.isRead === false || n.read === false).length;
    },
    updateUnreadCount: (state, action) => {
      state.unreadCount = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch notifications
      .addCase(fetchNotifications.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.notifications = action.payload;
        // Count unread using both 'isRead' and 'read' fields
        state.unreadCount = action.payload.filter(n => n.isRead === false || n.read === false).length;
        state.loading = false;
        state.error = null;
      })
      .addCase(fetchNotifications.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch unread count
      .addCase(fetchUnreadCount.fulfilled, (state, action) => {
        state.unreadCount = action.payload;
      });
  },
});

// Selectors
export const selectUnreadCount = (state) => state.notifications.unreadCount;
export const selectNotifications = (state) => state.notifications.notifications;
export const selectUnreadNotifications = (state) => 
  state.notifications.notifications.filter(n => n.isRead === false || n.read === false);

export const { 
  addNotification, 
  markAsRead, 
  markAllAsRead, 
  deleteNotification, 
  clearAll, 
  setNotifications,
  updateUnreadCount 
} = notificationSlice.actions;

export default notificationSlice.reducer;
