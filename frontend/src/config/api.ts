// API Configuration
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

// API Endpoints
export const API_ENDPOINTS = {
  // Auth
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    LOGOUT: '/auth/logout',
    REFRESH: '/auth/refresh',
    ME: '/auth/me',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
    UPDATE_PROFILE: '/auth/profile',
    CHANGE_PASSWORD: '/auth/change-password',
  },
  
  // Properties
  PROPERTIES: {
    LIST: '/properties',
    DETAIL: (id: string) => `/properties/${id}`,
    SIMILAR: (id: string) => `/properties/${id}/similar`,
    SEARCH: '/properties/search',
    FEATURED: '/properties/featured',
    CREATE: '/properties',
    UPDATE: (id: string) => `/properties/${id}`,
    DELETE: (id: string) => `/properties/${id}`,
    UPLOAD_IMAGES: (id: string) => `/properties/${id}/images`,
    DELETE_IMAGE: (id: string, imageId: string) => `/properties/${id}/images/${imageId}`,
    UPLOAD_3D_MODEL: (id: string) => `/properties/${id}/3d-model`,
    TRACK_VIEW: (id: string) => `/properties/${id}/view`,
    CONTACT_AGENT: (id: string) => `/properties/${id}/contact`,
    SCHEDULE_VIEWING: (id: string) => `/properties/${id}/schedule-viewing`,
  },
  
  // Categories
  CATEGORIES: {
    LIST: '/categories',
    DETAIL: (id: string) => `/categories/${id}`,
    PROPERTIES: (id: string) => `/categories/${id}/properties`,
    CREATE: '/categories',
    UPDATE: (id: string) => `/categories/${id}`,
    DELETE: (id: string) => `/categories/${id}`,
  },
  
  // Users
  USERS: {
    LIST: '/users',
    DETAIL: (id: string) => `/users/${id}`,
    UPDATE: (id: string) => `/users/${id}`,
    DELETE: (id: string) => `/users/${id}`,
    BOOKINGS: (id: string) => `/users/${id}/bookings`,
    PAYMENTS: (id: string) => `/users/${id}/payments`,
    FAVORITES: (id: string) => `/users/${id}/favorites`,
    ADD_FAVORITE: (id: string, propertyId: string) => `/users/${id}/favorites/${propertyId}`,
    REMOVE_FAVORITE: (id: string, propertyId: string) => `/users/${id}/favorites/${propertyId}`,
  },
  
  // Bookings
  BOOKINGS: {
    LIST: '/bookings',
    CREATE: '/bookings',
    DETAIL: (id: string) => `/bookings/${id}`,
    UPDATE: (id: string) => `/bookings/${id}`,
    DELETE: (id: string) => `/bookings/${id}`,
    CONFIRM: (id: string) => `/bookings/${id}/confirm`,
    CANCEL: (id: string) => `/bookings/${id}/cancel`,
    COMPLETE: (id: string) => `/bookings/${id}/complete`,
    RESCHEDULE: (id: string) => `/bookings/${id}/reschedule`,
  },
  
  // Payments
  PAYMENTS: {
    LIST: '/payments',
    DETAIL: (id: string) => `/payments/${id}`,
    PROCESS: '/payments/process',
    REFUND: (id: string) => `/payments/refund/${id}`,
    METHODS: '/payments/methods',
  },
  
  // Analytics (Admin only)
  ANALYTICS: {
    DASHBOARD: '/analytics/dashboard',
    PROPERTIES: '/analytics/properties',
    BOOKINGS: '/analytics/bookings',
    PAYMENTS: '/analytics/payments',
    USERS: '/analytics/users',
  },
}

// Property Types
export const PROPERTY_TYPES = {
  house: 'House',
  apartment: 'Apartment',
  condo: 'Condo',
  townhouse: 'Townhouse',
  villa: 'Villa',
  penthouse: 'Penthouse',
  land: 'Land',
  commercial: 'Commercial',
} as const

// Property Status
export const PROPERTY_STATUS = {
  active: 'Active',
  inactive: 'Inactive',
  sold: 'Sold',
  rented: 'Rented',
  under_contract: 'Under Contract',
} as const

// Booking Status
export const BOOKING_STATUS = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  paid: 'Paid',
  cancelled: 'Cancelled',
  completed: 'Completed',
} as const

// Payment Status
export const PAYMENT_STATUS = {
  pending: 'Pending',
  processing: 'Processing',
  completed: 'Completed',
  failed: 'Failed',
  refunded: 'Refunded',
} as const

export type PropertyType = keyof typeof PROPERTY_TYPES
export type PropertyStatus = keyof typeof PROPERTY_STATUS
export type BookingStatus = keyof typeof BOOKING_STATUS
export type PaymentStatus = keyof typeof PAYMENT_STATUS