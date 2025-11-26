// API Configuration
export const API_BASE_URL = 'http://localhost:8000'
console.log('🔧 API_BASE_URL:', API_BASE_URL)

// API Endpoints
export const API_ENDPOINTS = {
  // Auth - Django JWT endpoints
  AUTH: {
    LOGIN: '/api/users/login/',
    REGISTER: '/api/users/register/',
    LOGOUT: '/api/users/logout/',
    REFRESH: '/api/auth/token/refresh/',
    ME: '/api/users/profile/',
    FORGOT_PASSWORD: '/api/auth/forgot-password',
    RESET_PASSWORD: '/api/auth/reset-password',
    UPDATE_PROFILE: '/api/users/profile/',
    CHANGE_PASSWORD: '/api/users/change-password/',
  },
  
  // Properties - Django endpoints with enhanced 3D support
  PROPERTIES: {
    LIST: '/api/properties/properties/',
    DETAIL: (id: string) => `/api/properties/properties/${id}/`,
    SIMILAR: (id: string) => `/api/properties/properties/${id}/similar`,
    SEARCH: '/api/properties/search/',
    FEATURED: '/api/properties/featured/',
    CREATE: '/api/properties/properties/',
    UPDATE: (id: string) => `/api/properties/properties/${id}/`,
    DELETE: (id: string) => `/api/properties/properties/${id}/`,
    
    // All 3D data is included in the main property detail endpoint
    // No separate endpoints needed - Django backend includes everything
    
    // Django backend endpoints
    UPLOAD_IMAGES: (id: string) => `/api/properties/images/`,
    DELETE_IMAGE: (id: string, imageId: string) => `/api/properties/images/${imageId}/`,
    TRACK_VIEW: (id: string) => `/api/properties/properties/${id}/view`,
    CONTACT_AGENT: (id: string) => `/api/properties/properties/${id}/inquire/`,
    SCHEDULE_VIEWING: (id: string) => `/api/bookings/create/`,
  },
  
  // Users - Django endpoints  
  USERS: {
    LIST: '/api/users/users/',
    DETAIL: (id: string) => `/api/users/users/${id}/`,
    UPDATE: (id: string) => `/api/users/users/${id}/`,
    DELETE: (id: string) => `/api/users/users/${id}/`,
    BOOKINGS: (id: string) => `/api/bookings/bookings/?user=${id}`,
    PAYMENTS: (id: string) => `/api/payments/payments/?user=${id}`,
    FAVORITES: (id: string) => `/api/properties/favorites/?user=${id}`,
    ADD_FAVORITE: (propertyId: string) => `/api/properties/${propertyId}/favorite/`,
    REMOVE_FAVORITE: (propertyId: string) => `/api/properties/${propertyId}/favorite/`,
  },
  
  // Categories - Property categories endpoints
  CATEGORIES: {
    LIST: '/api/properties/categories/',
    DETAIL: (id: string) => `/api/properties/categories/${id}/`,
    CREATE: '/api/properties/categories/',
    UPDATE: (id: string) => `/api/properties/categories/${id}/`,
    DELETE: (id: string) => `/api/properties/categories/${id}/`,
    PROPERTIES: (id: string) => `/api/properties/categories/${id}/properties/`,
  },
  
  // Bookings - Django endpoints
  BOOKINGS: {
    LIST: '/api/bookings/bookings/',
    CREATE: '/api/bookings/create/',
    DETAIL: (id: string) => `/api/bookings/bookings/${id}/`,
    UPDATE: (id: string) => `/api/bookings/bookings/${id}/`,
    DELETE: (id: string) => `/api/bookings/bookings/${id}/`,
    CONFIRM: (id: string) => `/api/bookings/${id}/confirm/`,
    CANCEL: (id: string) => `/api/bookings/${id}/cancel/`,
    COMPLETE: (id: string) => `/api/bookings/${id}/complete/`,
    RESCHEDULE: (id: string) => `/api/bookings/${id}/reschedule/`,
    PAY: (id: string) => `/api/bookings/${id}/pay/`,
  },
  
  // Payments - Django endpoints
  PAYMENTS: {
    LIST: '/api/payments/payments/',
    DETAIL: (id: string) => `/api/payments/payments/${id}/`,
    PROCESS: '/api/payments/create-payment-intent/',
    REFUND: (id: string) => `/api/payments/refund/${id}/`,
    METHODS: '/api/payments/methods/',
  },
  
  // Analytics (Admin only)
  ANALYTICS: {
    DASHBOARD: '/api/analytics/dashboard',
    PROPERTIES: '/api/analytics/properties',
    BOOKINGS: '/api/analytics/bookings',
    PAYMENTS: '/api/analytics/payments',
    USERS: '/api/analytics/users',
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