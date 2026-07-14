import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { storyService } from '../../services'

// Async thunks
export const fetchStories = createAsyncThunk(
  'story/fetchStories',
  async (_, { rejectWithValue }) => {
    try {
      const response = await storyService.getStories()
      return response.data?.stories || response.stories || []
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch stories')
    }
  }
)

export const createStory = createAsyncThunk(
  'story/createStory',
  async (storyData, { rejectWithValue }) => {
    try {
      const response = await storyService.createStory(storyData)
      return response.data.story
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create story')
    }
  }
)

export const likeStory = createAsyncThunk(
  'story/likeStory',
  async (storyId, { rejectWithValue }) => {
    try {
      await storyService.likeStory(storyId)
      return storyId
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to like story')
    }
  }
)

export const deleteStory = createAsyncThunk(
  'story/deleteStory',
  async (storyId, { rejectWithValue }) => {
    try {
      await storyService.deleteStory(storyId)
      return storyId
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete story')
    }
  }
)

const initialState = {
  stories: [],
  activeStory: null,
  loading: false,
  error: null,
}

const storySlice = createSlice({
  name: 'story',
  initialState,
  reducers: {
    setStories: (state, action) => {
      state.stories = action.payload
    },
    addStory: (state, action) => {
      state.stories.unshift(action.payload)
    },
    setActiveStory: (state, action) => {
      state.activeStory = action.payload
    },
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch stories
      .addCase(fetchStories.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchStories.fulfilled, (state, action) => {
        state.loading = false
        state.stories = action.payload
      })
      .addCase(fetchStories.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      // Create story
      .addCase(createStory.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(createStory.fulfilled, (state, action) => {
        state.loading = false
        state.stories.unshift(action.payload)
      })
      .addCase(createStory.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      // Delete story
      .addCase(deleteStory.fulfilled, (state, action) => {
        state.stories = state.stories.filter(story => story._id !== action.payload)
      })
  },
})

export const { setStories, addStory, setActiveStory, clearError } = storySlice.actions
export default storySlice.reducer
