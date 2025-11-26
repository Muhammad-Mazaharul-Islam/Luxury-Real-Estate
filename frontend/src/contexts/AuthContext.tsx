import { createContext, useContext, useReducer, useEffect, ReactNode } from 'react'

// Auth types
export interface User {
  id: string
  email: string
  name: string
  avatar?: string
  role: 'user' | 'agent' | 'admin'
  verified: boolean
}

export interface AuthContextType {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (userData: RegisterData) => Promise<void>
  logout: () => void
  updateProfile: (userData: Partial<User>) => Promise<void>
}

interface RegisterData {
  email: string
  password: string
  name: string
  role?: 'user' | 'agent'
}

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
}

type AuthAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_USER'; payload: User | null }
  | { type: 'LOGIN_SUCCESS'; payload: User }
  | { type: 'LOGOUT' }

// Auth reducer
const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload }
    case 'SET_USER':
      return { 
        ...state, 
        user: action.payload, 
        isAuthenticated: !!action.payload,
        isLoading: false 
      }
    case 'LOGIN_SUCCESS':
      return { 
        ...state, 
        user: action.payload, 
        isAuthenticated: true,
        isLoading: false 
      }
    case 'LOGOUT':
      return { 
        ...state, 
        user: null, 
        isAuthenticated: false,
        isLoading: false 
      }
    default:
      return state
  }
}

// Create context
const AuthContext = createContext<AuthContextType | undefined>(undefined)

// Hook to use auth context
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

// Auth provider component
interface AuthProviderProps {
  children: ReactNode
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [state, dispatch] = useReducer(authReducer, {
    user: null,
    isAuthenticated: false,
    isLoading: true,
  })

  // Check for existing session on mount
  useEffect(() => {
    const initializeAuth = async () => {
      dispatch({ type: 'SET_LOADING', payload: true })
      try {
        // Migration: Move old localStorage keys to new keys
        const oldUser = localStorage.getItem('user')
        const oldToken = localStorage.getItem('auth_token')
        
        if (oldUser && !localStorage.getItem('luxury-estate-user')) {
          console.log('🔄 Migrating old user data to new format')
          localStorage.setItem('luxury-estate-user', oldUser)
          localStorage.removeItem('user')
        }
        
        if (oldToken && !localStorage.getItem('luxury-estate-token')) {
          console.log('🔄 Migrating old token to new format')
          localStorage.setItem('luxury-estate-token', oldToken)
          localStorage.removeItem('auth_token')
        }
        
        const token = localStorage.getItem('luxury-estate-token')
        const userDataStr = localStorage.getItem('luxury-estate-user')
        
        if (token && userDataStr) {
          try {
            const userData = JSON.parse(userDataStr)
            
            // Verify token is still valid by checking with backend
            const response = await fetch('http://localhost:8000/api/users/profile/', {
              headers: {
                'Authorization': `Bearer ${token}`
              }
            })
            
            if (response.ok) {
              const result = await response.json()
              const freshUserData = result.data || result
              
              const user: User = {
                id: freshUserData.id?.toString() || userData.id,
                email: freshUserData.email || userData.email,
                name: freshUserData.first_name && freshUserData.last_name 
                  ? `${freshUserData.first_name} ${freshUserData.last_name}`.trim()
                  : freshUserData.username || userData.name,
                role: freshUserData.role || userData.role,
                verified: freshUserData.is_active !== undefined ? freshUserData.is_active : userData.verified,
              }
              
              localStorage.setItem('luxury-estate-user', JSON.stringify(user))
              dispatch({ type: 'LOGIN_SUCCESS', payload: user })
            } else {
              // Token invalid, clear everything
              localStorage.removeItem('luxury-estate-token')
              localStorage.removeItem('luxury-estate-user')
              dispatch({ type: 'SET_LOADING', payload: false })
            }
          } catch (e) {
            console.error('Failed to verify user session:', e)
            localStorage.removeItem('luxury-estate-token')
            localStorage.removeItem('luxury-estate-user')
            dispatch({ type: 'SET_LOADING', payload: false })
          }
        } else {
          dispatch({ type: 'SET_LOADING', payload: false })
        }
      } catch (error) {
        console.error('Auth initialization failed:', error)
        localStorage.removeItem('luxury-estate-token')
      } finally {
        dispatch({ type: 'SET_LOADING', payload: false })
      }
    }

    initializeAuth()
  }, [])

