import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import * as voiceChannelAPI from '../../services/voiceChannelAPI';

const initialState = {
  // Browse page
  channels: [],
  bookmarkedChannels: [],
  onlineFriends: [],
  filters: {
    category: 'All',
    search: '',
    tags: [],
    sort: 'memberCount'
  },
  
  // Current channel
  currentChannel: null,
  participants: [],
  
  // Invitations
  invitations: [],
  
  // UI state
  loading: false,
  error: null
};

// Async thunks
export const fetchChannels = createAsyncThunk(
  'voiceChannel/fetchChannels',
  async (filters, { rejectWithValue }) => {
    try {
      const response = await voiceChannelAPI.getChannels(filters);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error?.message || 'Failed to fetch channels');
    }
  }
);

export const fetchBookmarkedChannels = createAsyncThunk(
  'voiceChannel/fetchBookmarkedChannels',
  async (_, { rejectWithValue }) => {
    try {
      const response = await voiceChannelAPI.getBookmarks();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error?.message || 'Failed to fetch bookmarks');
    }
  }
);

export const fetchOnlineFriends = createAsyncThunk(
  'voiceChannel/fetchOnlineFriends',
  async (_, { rejectWithValue }) => {
    try {
      const response = await voiceChannelAPI.getOnlineFriends();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error?.message || 'Failed to fetch friends');
    }
  }
);

export const createChannel = createAsyncThunk(
  'voiceChannel/createChannel',
  async (data, { rejectWithValue }) => {
    try {
      const response = await voiceChannelAPI.createChannel(data);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error?.message || 'Failed to create channel');
    }
  }
);

export const joinChannel = createAsyncThunk(
  'voiceChannel/joinChannel',
  async (channelId, { rejectWithValue }) => {
    try {
      const response = await voiceChannelAPI.joinChannel(channelId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error?.message || 'Failed to join channel');
    }
  }
);

export const leaveChannel = createAsyncThunk(
  'voiceChannel/leaveChannel',
  async (channelId, { rejectWithValue }) => {
    try {
      const response = await voiceChannelAPI.leaveChannel(channelId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error?.message || 'Failed to leave channel');
    }
  }
);

export const updateChannel = createAsyncThunk(
  'voiceChannel/updateChannel',
  async ({ channelId, data }, { rejectWithValue }) => {
    try {
      const response = await voiceChannelAPI.updateChannel(channelId, data);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error?.message || 'Failed to update channel');
    }
  }
);

export const deleteChannel = createAsyncThunk(
  'voiceChannel/deleteChannel',
  async (channelId, { rejectWithValue }) => {
    try {
      await voiceChannelAPI.deleteChannel(channelId);
      return channelId;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error?.message || 'Failed to delete channel');
    }
  }
);

export const fetchInvitations = createAsyncThunk(
  'voiceChannel/fetchInvitations',
  async (_, { rejectWithValue }) => {
    try {
      const response = await voiceChannelAPI.getInvitations();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error?.message || 'Failed to fetch invitations');
    }
  }
);

export const acceptInvitation = createAsyncThunk(
  'voiceChannel/acceptInvitation',
  async (invitationId, { rejectWithValue }) => {
    try {
      const response = await voiceChannelAPI.acceptInvitation(invitationId);
      return { invitationId, channel: response.data };
    } catch (error) {
      return rejectWithValue(error.response?.data?.error?.message || 'Failed to accept invitation');
    }
  }
);

export const declineInvitation = createAsyncThunk(
  'voiceChannel/declineInvitation',
  async (invitationId, { rejectWithValue }) => {
    try {
      await voiceChannelAPI.declineInvitation(invitationId);
      return invitationId;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error?.message || 'Failed to decline invitation');
    }
  }
);

export const bookmarkChannel = createAsyncThunk(
  'voiceChannel/bookmarkChannel',
  async (channelId, { rejectWithValue }) => {
    try {
      await voiceChannelAPI.bookmarkChannel(channelId);
      return channelId;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error?.message || 'Failed to bookmark channel');
    }
  }
);

export const unbookmarkChannel = createAsyncThunk(
  'voiceChannel/unbookmarkChannel',
  async (channelId, { rejectWithValue }) => {
    try {
      await voiceChannelAPI.unbookmarkChannel(channelId);
      return channelId;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error?.message || 'Failed to remove bookmark');
    }
  }
);

