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
      try {
        const token = localStorage.getItem('luxury-estate-token')
        if (token) {
          // Verify token with backend
          // const userData = await verifyToken(token)
          // dispatch({ type: 'LOGIN_SUCCESS', payload: userData })
          
          // Mock user for development
          const mockUser: User = {
            id: '1',
            email: 'user@example.com',
            name: 'John Doe',
            role: 'user',
            verified: true,
          }
          dispatch({ type: 'LOGIN_SUCCESS', payload: mockUser })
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
  const login = async (email: string, _password: string) => {
    dispatch({ type: 'SET_LOADING', payload: true })
    
    try {
      // API call to authenticate user
      // const response = await authAPI.login(email, password)
      
      // Mock login for development
      const mockUser: User = {
        id: '1',
        email,
        name: 'John Doe',
        role: 'user',
        verified: true,
      }
      
      // Store token
      localStorage.setItem('luxury-estate-token', 'mock-token')
      
      dispatch({ type: 'LOGIN_SUCCESS', payload: mockUser })
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false })
      throw error
    }
  }

  // Register function
  const register = async (userData: RegisterData) => {
    dispatch({ type: 'SET_LOADING', payload: true })
    
    try {
      // API call to register user
      // const response = await authAPI.register(userData)
      
      // Mock registration for development
      const newUser: User = {
        id: Date.now().toString(),
        email: userData.email,
        name: userData.name,
        role: userData.role || 'user',
        verified: false,
      }
      
      // Store token
      localStorage.setItem('luxury-estate-token', 'mock-token')
      
      dispatch({ type: 'LOGIN_SUCCESS', payload: newUser })
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false })
      throw error
    }
  }

  // Logout function
  const logout = () => {
    localStorage.removeItem('luxury-estate-token')
    dispatch({ type: 'LOGOUT' })
  }

  // Update profile function
  const updateProfile = async (userData: Partial<User>) => {
    if (!state.user) return
    
    try {
      // API call to update user profile
      // const response = await authAPI.updateProfile(userData)
      
      // Mock update for development
      const updatedUser = { ...state.user, ...userData }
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