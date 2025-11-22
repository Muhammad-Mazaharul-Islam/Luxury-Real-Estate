import { apiService } from './apiService'
import { API_ENDPOINTS } from '@/config/api'
import {
  AuthResponse,
  ApiResponse,
  User,
  UserProfile,
} from '@/types/api'

interface LoginCredentials {
  email: string
  password: string
  remember?: boolean
}

interface RegisterData {
  name: string
  email: string
  password: string
  password_confirmation: string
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
    const response = await apiService.post<AuthResponse>(
      API_ENDPOINTS.AUTH.LOGIN,
      credentials
    )

    if (response.success && response.data) {
      // Store auth data
      apiService.setAuthToken(response.data.token)
      localStorage.setItem('user', JSON.stringify(response.data.user))
    }

    return response
  }

  async register(data: RegisterData): Promise<AuthResponse> {
    const response = await apiService.post<AuthResponse>(
      API_ENDPOINTS.AUTH.REGISTER,
      data
    )

    if (response.success && response.data) {
      // Store auth data
      apiService.setAuthToken(response.data.token)
      localStorage.setItem('user', JSON.stringify(response.data.user))
    }

    return response
  }

  async logout(): Promise<ApiResponse<null>> {
    try {
      const response = await apiService.post<ApiResponse<null>>(
        API_ENDPOINTS.AUTH.LOGOUT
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
    const response = await apiService.post<AuthResponse>(
      API_ENDPOINTS.AUTH.REFRESH
    )

    if (response.success && response.data) {
      apiService.setAuthToken(response.data.token)
    }

    return response
  }

  // Helper methods
  getCurrentUser(): User | null {
    const userStr = localStorage.getItem('user')
    return userStr ? JSON.parse(userStr) : null
  }

  isAuthenticated(): boolean {
    return apiService.isAuthenticated()
  }

  clearAuthData(): void {
    apiService.clearAuth()
    localStorage.removeItem('user')
  }

  getAuthToken(): string | null {
    return localStorage.getItem('auth_token')
  }
}

export const authService = new AuthService()
export default authService