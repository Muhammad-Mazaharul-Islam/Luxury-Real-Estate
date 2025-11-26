import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import { authService } from '@/services/authService'
import { User, AuthResponse } from '@/types/api'

export interface AuthState {
  user: User | null
  token: string | null
  isLoading: boolean
  isAuthenticated: boolean
  error: string | null
}

const initialState: AuthState = {
  user: authService.getCurrentUser(),
  token: authService.getAuthToken(),
  isLoading: false,
  isAuthenticated: authService.isAuthenticated(),
  error: null,
}

// Async thunks
export const loginUser = createAsyncThunk(
  'auth/login',
  async (credentials: { email: string; password: string; remember?: boolean }, { rejectWithValue }) => {
    try {
      const response = await authService.login(credentials)
      if (!response.success) {
        return rejectWithValue(response.message)
      }
      return response.data
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Login failed')
    }
  }
)

export const registerUser = createAsyncThunk(
  'auth/register',
  async (userData: { 
    name: string
    email: string
    password: string
    password_confirmation: string
    role?: string
  }, { rejectWithValue }) => {
    try {
      // Convert to Django format
      const [firstName, ...lastNameParts] = userData.name.split(' ')
      const registerData = {
        email: userData.email,
        password: userData.password,
        confirm_password: userData.password_confirmation,
        first_name: firstName,
        last_name: lastNameParts.join(' ') || '',
        role: userData.role || 'user'
      }
      const response = await authService.register(registerData)
      if (!response.success) {
        return rejectWithValue(response.message)
      }
      return response.data
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Registration failed')
    }
  }
)

export const logoutUser = createAsyncThunk(
  'auth/logout',
  async (_, { rejectWithValue }) => {
    try {
      await authService.logout()
      return null
    } catch (error: any) {
      // Even if logout fails on server, clear local data
      authService.clearAuthData()
      return null
    }
  }
)

export const getCurrentUser = createAsyncThunk(
  'auth/getMe',
  async (_, { rejectWithValue }) => {
    try {
      const response = await authService.getMe()
      if (!response.success) {
        return rejectWithValue(response.message)
      }
      return response.data
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to get user data')
    }
  }
)

export const updateProfile = createAsyncThunk(
  'auth/updateProfile',
  async (profileData: {
    name?: string
    email?: string
    phone?: string
    bio?: string
    date_of_birth?: string
    gender?: 'male' | 'female' | 'other'
    address?: string
    city?: string
    state?: string
    country?: string
    postal_code?: string
  }, { rejectWithValue }) => {
    try {
      const response = await authService.updateProfile(profileData)
      if (!response.success) {
        return rejectWithValue(response.message)
      }
      return response.data
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Profile update failed')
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
    clearAuth: (state) => {
      state.user = null
      state.token = null
      state.isAuthenticated = false
      state.error = null
      authService.clearAuthData()
      
      // Emit logout event
      try {
        const { eventBus, EVENTS } = require('@/utils/events')
        eventBus.emit(EVENTS.AUTH_LOGOUT)
      } catch (e) {
        console.warn('Failed to emit AUTH_LOGOUT event:', e)
      }
    },
    updateUser: (state, action: PayloadAction<User>) => {
      const user = action.payload
      const transformedUser = {
        ...user,
        name: user.name || `${user.first_name} ${user.last_name}`.trim() || user.username,
        phone: user.phone || user.phone_number || '',
      }
      state.user = transformedUser
      localStorage.setItem('luxury-estate-user', JSON.stringify(transformedUser))
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(loginUser.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoading = false
        // Transform user data to include computed fields
        const user = action.payload.user
        state.user = {
          ...user,
          name: user.name || `${user.first_name} ${user.last_name}`.trim() || user.username,
          phone: user.phone || user.phone_number || '',
        }
        state.token = action.payload.token
        state.isAuthenticated = true
        state.error = null
        
        // Emit auth event for other components to react (with a tiny delay to ensure state is committed)
        setTimeout(() => {
          try {
            const { eventBus, EVENTS } = require('@/utils/events')
            eventBus.emit(EVENTS.AUTH_LOGIN, state.user)
            console.log('📢 AUTH_LOGIN event emitted')
          } catch (e) {
            console.warn('Failed to emit AUTH_LOGIN event:', e)
          }
        }, 0)
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload as string
      })
      
      // Register
      .addCase(registerUser.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.isLoading = false
        // Transform user data to include computed fields
        const user = action.payload.user
        state.user = {
          ...user,
          name: user.name || `${user.first_name} ${user.last_name}`.trim() || user.username,
          phone: user.phone || user.phone_number || '',
        }
        state.token = action.payload.token
        state.isAuthenticated = true
        state.error = null
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload as string
      })
      
      // Logout
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null
        state.token = null
        state.isAuthenticated = false
        state.error = null
        state.isLoading = false
        
        // Emit logout event
        try {
          const { eventBus, EVENTS } = require('@/utils/events')
          eventBus.emit(EVENTS.AUTH_LOGOUT)
        } catch (e) {
          console.warn('Failed to emit AUTH_LOGOUT event:', e)
        }
      })
      
      // Get current user
      .addCase(getCurrentUser.pending, (state) => {
        state.isLoading = true
      })
      .addCase(getCurrentUser.fulfilled, (state, action) => {
        state.isLoading = false
        // Transform user data to include computed fields
        const user = action.payload
        state.user = {
          ...user,
          name: user.name || `${user.first_name} ${user.last_name}`.trim() || user.username,
          phone: user.phone || user.phone_number || '',
        }
        state.isAuthenticated = true
      })
      .addCase(getCurrentUser.rejected, (state) => {
        state.isLoading = false
        state.user = null
        state.token = null
        state.isAuthenticated = false
        authService.clearAuthData()
      })
      
      // Update profile
      .addCase(updateProfile.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.isLoading = false
        // Transform user data to include computed fields
        const user = action.payload
        const transformedUser = {
          ...user,
          name: user.name || `${user.first_name} ${user.last_name}`.trim() || user.username,
          phone: user.phone || user.phone_number || '',
        }
        state.user = transformedUser
        localStorage.setItem('luxury-estate-user', JSON.stringify(transformedUser))
      })
      .addCase(updateProfile.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload as string
      })
  },
})

export const { clearError, clearAuth, updateUser, setLoading } = authSlice.actions
export default authSlice.reducer