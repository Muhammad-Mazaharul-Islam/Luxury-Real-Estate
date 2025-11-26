import { apiService } from './apiService'

export const adminService = {
  /**
   * Get admin dashboard statistics
   */
  getStats: async () => {
    try {
      const response = await apiService.get('/api/admin/stats/')
      console.log('📊 Admin stats response:', response)
      return response
    } catch (error) {
      console.error('❌ Error fetching admin stats:', error)
      return {
        success: false,
        data: {
          properties: { total: 0, change: 0, trend: 'up' },
          users: { total: 0, change: 0, trend: 'up' },
          bookings: { total: 0, change: 0, trend: 'up' },
          revenue: { total: 0, change: 0, trend: 'up' }
        }
      }
    }
  },

  /**
   * Get property status distribution
   */
  getPropertyStatus: async () => {
    try {
      const response = await apiService.get('/api/admin/property-status/')
      console.log('📊 Property status response:', response)
      return response
    } catch (error) {
      console.error('❌ Error fetching property status:', error)
      return { success: false, data: [] }
    }
  },

  /**
   * Get revenue chart data (monthly)
   */
  getRevenueChart: async () => {
    try {
      const response = await apiService.get('/api/admin/revenue-chart/')
      console.log('📊 Revenue chart response:', response)
      return response
    } catch (error) {
      console.error('❌ Error fetching revenue chart:', error)
      return { success: false, data: { labels: [], data: [] } }
    }
  },

  /**
   * Get bookings chart data (weekly)
   */
  getBookingsChart: async () => {
    try {
      const response = await apiService.get('/api/admin/bookings-chart/')
      console.log('📊 Bookings chart response:', response)
      return response
    } catch (error) {
      console.error('❌ Error fetching bookings chart:', error)
      return { success: false, data: { labels: [], data: [] } }
    }
  },

  /**
   * Get recent activity
   */
  getRecentActivity: async () => {
    try {
      const response = await apiService.get('/api/admin/recent-activity/')
      console.log('📊 Recent activity response:', response)
      return response
    } catch (error) {
      console.error('❌ Error fetching recent activity:', error)
      return { success: false, data: [] }
    }
  }
}