const voiceChannelSlice = createSlice({
  name: 'voiceChannel',
  initialState,
  reducers: {
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    setCurrentChannel: (state, action) => {
      state.currentChannel = action.payload;
    },
    setParticipants: (state, action) => {
      state.participants = action.payload;
    },
    addParticipant: (state, action) => {
      state.participants.push(action.payload);
    },
    removeParticipant: (state, action) => {
      state.participants = state.participants.filter(p => p.user._id !== action.payload);
    },
    updateParticipant: (state, action) => {
      const index = state.participants.findIndex(p => p.user._id === action.payload.userId);
      if (index !== -1) {
        state.participants[index] = { ...state.participants[index], ...action.payload.updates };
      }
    },
    channelCreated: (state, action) => {
      state.channels.unshift(action.payload);
    },
    channelUpdated: (state, action) => {
      const index = state.channels.findIndex(c => c._id === action.payload._id);
      if (index !== -1) {
        state.channels[index] = action.payload;
      }
      if (state.currentChannel?._id === action.payload._id) {
        state.currentChannel = action.payload;
      }
    },
    channelDeleted: (state, action) => {
      state.channels = state.channels.filter(c => c._id !== action.payload);
      if (state.currentChannel?._id === action.payload) {
        state.currentChannel = null;
      }
    },
    clearError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch channels
      .addCase(fetchChannels.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchChannels.fulfilled, (state, action) => {
        state.loading = false;
        state.channels = action.payload;
      })
      .addCase(fetchChannels.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Fetch bookmarks
      .addCase(fetchBookmarkedChannels.fulfilled, (state, action) => {
        state.bookmarkedChannels = action.payload;
      })
      
      // Fetch online friends
      .addCase(fetchOnlineFriends.fulfilled, (state, action) => {
        state.onlineFriends = action.payload;
      })
      
      // Create channel
      .addCase(createChannel.fulfilled, (state, action) => {
        state.channels.unshift(action.payload);
      })
      
      // Join channel
      .addCase(joinChannel.fulfilled, (state, action) => {
        state.currentChannel = action.payload;
        state.participants = action.payload.participants || [];
      })
      
      // Leave channel
      .addCase(leaveChannel.fulfilled, (state) => {
        state.currentChannel = null;
        state.participants = [];
      })
      
      // Update channel
      .addCase(updateChannel.fulfilled, (state, action) => {
        const index = state.channels.findIndex(c => c._id === action.payload._id);
        if (index !== -1) {
          state.channels[index] = action.payload;
        }
        if (state.currentChannel?._id === action.payload._id) {
          state.currentChannel = action.payload;
        }
      })
      
      // Delete channel
      .addCase(deleteChannel.fulfilled, (state, action) => {
        state.channels = state.channels.filter(c => c._id !== action.payload);
        if (state.currentChannel?._id === action.payload) {
          state.currentChannel = null;
        }
      })
      
      // Fetch invitations
      .addCase(fetchInvitations.fulfilled, (state, action) => {
        state.invitations = action.payload;
      })
      
      // Accept invitation
      .addCase(acceptInvitation.fulfilled, (state, action) => {
        state.invitations = state.invitations.filter(i => i._id !== action.payload.invitationId);
      })
      
      // Decline invitation
      .addCase(declineInvitation.fulfilled, (state, action) => {
        state.invitations = state.invitations.filter(i => i._id !== action.payload);
      })
      
      // Bookmark channel
      .addCase(bookmarkChannel.fulfilled, (state, action) => {
        const channel = state.channels.find(c => c._id === action.payload);
        if (channel) {
          state.bookmarkedChannels.push(channel);
        }
      })
      
      // Unbookmark channel
      .addCase(unbookmarkChannel.fulfilled, (state, action) => {
        state.bookmarkedChannels = state.bookmarkedChannels.filter(c => c._id !== action.payload);
      });
  }
});

export const {
  setFilters,
  setCurrentChannel,
  setParticipants,
  addParticipant,
  removeParticipant,
  updateParticipant,
  channelCreated,
  channelUpdated,
  channelDeleted,
  clearError
} = voiceChannelSlice.actions;

export default voiceChannelSlice.reducer;
