/**
 * Settings Redux Slice
 * 
 * Manages user settings including notification preferences
 * 
 * @module store/slices/settingsSlice
 */

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

const initialState = {
  notifications: {
    friendJoinedChannel: true,
    friendRequest: true,
    message: true,
    comment: true,
    like: true,
    mention: true,
    communityInvite: true,
  },
  loading: false,
  error: null,
};

/**
 * Fetch user settings
 */
export const fetchSettings = createAsyncThunk(
  'settings/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('/api/settings');
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch settings');
    }
  }
);

/**
 * Update notification settings
 */
export const updateNotificationSettings = createAsyncThunk(
  'settings/updateNotifications',
  async (settings, { rejectWithValue }) => {
    try {
      const response = await api.put('/api/settings/notifications', settings);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update settings');
    }
  }
);

const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    updateLocalNotificationSetting: (state, action) => {
      const { key, value } = action.payload;
      state.notifications[key] = value;
    },
    resetSettings: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      // Fetch settings
      .addCase(fetchSettings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSettings.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload.notifications) {
          state.notifications = { ...state.notifications, ...action.payload.notifications };
        }
      })
      .addCase(fetchSettings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Update notification settings
      .addCase(updateNotificationSettings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateNotificationSettings.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload.notifications) {
          state.notifications = { ...state.notifications, ...action.payload.notifications };
        }
      })
      .addCase(updateNotificationSettings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { updateLocalNotificationSetting, resetSettings } = settingsSlice.actions;
export default settingsSlice.reducer;
