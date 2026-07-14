import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { authService } from '../../services'
import { isTokenValid, clearAuthData } from '../../utils/tokenValidator'

// Load user from localStorage with error handling
let user = null
let token = null

try {
  const userStr = localStorage.getItem('user')
  const storedToken = localStorage.getItem('token')
  
  // Validate token
  if (storedToken && isTokenValid(storedToken)) {
    if (userStr && userStr !== 'undefined') {
      user = JSON.parse(userStr)
      token = storedToken
    }
  } else {
    // Clear invalid/expired token
    clearAuthData()
  }
} catch (error) {
  console.error('Error loading user from localStorage:', error)
  clearAuthData()
}

const initialState = {
  user: user || null,
  token: token || null,
  isAuthenticated: !!token,
  isLoading: false,
  error: null,
}

// Async thunks
export const login = createAsyncThunk(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await authService.login(credentials)
      console.log('Login response:', response)
      
      // Axios interceptor returns response.data directly
      // So response = { success: true, message: "...", data: { user, token, refreshToken } }
      const { user, token, refreshToken } = response.data
      
      localStorage.setItem('user', JSON.stringify(user))
      localStorage.setItem('token', token)
      if (refreshToken) {
        localStorage.setItem('refreshToken', refreshToken)
      }
      
      console.log('Login successful, token saved:', token.substring(0, 20) + '...')
      return { user, token, refreshToken }
    } catch (error) {
      console.error('Login error:', error)
      return rejectWithValue(error.response?.data?.message || 'Login failed')
    }
  }
)

export const register = createAsyncThunk(
  'auth/register',
  async (userData, { rejectWithValue }) => {
    try {
      const response = await authService.register(userData)
      // fetch returns raw server JSON: { success, message, data: { user, token, refreshToken } }
      const { user, token, refreshToken } = response.data
      localStorage.setItem('user', JSON.stringify(user))
      localStorage.setItem('token', token)
      if (refreshToken) {
        localStorage.setItem('refreshToken', refreshToken)
      }
      return { user, token, refreshToken }
    } catch (error) {
      const errorData = error.response?.data;
      if (errorData?.errors && Array.isArray(errorData.errors)) {
        const messages = errorData.errors.map(err => {
          if (typeof err === 'string') return err;
          return err.message || err.msg || 'Invalid value';
        });
        return rejectWithValue(messages.join(', '));
      }
      return rejectWithValue(errorData?.message || 'Registration failed')
    }
  }
)

export const logout = createAsyncThunk(
  'auth/logout',
  async (_, { rejectWithValue }) => {
    try {
      await authService.logout()
      localStorage.removeItem('user')
      localStorage.removeItem('token')
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Logout failed')
    }
  }
)

export const getCurrentUser = createAsyncThunk(
  'auth/getCurrentUser',
  async (_, { rejectWithValue }) => {
    try {
      const data = await authService.getCurrentUser()
      localStorage.setItem('user', JSON.stringify(data.user))
      return data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to get user')
    }
  }
)

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
    updateUser: (state, action) => {
      state.user = { ...state.user, ...action.payload }
      localStorage.setItem('user', JSON.stringify(state.user))
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(login.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(login.fulfilled, (state, action) => {
        state.isLoading = false
        state.isAuthenticated = true
        state.user = action.payload.user
        state.token = action.payload.token
      })
      .addCase(login.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload
      })
      
      // Register
      .addCase(register.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(register.fulfilled, (state, action) => {
        state.isLoading = false
        state.isAuthenticated = true
        state.user = action.payload.user
        state.token = action.payload.token
      })
      .addCase(register.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload
      })
      
      // Logout
      .addCase(logout.fulfilled, (state) => {
        state.user = null
        state.token = null
        state.isAuthenticated = false
        clearAuthData()
      })
      
      // Get current user
      .addCase(getCurrentUser.fulfilled, (state, action) => {
        state.user = action.payload.user
      })
  },
})

export const { clearError, updateUser } = authSlice.actions
export default authSlice.reducer
