import { apiService } from './apiService'
import { API_ENDPOINTS } from '@/config/api'
import {
  ApiResponse,
  PaginatedResponse,
  Payment,
  PaymentRequest,
} from '@/types/api'

interface PaymentMethod {
  id: string
  name: string
  type: string
  gateway: string
  is_active: boolean
  config: Record<string, any>
}

interface ProcessPaymentData {
  booking_id: string
  payment_method_id: string
  amount?: number
  payment_data?: Record<string, any>
}

class PaymentService {
  async getPayments(
    page?: number,
    perPage?: number
  ): Promise<ApiResponse<PaginatedResponse<Payment>>> {
    const params = new URLSearchParams()
    if (page) params.append('page', page.toString())
    if (perPage) params.append('per_page', perPage.toString())

    const url = `${API_ENDPOINTS.PAYMENTS.LIST}${params.toString() ? '?' + params.toString() : ''}`
    return apiService.get<ApiResponse<PaginatedResponse<Payment>>>(url)
  }

  async getPayment(id: string): Promise<ApiResponse<Payment>> {
    return apiService.get<ApiResponse<Payment>>(
      API_ENDPOINTS.PAYMENTS.DETAIL(id)
    )
  }

  async getPaymentMethods(): Promise<ApiResponse<PaymentMethod[]>> {
    return apiService.get<ApiResponse<PaymentMethod[]>>(
      API_ENDPOINTS.PAYMENTS.METHODS
    )
  }

  async processPayment(data: ProcessPaymentData): Promise<ApiResponse<Payment>> {
    return apiService.post<ApiResponse<Payment>>(
      API_ENDPOINTS.PAYMENTS.PROCESS,
      data
    )
  }

  async refundPayment(
    id: string,
    reason?: string
  ): Promise<ApiResponse<Payment>> {
    return apiService.post<ApiResponse<Payment>>(
      API_ENDPOINTS.PAYMENTS.REFUND(id),
      { reason }
    )
  }

  // Helper methods
  getPaymentStatusLabel(status: string): string {
    const statuses: Record<string, string> = {
      pending: 'Pending',
      processing: 'Processing',
      completed: 'Completed',
      failed: 'Failed',
      refunded: 'Refunded',
    }
    return statuses[status] || status
  }

  getPaymentStatusColor(status: string): string {
    const colors: Record<string, string> = {
      pending: 'text-yellow-600 bg-yellow-100',
      processing: 'text-blue-600 bg-blue-100',
      completed: 'text-green-600 bg-green-100',
      failed: 'text-red-600 bg-red-100',
      refunded: 'text-gray-600 bg-gray-100',
    }
    return colors[status] || 'text-gray-600 bg-gray-100'
  }

  formatAmount(amount: number, currency: string = 'BDT'): string {
    const locale = currency === 'BDT' ? 'en-BD' : 'en-US'
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currency,
    }).format(amount)
  }

  getPaymentMethodIcon(method: string): string {
    const icons: Record<string, string> = {
      credit_card: '💳',
      debit_card: '💳',
      paypal: '🅿️',
      stripe: '💳',
      bank_transfer: '🏦',
      cash: '💵',
    }
    return icons[method] || '💳'
  }

  canRefund(payment: Payment): boolean {
    return payment.status === 'completed' && !payment.refunded_at
  }

  getPaymentGatewayLabel(gateway: string): string {
    const gateways: Record<string, string> = {
      stripe: 'Stripe',
      paypal: 'PayPal',
      square: 'Square',
      braintree: 'Braintree',
      authorize_net: 'Authorize.Net',
    }
    return gateways[gateway] || gateway
  }
}

export const paymentService = new PaymentService()
export default paymentService