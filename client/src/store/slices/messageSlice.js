import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import messageService from '../../services/messageService'

const initialState = {
  messages: {},
  isLoading: false,
  error: null,
}

// Async thunks
export const fetchMessages = createAsyncThunk(
  'message/fetchMessages',
  async (chatId, { rejectWithValue }) => {
    try {
      const data = await messageService.getChatMessages(chatId)
      return { chatId, messages: data.messages }
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch messages')
    }
  }
)

export const sendMessage = createAsyncThunk(
  'message/sendMessage',
  async (messageData, { rejectWithValue }) => {
    try {
      const { chatId, ...msgData } = messageData
      const data = await messageService.sendMessage(chatId, msgData)
      return data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to send message')
    }
  }
)

const messageSlice = createSlice({
  name: 'message',
  initialState,
  reducers: {
    addMessage: (state, action) => {
      const { chatId, message } = action.payload
      if (!state.messages[chatId]) {
        state.messages[chatId] = []
      }
      state.messages[chatId].push(message)
    },
    updateMessage: (state, action) => {
      const { chatId, messageId, updates } = action.payload
      if (state.messages[chatId]) {
        const index = state.messages[chatId].findIndex(m => m._id === messageId)
        if (index !== -1) {
          state.messages[chatId][index] = { 
            ...state.messages[chatId][index], 
            ...updates 
          }
        }
      }
    },
    deleteMessage: (state, action) => {
      const { chatId, messageId } = action.payload
      if (state.messages[chatId]) {
        state.messages[chatId] = state.messages[chatId].filter(m => m._id !== messageId)
      }
    },
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch messages
      .addCase(fetchMessages.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        state.isLoading = false
        const { chatId, messages } = action.payload
        state.messages[chatId] = messages
      })
      .addCase(fetchMessages.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload
      })
      
      // Send message
      .addCase(sendMessage.fulfilled, (state, action) => {
        const { chatId } = action.payload.message
        if (!state.messages[chatId]) {
          state.messages[chatId] = []
        }
        state.messages[chatId].push(action.payload.message)
      })
  },
})

export const { addMessage, updateMessage, deleteMessage, clearError } = messageSlice.actions
export default messageSlice.reducer
