import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import chatService from '../../services/chatService'

const initialState = {
  chats: [],
  activeChat: null,
  isLoading: false,
  error: null,
  unreadCount: 0,
  typingUsers: [], // Array of { chatId, userId, userName }
}

// Async thunks
export const fetchChats = createAsyncThunk(
  'chat/fetchChats',
  async (_, { rejectWithValue, getState }) => {
    try {
      const { auth } = getState()
      const handle = auth.user?.handle
      if (!handle) {
        return rejectWithValue('User not logged in')
      }
      const data = await chatService.getUserChats(handle)
      return data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch chats')
    }
  }
)

export const createChat = createAsyncThunk(
  'chat/createChat',
  async (chatData, { rejectWithValue }) => {
    try {
      const data = await chatService.createChat(chatData)
      return data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create chat')
    }
  }
)

export const getChatById = createAsyncThunk(
  'chat/getChatById',
  async (chatId, { rejectWithValue }) => {
    try {
      const data = await chatService.getChatById(chatId)
      return data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to get chat')
    }
  }
)

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setActiveChat: (state, action) => {
      state.activeChat = action.payload
    },
    updateChat: (state, action) => {
      const index = state.chats.findIndex(chat => chat._id === action.payload._id)
      if (index !== -1) {
        state.chats[index] = { ...state.chats[index], ...action.payload }
      }
    },
    addChat: (state, action) => {
      state.chats.unshift(action.payload)
    },
    incrementUnread: (state, action) => {
      const chat = state.chats.find(c => c._id === action.payload)
      if (chat) {
        chat.unreadCount = (chat.unreadCount || 0) + 1
      }
      state.unreadCount += 1
    },
    resetUnread: (state, action) => {
      const chat = state.chats.find(c => c._id === action.payload)
      if (chat) {
        state.unreadCount -= chat.unreadCount || 0
        chat.unreadCount = 0
      }
    },
    clearError: (state) => {
      state.error = null
    },
    setTyping: (state, action) => {
      const { chatId, userId, userName, isTyping } = action.payload
      if (isTyping) {
        // Add to typing users if not already there
        const exists = state.typingUsers.some(
          tu => tu.chatId === chatId && tu.userId === userId
        )
        if (!exists) {
          state.typingUsers.push({ chatId, userId, userName })
        }
      } else {
        // Remove from typing users
        state.typingUsers = state.typingUsers.filter(
          tu => !(tu.chatId === chatId && tu.userId === userId)
        )
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch chats
      .addCase(fetchChats.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(fetchChats.fulfilled, (state, action) => {
        state.isLoading = false
        state.chats = action.payload.chats || []
        state.unreadCount = action.payload.unreadCount || 0
      })
      .addCase(fetchChats.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload
      })
      
      // Create chat
      .addCase(createChat.fulfilled, (state, action) => {
        state.chats.unshift(action.payload.chat)
      })
      
      // Get chat by ID
      .addCase(getChatById.fulfilled, (state, action) => {
        state.activeChat = action.payload.chat
      })
  },
})

export const { 
  setActiveChat, 
  updateChat, 
  addChat, 
  incrementUnread, 
  resetUnread,
  clearError,
  setTyping
} = chatSlice.actions

export default chatSlice.reducer
