// TypeScript interfaces for API responses and data models
export interface User {
  id: string
  name: string
  email: string
  email_verified_at?: string
  profile?: UserProfile
  created_at: string
  updated_at: string
}

export interface UserProfile {
  id: string
  user_id: string
  phone?: string
  avatar?: string
  bio?: string
  date_of_birth?: string
  gender?: 'male' | 'female' | 'other'
  address?: string
  city?: string
  state?: string
  country?: string
  postal_code?: string
  preferences?: Record<string, any>
  created_at: string
  updated_at: string
}

export interface Property {
  id: string
  name: string
  slug: string
  description: string
  location: string
  address: string
  latitude?: number
  longitude?: number
  price: number
  price_per_sqft?: number
  bedrooms: number
  bathrooms: number
  sqft: number
  lot_size?: number
  year_built?: number
  property_type: string
  category_id: string
  amenities?: string[]
  features?: string[]
  status: string
  is_featured: boolean
  is_available_for_viewing: boolean
  meta_title?: string
  meta_description?: string
  virtual_tour_url?: string
  category?: PropertyCategory
  images?: PropertyImage[]
  primary_image?: PropertyImage
  model_3d?: Property3DModel
  created_at: string
  updated_at: string
  formatted_price?: string
  formatted_price_per_sqft?: string
  primary_image_url?: string
  image_urls?: string[]
}

export interface PropertyCategory {
  id: string
  name: string
  slug: string
  description?: string
  parent_id?: string
  sort_order: number
  is_active: boolean
  meta_title?: string
  meta_description?: string
  children?: PropertyCategory[]
  parent?: PropertyCategory
  created_at: string
  updated_at: string
}

export interface PropertyImage {
  id: string
  property_id: string
  image: string
  alt_text?: string
  is_primary: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface Property3DModel {
  id: string
  property_id: string
  model_file: string
  file_size: number
  file_format: string
  created_at: string
  updated_at: string
}

export interface Booking {
  id: string
  user_id: string
  property_id: string
  booking_date: string
  booking_time: string
  duration: number
  notes?: string
  status: string
  total_amount: number
  user?: User
  property?: Property
  payments?: Payment[]
  created_at: string
  updated_at: string
}

export interface Payment {
  id: string
  booking_id: string
  amount: number
  currency: string
  payment_method: string
  payment_gateway: string
  transaction_id?: string
  status: string
  processed_at?: string
  refunded_at?: string
  booking?: Booking
  created_at: string
  updated_at: string
}

export interface AuthResponse {
  success: boolean
  message: string
  data: {
    user: User
    token: string
    expires_in: number
  }
}

export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
  meta?: {
    current_page: number
    last_page: number
    per_page: number
    total: number
  }
}

export interface PaginatedResponse<T> {
  data: T[]
  current_page: number
  last_page: number
  per_page: number
  total: number
  from: number
  to: number
}

// Search and filter interfaces
export interface PropertySearchFilters {
  location?: string
  property_type?: string
  category_id?: string
  min_price?: number
  max_price?: number
  bedrooms?: number
  bathrooms?: number
  min_sqft?: number
  max_sqft?: number
  amenities?: string[]
  features?: string[]
  is_featured?: boolean
  status?: string
  sort_by?: string
  sort_order?: 'asc' | 'desc'
  page?: number
  per_page?: number
}

export interface PropertyContactRequest {
  name: string
  email: string
  phone?: string
  message: string
  preferred_contact_method?: 'email' | 'phone'
  preferred_contact_time?: string
}

export interface ScheduleViewingRequest {
  preferred_date: string
  preferred_time: string
  duration: number
  notes?: string
}

export interface BookingRequest {
  property_id: string
  booking_date: string
  booking_time: string
  duration: number
  notes?: string
}

export interface PaymentRequest {
  booking_id: string
  payment_method: string
  payment_gateway?: string
  amount?: number
}

export interface AnalyticsData {
  total_properties: number
  total_users: number
  total_bookings: number
  total_revenue: number
  monthly_revenue: number[]
  popular_properties: Property[]
  recent_bookings: Booking[]
  property_types_distribution: Record<string, number>
}

export interface DashboardStats {
  properties: {
    total: number
    active: number
    sold: number
    featured: number
  }
  bookings: {
    total: number
    pending: number
    confirmed: number
    completed: number
  }
  payments: {
    total_revenue: number
    monthly_revenue: number
    pending_payments: number
    completed_payments: number
  }
  users: {
    total: number
    active: number
    new_this_month: number
  }
}