import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import userService from '../../services/userService'

// Async thunks
export const fetchUserProfile = createAsyncThunk(
  'user/fetchProfile',
  async (userId, { rejectWithValue }) => {
    try {
      const response = await userService.getUserProfile(userId)
      return response.data.user
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch profile')
    }
  }
)

export const updateProfile = createAsyncThunk(
  'user/updateProfile',
  async (updates, { rejectWithValue }) => {
    try {
      const response = await userService.updateProfile(updates)
      return response.data.user
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update profile')
    }
  }
)

export const followUser = createAsyncThunk(
  'user/follow',
  async (userId, { rejectWithValue }) => {
    try {
      await userService.followUser(userId)
      return userId
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to follow user')
    }
  }
)

export const unfollowUser = createAsyncThunk(
  'user/unfollow',
  async (userId, { rejectWithValue }) => {
    try {
      await userService.unfollowUser(userId)
      return userId
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to unfollow user')
    }
  }
)

export const searchUsers = createAsyncThunk(
  'user/search',
  async (query, { rejectWithValue }) => {
    try {
      const response = await userService.searchUsers(query)
      return response.data.users
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Search failed')
    }
  }
)

const initialState = {
  users: {},
  currentProfile: null,
  searchResults: [],
  loading: false,
  error: null,
}

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setUser: (state, action) => {
      const user = action.payload
      state.users[user._id] = user
    },
    setSearchResults: (state, action) => {
      state.searchResults = action.payload
    },
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch profile
      .addCase(fetchUserProfile.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchUserProfile.fulfilled, (state, action) => {
        state.loading = false
        state.currentProfile = action.payload
        state.users[action.payload._id] = action.payload
      })
      .addCase(fetchUserProfile.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      // Update profile
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.currentProfile = action.payload
        state.users[action.payload._id] = action.payload
      })
      // Search users
      .addCase(searchUsers.fulfilled, (state, action) => {
        state.searchResults = action.payload
      })
  },
})

export const { setUser, setSearchResults, clearError } = userSlice.actions
export default userSlice.reducer
