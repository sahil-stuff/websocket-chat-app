import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { chatService } from '../../services'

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
      console.log('fetchChats thunk - starting')
      const { auth } = getState()
      console.log('fetchChats thunk - auth.user:', auth.user ? 'exists' : 'missing')
      console.log('fetchChats thunk - auth.token:', auth.token ? 'exists' : 'missing')
      if (!auth.user) {
        console.log('fetchChats thunk - REJECTING: no user')
        return rejectWithValue('User not logged in')
      }
      // Backend uses JWT token to identify user, no handle parameter needed
      console.log('fetchChats thunk - calling chatService.getUserChats()')
      const data = await chatService.getUserChats()
      console.log('fetchChats thunk - got data:', data)
      return data
    } catch (error) {
      console.log('fetchChats thunk - ERROR:', error)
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
    removeChat: (state, action) => {
      const chatId = action.payload
      state.chats = state.chats.filter(chat => chat._id !== chatId)
      if (state.activeChat?._id === chatId) {
        state.activeChat = null
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch chats
      .addCase(fetchChats.pending, (state) => {
        console.log('chatSlice - fetchChats PENDING')
        if (state.chats.length === 0) {
          state.isLoading = true
        }
        state.error = null
      })
      .addCase(fetchChats.fulfilled, (state, action) => {
        console.log('chatSlice - fetchChats FULFILLED, payload:', action.payload)
        state.isLoading = false
        // Backend returns { success: true, data: [chats array] }
        // action.payload.data is the array of chats directly
        const chatsArray = Array.isArray(action.payload.data) 
          ? action.payload.data 
          : (action.payload.data?.chats || action.payload.chats || [])
        state.chats = chatsArray
        state.unreadCount = action.payload.data?.unreadCount || action.payload.unreadCount || 0
        console.log('chatSlice - chats set to:', state.chats)
      })
      .addCase(fetchChats.rejected, (state, action) => {
        console.log('chatSlice - fetchChats REJECTED, error:', action.payload)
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
  setTyping,
  removeChat
} = chatSlice.actions

export default chatSlice.reducer
