import { apiService } from './apiService'
import { API_ENDPOINTS } from '@/config/api'
import {
  AuthResponse,
  ApiResponse,
  User,
} from '@/types/api'

interface LoginCredentials {
  email: string
  password: string
  remember?: boolean
}

interface RegisterData {
  email: string
  password: string
  confirm_password: string
  first_name: string
  last_name: string
  role?: string
  phone_number?: string
  terms_accepted?: boolean
}

interface ForgotPasswordData {
  email: string
}

interface ResetPasswordData {
  email: string
  password: string
  password_confirmation: string
  token: string
}

interface UpdateProfileData {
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
  preferences?: Record<string, any>
}

interface ChangePasswordData {
  current_password: string
  password: string
  password_confirmation: string
}

class AuthService {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    console.log('🔗 Attempting login with:', { email: credentials.email, password: '***' })
    console.log('🎯 Login endpoint:', API_ENDPOINTS.AUTH.LOGIN)
    
    try {
      const response = await apiService.post<AuthResponse>(
        API_ENDPOINTS.AUTH.LOGIN,
        credentials
      )

      console.log('✅ Login response:', response)

      if (response.success && response.data) {
        // Django JWT response format: {access: string, refresh: string, user: User}
        apiService.setAuthToken(response.data.access || response.data.token)
        localStorage.setItem('luxury-estate-refresh', response.data.refresh || '')
        
        // Transform Django user data to match frontend expectations
        const user = response.data.user
        const transformedUser = {
          ...user,
          name: `${user.first_name} ${user.last_name}`.trim() || user.username,
          phone: user.phone_number || '',
        }
        localStorage.setItem('luxury-estate-user', JSON.stringify(transformedUser))
        console.log('🔒 Tokens stored successfully')
      }

      return response
    } catch (error) {
      console.error('❌ Login error:', error)
      throw error
    }
  }

  async register(data: RegisterData): Promise<AuthResponse> {
    const response = await apiService.post<AuthResponse>(
      API_ENDPOINTS.AUTH.REGISTER,
      data
    )

    if (response.success && response.data) {
      // Django JWT response format
      apiService.setAuthToken(response.data.access || response.data.token)
      localStorage.setItem('luxury-estate-refresh', response.data.refresh || '')
      
      // Transform Django user data to match frontend expectations
      const user = response.data.user
      const transformedUser = {
        ...user,
        name: `${user.first_name} ${user.last_name}`.trim() || user.username,
        phone: user.phone_number || '',
      }
      localStorage.setItem('luxury-estate-user', JSON.stringify(transformedUser))
    }

    return response
  }

  async logout(): Promise<ApiResponse<null>> {
    try {
      const refreshToken = localStorage.getItem('luxury-estate-refresh')
      const response = await apiService.post<ApiResponse<null>>(
        API_ENDPOINTS.AUTH.LOGOUT,
        { refresh_token: refreshToken }
      )
      return response
    } finally {
      // Clear auth data regardless of API response
      this.clearAuthData()
    }
  }

  async forgotPassword(data: ForgotPasswordData): Promise<ApiResponse<null>> {
    return apiService.post<ApiResponse<null>>(
      API_ENDPOINTS.AUTH.FORGOT_PASSWORD,
      data
    )
  }

  async resetPassword(data: ResetPasswordData): Promise<ApiResponse<null>> {
    return apiService.post<ApiResponse<null>>(
      API_ENDPOINTS.AUTH.RESET_PASSWORD,
      data
    )
  }

  async getMe(): Promise<ApiResponse<User>> {
    return apiService.get<ApiResponse<User>>(API_ENDPOINTS.AUTH.ME)
  }

  async updateProfile(data: UpdateProfileData): Promise<ApiResponse<User>> {
    return apiService.put<ApiResponse<User>>(
      API_ENDPOINTS.AUTH.UPDATE_PROFILE,
      data
    )
  }

  async changePassword(data: ChangePasswordData): Promise<ApiResponse<null>> {
    return apiService.post<ApiResponse<null>>(
      API_ENDPOINTS.AUTH.CHANGE_PASSWORD,
      data
    )
  }

  async refreshToken(): Promise<AuthResponse> {
    const refreshToken = localStorage.getItem('luxury-estate-refresh')
    const response = await apiService.post<AuthResponse>(
      API_ENDPOINTS.AUTH.REFRESH,
      { refresh: refreshToken }
    )

    if (response.success && response.data) {
      apiService.setAuthToken(response.data.access || response.data.token)
      if (response.data.refresh) {
        localStorage.setItem('luxury-estate-refresh', response.data.refresh)
      }
    }

    return response
  }

  // Helper methods
  getCurrentUser(): User | null {
    const userStr = localStorage.getItem('luxury-estate-user')
    return userStr ? JSON.parse(userStr) : null
  }

  isAuthenticated(): boolean {
    return apiService.isAuthenticated()
  }

  clearAuthData(): void {
    apiService.clearAuth()
    localStorage.removeItem('luxury-estate-user')
    localStorage.removeItem('luxury-estate-refresh')
  }

  getAuthToken(): string | null {
    return localStorage.getItem('luxury-estate-token')
  }
}

export const authService = new AuthService()
export default authService