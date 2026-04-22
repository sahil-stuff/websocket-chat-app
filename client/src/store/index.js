import { configureStore } from '@reduxjs/toolkit'
import authReducer from './slices/authSlice'
import chatReducer from './slices/chatSlice'
import messageReducer from './slices/messageSlice'
import storyReducer from './slices/storySlice'
import userReducer from './slices/userSlice'
import notificationReducer from './slices/notificationSlice'
import communityReducer from './slices/communitySlice'
import groupReducer from './slices/groupSlice'
import voiceChannelReducer from './slices/voiceChannelSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    chat: chatReducer,
    message: messageReducer,
    story: storyReducer,
    user: userReducer,
    notifications: notificationReducer,
    community: communityReducer,
    groups: groupReducer,
    voiceChannel: voiceChannelReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // Ignore these action types
        ignoredActions: ['socket/connect', 'socket/disconnect'],
      },
    }),
})

export default store
