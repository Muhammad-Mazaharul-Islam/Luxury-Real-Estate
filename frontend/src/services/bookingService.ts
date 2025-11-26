import { apiService } from './apiService'
import { API_ENDPOINTS } from '@/config/api'
import {
  ApiResponse,
  PaginatedResponse,
  Booking,
  BookingRequest,
} from '@/types/api'

interface RescheduleBookingData {
  booking_date: string
  booking_time: string
  notes?: string
}

class BookingService {
  async getBookings(
    page?: number,
    perPage?: number
  ): Promise<ApiResponse<PaginatedResponse<Booking>>> {
    const params = new URLSearchParams()
    if (page) params.append('page', page.toString())
    if (perPage) params.append('per_page', perPage.toString())

    const url = `${API_ENDPOINTS.BOOKINGS.LIST}${params.toString() ? '?' + params.toString() : ''}`
    return apiService.get<ApiResponse<PaginatedResponse<Booking>>>(url)
  }

  async getBooking(id: string): Promise<ApiResponse<Booking>> {
    return apiService.get<ApiResponse<Booking>>(
      API_ENDPOINTS.BOOKINGS.DETAIL(id)
    )
  }

  async createBooking(data: BookingRequest): Promise<ApiResponse<Booking>> {
    return apiService.post<ApiResponse<Booking>>(
      API_ENDPOINTS.BOOKINGS.CREATE,
      data
    )
  }

  async updateBooking(
    id: string,
    data: Partial<BookingRequest>
  ): Promise<ApiResponse<Booking>> {
    return apiService.put<ApiResponse<Booking>>(
      API_ENDPOINTS.BOOKINGS.UPDATE(id),
      data
    )
  }

  async deleteBooking(id: string): Promise<ApiResponse<null>> {
    return apiService.delete<ApiResponse<null>>(
      API_ENDPOINTS.BOOKINGS.DELETE(id)
    )
  }

  async confirmBooking(id: string): Promise<ApiResponse<Booking>> {
    return apiService.post<ApiResponse<Booking>>(
      API_ENDPOINTS.BOOKINGS.CONFIRM(id)
    )
  }

  async cancelBooking(
    id: string,
    reason?: string
  ): Promise<ApiResponse<Booking>> {
    return apiService.post<ApiResponse<Booking>>(
      API_ENDPOINTS.BOOKINGS.CANCEL(id),
      { reason }
    )
  }

  async completeBooking(id: string): Promise<ApiResponse<Booking>> {
    return apiService.post<ApiResponse<Booking>>(
      API_ENDPOINTS.BOOKINGS.COMPLETE(id)
    )
  }

  async rescheduleBooking(
    id: string,
    data: RescheduleBookingData
  ): Promise<ApiResponse<Booking>> {
    return apiService.post<ApiResponse<Booking>>(
      API_ENDPOINTS.BOOKINGS.RESCHEDULE(id),
      data
    )
  }

  async completePayment(id: string, paymentData?: { payment_method?: string; bkash_number?: string }): Promise<ApiResponse<Booking>> {
    console.log('📡 Calling payment API:', API_ENDPOINTS.BOOKINGS.PAY(id))
    console.log('📦 Payment data:', paymentData)
    return apiService.post<ApiResponse<Booking>>(
      API_ENDPOINTS.BOOKINGS.PAY(id),
      paymentData || {}
    )
  }

  // Helper methods
  getBookingStatusLabel(status: string): string {
    const statuses: Record<string, string> = {
      pending: 'Pending',
      confirmed: 'Confirmed',
      paid: 'Paid',
      cancelled: 'Cancelled',
      completed: 'Completed',
    }
    return statuses[status] || status
  }

  getBookingStatusColor(status: string): string {
    const colors: Record<string, string> = {
      pending: 'text-yellow-600 bg-yellow-100',
      confirmed: 'text-blue-600 bg-blue-100',
      paid: 'text-green-600 bg-green-100',
      cancelled: 'text-red-600 bg-red-100',
      completed: 'text-gray-600 bg-gray-100',
    }
    return colors[status] || 'text-gray-600 bg-gray-100'
  }

  canCancelBooking(booking: Booking): boolean {
    const bookingDate = new Date(booking.booking_date)
    const now = new Date()
    const hoursDiff = (bookingDate.getTime() - now.getTime()) / (1000 * 60 * 60)
    
    // Can cancel if booking is at least 24 hours away and not already cancelled/completed
    return hoursDiff >= 24 && !['cancelled', 'completed'].includes(booking.status)
  }

  canRescheduleBooking(booking: Booking): boolean {
    const bookingDate = new Date(booking.booking_date)
    const now = new Date()
    const hoursDiff = (bookingDate.getTime() - now.getTime()) / (1000 * 60 * 60)
    
    // Can reschedule if booking is at least 48 hours away and confirmed/paid
    return hoursDiff >= 48 && ['confirmed', 'paid'].includes(booking.status)
  }

  formatBookingDateTime(date: string, time: string): string {
    const bookingDate = new Date(`${date}T${time}`)
    return bookingDate.toLocaleString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }
}

export const bookingService = new BookingService()
export default bookingService