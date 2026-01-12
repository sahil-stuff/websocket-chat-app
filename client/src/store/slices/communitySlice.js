import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import communityService from '../../services/communityService'

// Async thunks
export const fetchCommunities = createAsyncThunk(
  'community/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const response = await communityService.getCommunities()
      return response.data.communities
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch communities')
    }
  }
)

export const fetchUserCommunities = createAsyncThunk(
  'community/fetchUserCommunities',
  async (_, { rejectWithValue }) => {
    try {
      const response = await communityService.getUserCommunities()
      return response.data.communities
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch communities')
    }
  }
)

export const fetchCommunityById = createAsyncThunk(
  'community/fetchById',
  async (communityId, { rejectWithValue }) => {
    try {
      const response = await communityService.getCommunityById(communityId)
      return response.data.community
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch community')
    }
  }
)

export const createCommunity = createAsyncThunk(
  'community/create',
  async (communityData, { rejectWithValue }) => {
    try {
      const response = await communityService.createCommunity(communityData)
      return response.data.community
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create community')
    }
  }
)

export const joinCommunity = createAsyncThunk(
  'community/join',
  async (communityId, { rejectWithValue }) => {
    try {
      await communityService.joinCommunity(communityId)
      return communityId
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to join community')
    }
  }
)

export const leaveCommunity = createAsyncThunk(
  'community/leave',
  async (communityId, { rejectWithValue }) => {
    try {
      await communityService.leaveCommunity(communityId)
      return communityId
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to leave community')
    }
  }
)

const initialState = {
  communities: [],
  userCommunities: [],
  activeCommunity: null,
  channels: [],
  loading: false,
  error: null,
}

const communitySlice = createSlice({
  name: 'community',
  initialState,
  reducers: {
    setActiveCommunity: (state, action) => {
      state.activeCommunity = action.payload
    },
    setChannels: (state, action) => {
      state.channels = action.payload
    },
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch all communities
      .addCase(fetchCommunities.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchCommunities.fulfilled, (state, action) => {
        state.loading = false
        state.communities = action.payload
      })
      .addCase(fetchCommunities.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      // Fetch user communities
      .addCase(fetchUserCommunities.fulfilled, (state, action) => {
        state.userCommunities = action.payload
      })
      // Fetch community by ID
      .addCase(fetchCommunityById.fulfilled, (state, action) => {
        state.activeCommunity = action.payload
      })
      // Create community
      .addCase(createCommunity.fulfilled, (state, action) => {
        state.communities.unshift(action.payload)
        state.userCommunities.unshift(action.payload)
      })
  },
})

export const { setActiveCommunity, setChannels, clearError } = communitySlice.actions
export default communitySlice.reducer
