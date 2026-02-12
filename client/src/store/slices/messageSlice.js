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
      console.log('[fetchMessages] Fetching messages for chatId:', chatId)
      const data = await messageService.getChatMessages(chatId)
      console.log('[fetchMessages] Response data:', data)
      console.log('[fetchMessages] Response data.data:', data.data)
      
      // Backend returns { success: true, data: [messages array] }
      // So data.data is the messages array
      const messages = Array.isArray(data.data) ? data.data : []
      console.log('[fetchMessages] Messages count:', messages.length)
      
      return { chatId, messages }
    } catch (error) {
      console.error('[fetchMessages] Error:', error)
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch messages')
    }
  }
)

export const sendMessage = createAsyncThunk(
  'message/sendMessage',
  async (messageData, { rejectWithValue }) => {
    try {
      console.log('[sendMessage] Sending message:', messageData);
      const { chatId, ...msgData } = messageData
      const data = await messageService.sendMessage(chatId, msgData)
      console.log('[sendMessage] Response:', data);
      // Include chatId in the response so we know which chat to update
      return { ...data, chatId }
    } catch (error) {
      console.error('[sendMessage] Error:', error);
      return rejectWithValue(error.response?.data?.message || 'Failed to send message')
    }
  }
)

const messageSlice = createSlice({
  name: 'message',
  initialState,
  reducers: {
    addMessage: (state, action) => {
      console.log('[messageSlice] addMessage action:', action.payload)
      const { chatId, message } = action.payload
      if (!state.messages[chatId]) {
        console.log('[messageSlice] Creating new message array for chatId:', chatId)
        state.messages[chatId] = []
      }
      console.log('[messageSlice] Adding message to chatId:', chatId, 'message:', message)
      state.messages[chatId].push(message)
      console.log('[messageSlice] Total messages for chatId:', chatId, 'count:', state.messages[chatId].length)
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
      console.log('[messageSlice] deleteMessage action received:', action.payload);
      const { chatId, messageId } = action.payload;
      console.log('[messageSlice] Current messages for chatId:', chatId, state.messages[chatId]?.length || 0);
      
      if (state.messages[chatId]) {
        const beforeCount = state.messages[chatId].length;
        state.messages[chatId] = state.messages[chatId].filter(m => m._id !== messageId);
        const afterCount = state.messages[chatId].length;
        console.log('[messageSlice] Messages filtered - before:', beforeCount, 'after:', afterCount);
      } else {
        console.warn('[messageSlice] No messages found for chatId:', chatId);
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
        console.log('[messageSlice] fetchMessages.pending')
        state.isLoading = true
        state.error = null
      })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        console.log('[messageSlice] fetchMessages.fulfilled - payload:', action.payload)
        state.isLoading = false
        const { chatId, messages } = action.payload
        console.log('[messageSlice] Setting messages for chatId:', chatId, 'count:', messages?.length || 0)
        state.messages[chatId] = messages
        console.log('[messageSlice] Messages state after update:', state.messages)
      })
      .addCase(fetchMessages.rejected, (state, action) => {
        console.error('[messageSlice] fetchMessages.rejected - error:', action.payload)
        state.isLoading = false
        state.error = action.payload
      })
      
      // Send message
      .addCase(sendMessage.pending, (state) => {
        console.log('[messageSlice] sendMessage.pending')
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        console.log('[messageSlice] sendMessage.fulfilled payload:', action.payload);
        
        // Extract chatId from the response (we added it in the thunk)
        const chatId = action.payload.chatId;
        // Extract message from response structure: { success, data: { message }, chatId }
        const message = action.payload.data?.message;
        
        console.log('[messageSlice] chatId:', chatId);
        console.log('[messageSlice] message:', message);
        
        if (chatId && message) {
          if (!state.messages[chatId]) {
            console.log('[messageSlice] Creating new message array for chatId:', chatId)
            state.messages[chatId] = []
          }
          console.log('[messageSlice] Adding sent message to state')
          state.messages[chatId].push(message)
          console.log('[messageSlice] Message added to state, total messages:', state.messages[chatId].length);
        } else {
          console.error('[messageSlice] Missing chatId or message:', { chatId, message, payload: action.payload });
        }
      })
      .addCase(sendMessage.rejected, (state, action) => {
        console.error('[messageSlice] sendMessage.rejected:', action.payload);
        state.error = action.payload
      })
  },
})

export const { addMessage, updateMessage, deleteMessage, clearError } = messageSlice.actions
export default messageSlice.reducer
