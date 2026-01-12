import { configureStore } from '@reduxjs/toolkit'
import authReducer from './slices/authSlice'
import chatReducer from './slices/chatSlice'
import messageReducer from './slices/messageSlice'
import storyReducer from './slices/storySlice'
import userReducer from './slices/userSlice'
import notificationReducer from './slices/notificationSlice'
import communityReducer from './slices/communitySlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    chat: chatReducer,
    message: messageReducer,
    story: storyReducer,
    user: userReducer,
    notifications: notificationReducer,
    community: communityReducer,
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