  // Login function
  const login = async (email: string, password: string) => {
    dispatch({ type: 'SET_LOADING', payload: true })
    
    try {
      // Real API call to Django backend
      const response = await fetch('http://localhost:8000/api/users/login/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      
      if (!response.ok) {
        throw new Error('Login failed')
      }
      
      const data = await response.json()
      
      // Handle Django response format: {success, message, data: {user, token, access, refresh}}
      const userData = data.data?.user || data.user
      
      const user: User = {
        id: userData.id.toString(),
        email: userData.email,
        name: userData.first_name && userData.last_name 
          ? `${userData.first_name} ${userData.last_name}`.trim()
          : userData.username,
        role: userData.role || 'user',
        verified: userData.is_active || false,
      }
      
      // Store token and user data
      const token = data.data?.access || data.access || data.token || 'token'
      localStorage.setItem('luxury-estate-token', token)
      localStorage.setItem('luxury-estate-user', JSON.stringify(user))
      
      dispatch({ type: 'LOGIN_SUCCESS', payload: user })
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false })
      throw error
    }
  }

  // Register function
  const register = async (userData: RegisterData) => {
    dispatch({ type: 'SET_LOADING', payload: true })
    
    try {
      const response = await fetch('http://localhost:8000/api/users/register/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: userData.email,
          password: userData.password,
          username: userData.email.split('@')[0],
          first_name: userData.name.split(' ')[0],
          last_name: userData.name.split(' ').slice(1).join(' '),
          role: userData.role || 'user'
        })
      })
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Registration failed')
      }
      
      const result = await response.json()
      
      if (!result.success || !result.data) {
        throw new Error(result.message || 'Registration failed')
      }
      
      const registeredUser = result.data.user
      
      const newUser: User = {
        id: registeredUser.id.toString(),
        email: registeredUser.email,
        name: registeredUser.first_name && registeredUser.last_name
          ? `${registeredUser.first_name} ${registeredUser.last_name}`.trim()
          : registeredUser.username,
        role: registeredUser.role || 'user',
        verified: registeredUser.is_active || false,
      }
      
      // Store token and user data
      const token = result.data.access || result.data.token
      localStorage.setItem('luxury-estate-token', token)
      localStorage.setItem('luxury-estate-user', JSON.stringify(newUser))
      
      dispatch({ type: 'LOGIN_SUCCESS', payload: newUser })
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false })
      throw error
    }
  }

  // Logout function
  const logout = () => {
    localStorage.removeItem('luxury-estate-token')
    localStorage.removeItem('luxury-estate-user')
    dispatch({ type: 'LOGOUT' })
  }

  // Update profile function
  const updateProfile = async (userData: Partial<User>) => {
    if (!state.user) return
    
    try {
      const token = localStorage.getItem('luxury-estate-token')
      
      const response = await fetch('http://localhost:8000/api/users/profile/', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          first_name: userData.name?.split(' ')[0],
          last_name: userData.name?.split(' ').slice(1).join(' '),
          email: userData.email
        })
      })
      
      if (!response.ok) {
        throw new Error('Failed to update profile')
      }
      
      const result = await response.json()
      const updatedUserData = result.data || result
      
      const updatedUser: User = {
        ...state.user,
        email: updatedUserData.email || state.user.email,
        name: updatedUserData.first_name && updatedUserData.last_name
          ? `${updatedUserData.first_name} ${updatedUserData.last_name}`.trim()
          : updatedUserData.username || state.user.name,
        verified: updatedUserData.is_active !== undefined ? updatedUserData.is_active : state.user.verified
      }
      
      localStorage.setItem('luxury-estate-user', JSON.stringify(updatedUser))
      dispatch({ type: 'SET_USER', payload: updatedUser })
    } catch (error) {
      throw error
    }
  }

  const contextValue: AuthContextType = {
    user: state.user,
    isAuthenticated: state.isAuthenticated,
    isLoading: state.isLoading,
    login,
    register,
    logout,
    updateProfile,
  }

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  )
}

export default AuthProvider