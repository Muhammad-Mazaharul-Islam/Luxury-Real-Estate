// Export all API services
export { authService, default as AuthService } from './authService'
export { propertyService, default as PropertyService } from './propertyService'
export { categoryService, default as CategoryService } from './categoryService'
export { bookingService, default as BookingService } from './bookingService'
export { paymentService, default as PaymentService } from './paymentService'
export { userService, default as UserService } from './userService'
export { apiService, default as ApiService } from './apiService'

// Re-export commonly used types
export type {
  User,
  Property,
  PropertyCategory,
  Booking,
  Payment,
  AuthResponse,
  ApiResponse,
  PropertySearchFilters,
} from '@/types/api'