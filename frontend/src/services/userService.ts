import { apiService } from './apiService'
import { API_ENDPOINTS } from '@/config/api'
import {
  ApiResponse,
  PaginatedResponse,
  User,
  UserProfile,
  Booking,
  Payment,
  Property,
  DashboardStats,
  AnalyticsData,
} from '@/types/api'

interface UpdateUserData {
  name?: string
  email?: string
  is_active?: boolean
  role?: string
}

class UserService {
  async getUsers(
    page?: number,
    perPage?: number,
    search?: string
  ): Promise<ApiResponse<PaginatedResponse<User>>> {
    const params = new URLSearchParams()
    if (page) params.append('page', page.toString())
    if (perPage) params.append('per_page', perPage.toString())
    if (search) params.append('search', search)

    const url = `${API_ENDPOINTS.USERS.LIST}${params.toString() ? '?' + params.toString() : ''}`
    return apiService.get<ApiResponse<PaginatedResponse<User>>>(url)
  }

  async getUser(id: string): Promise<ApiResponse<User>> {
    return apiService.get<ApiResponse<User>>(
      API_ENDPOINTS.USERS.DETAIL(id)
    )
  }

  async updateUser(
    id: string,
    data: UpdateUserData
  ): Promise<ApiResponse<User>> {
    return apiService.put<ApiResponse<User>>(
      API_ENDPOINTS.USERS.UPDATE(id),
      data
    )
  }

  async deleteUser(id: string): Promise<ApiResponse<null>> {
    return apiService.delete<ApiResponse<null>>(
      API_ENDPOINTS.USERS.DELETE(id)
    )
  }

  async getUserBookings(
    id: string,
    page?: number,
    perPage?: number
  ): Promise<ApiResponse<PaginatedResponse<Booking>>> {
    const params = new URLSearchParams()
    if (page) params.append('page', page.toString())
    if (perPage) params.append('per_page', perPage.toString())

    const url = `${API_ENDPOINTS.USERS.BOOKINGS(id)}${params.toString() ? '?' + params.toString() : ''}`
    return apiService.get<ApiResponse<PaginatedResponse<Booking>>>(url)
  }

  async getUserPayments(
    id: string,
    page?: number,
    perPage?: number
  ): Promise<ApiResponse<PaginatedResponse<Payment>>> {
    const params = new URLSearchParams()
    if (page) params.append('page', page.toString())
    if (perPage) params.append('per_page', perPage.toString())

    const url = `${API_ENDPOINTS.USERS.PAYMENTS(id)}${params.toString() ? '?' + params.toString() : ''}`
    return apiService.get<ApiResponse<PaginatedResponse<Payment>>>(url)
  }

  async getUserFavorites(
    id: string,
    page?: number,
    perPage?: number
  ): Promise<ApiResponse<PaginatedResponse<Property>>> {
    const params = new URLSearchParams()
    if (page) params.append('page', page.toString())
    if (perPage) params.append('per_page', perPage.toString())

    const url = `${API_ENDPOINTS.USERS.FAVORITES(id)}${params.toString() ? '?' + params.toString() : ''}`
    return apiService.get<ApiResponse<PaginatedResponse<Property>>>(url)
  }

  async addToFavorites(
    userId: string,
    propertyId: string
  ): Promise<ApiResponse<null>> {
    return apiService.post<ApiResponse<null>>(
      API_ENDPOINTS.USERS.ADD_FAVORITE(userId, propertyId)
    )
  }

  async removeFromFavorites(
    userId: string,
    propertyId: string
  ): Promise<ApiResponse<null>> {
    return apiService.delete<ApiResponse<null>>(
      API_ENDPOINTS.USERS.REMOVE_FAVORITE(userId, propertyId)
    )
  }

  // Analytics methods (Admin only)
  async getDashboardStats(): Promise<ApiResponse<DashboardStats>> {
    return apiService.get<ApiResponse<DashboardStats>>(
      API_ENDPOINTS.ANALYTICS.DASHBOARD
    )
  }

  async getUserAnalytics(): Promise<ApiResponse<AnalyticsData>> {
    return apiService.get<ApiResponse<AnalyticsData>>(
      API_ENDPOINTS.ANALYTICS.USERS
    )
  }

  // Helper methods
  getUserInitials(user: User): string {
    return user.name
      .split(' ')
      .map(word => word.charAt(0).toUpperCase())
      .slice(0, 2)
      .join('')
  }

  getUserAvatarUrl(user: User): string {
    if (user.profile?.avatar) {
      return user.profile.avatar.startsWith('http') 
        ? user.profile.avatar 
        : `${apiService.getBaseUrl()}/storage/avatars/${user.profile.avatar}`
    }
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=D4AF37&color=000000`
  }

  formatUserRole(role?: string): string {
    if (!role) return 'User'
    return role.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ')
  }

  isAdmin(user: User): boolean {
    return user.profile?.preferences?.role === 'admin' || false
  }

  getUserDisplayName(user: User): string {
    return user.name || user.email
  }

  formatJoinDate(createdAt: string): string {
    const date = new Date(createdAt)
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }
}

export const userService = new UserService()
export default userService