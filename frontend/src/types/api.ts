// TypeScript interfaces for API responses and data models
export interface User {
  id: string
  username: string
  email: string
  first_name: string
  last_name: string
  name?: string // Computed from first_name + last_name (added by frontend)
  role: 'admin' | 'user' | 'agent'
  phone_number?: string
  phone?: string // Alias for phone_number (added by frontend)
  avatar?: string
  bio?: string
  is_verified: boolean
  email_verified_at?: string
  phone_verified_at?: string
  license_number?: string
  company_name?: string
  years_experience?: number
  profile?: UserProfile
  last_login?: string
  date_joined: string
  // Django backend fields
  notification_preferences?: Record<string, any>
  timezone?: string
  language_preference?: string
}

export interface UserProfile {
  id: string
  user_id: string
  role?: 'admin' | 'user' | 'agent' // Role can be in profile too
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
  city?: string
  state?: string
  country?: string
  zip_code?: string
  latitude?: number
  longitude?: number
  price: number
  price_per_sqft?: number
  bedrooms: number
  bathrooms: number
  square_feet: number // Match backend field name
  lot_size?: number
  year_built?: number
  floors?: number
  property_type: string
  category?: PropertyCategory
  amenities?: string[]
  features?: string[]
  status: string
  currency?: string
  is_featured?: boolean
  is_available?: boolean
  available_from?: string
  available_until?: string
  view_count?: number
  inquiry_count?: number
  listing_date?: string
  meta_title?: string
  meta_description?: string
  
  // Agent relationship
  agent?: User
  agent_id?: string
  
  // Original media
  images?: PropertyImage[]
  videos?: PropertyVideo[]
  
  // Enhanced 3D Media
  images_3d?: PropertyImage3D[]
  videos_3d?: PropertyVideo3D[]
  models_3d?: Property3DModel[]
  documents_3d?: PropertyDocument3D[]
  virtual_tours_3d?: PropertyVirtualTour3D[]
  media_summary?: PropertyMediaSummary
  
  // Convenience properties for UI compatibility
  title?: string // Alias for name for backward compatibility
  area?: number  // Alias for square_feet for backward compatibility
  listing_type?: string // Derived from status
  
  created_at: string
  updated_at: string
  primary_3d_image?: PropertyImage3D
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
  image_url?: string // URL for accessing the image
  alt_text?: string
  is_primary: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface PropertyVideo {
  id: string
  property_id: string
  video: string
  video_url?: string
  title?: string
  description?: string
  thumbnail?: string
  duration?: number
  file_size?: number
  sort_order: number
  created_at: string
  updated_at: string
}

// Enhanced 3D Media Interfaces
export interface PropertyImage3D {
  id: string
  property_obj: string
  image: string
  image_url: string
  title?: string
  description?: string
  alt_text?: string
  is_primary: boolean
  is_featured: boolean
  room_type: string
  order: number
  width?: number
  height?: number
  file_size?: number
  created_at: string
  updated_at: string
}

export interface PropertyVideo3D {
  id: string
  property_obj: string
  video: string
  video_url: string
  thumbnail?: string
  thumbnail_url?: string
  title: string
  description?: string
  video_type: string
  duration?: number
  file_size?: number
  width?: number
  height?: number
  is_featured: boolean
  created_at: string
  updated_at: string
}

export interface Property3DModel {
  id: string
  property_obj: string
  model_file: string
  model_url: string
  title: string
  description?: string
  model_type: string
  file_format: string
  file_size: number
  quality_level: string
  is_active: boolean
  is_featured: boolean
  camera_position?: number[]
  camera_target?: number[]
  lighting_config?: any
  viewer_config?: Property3DViewerConfig
  interactive_hotspots?: PropertyHotspot[]
  has_interactions: boolean
  created_at: string
  updated_at: string
}

export interface PropertyDocument3D {
  id: string
  property_obj: string
  document: string
  document_url: string
  title: string
  description?: string
  document_type: string
  file_size: number
  is_public: boolean
  is_downloadable: boolean
  created_at: string
  updated_at: string
}

export interface PropertyVirtualTour3D {
  id: string
  property_obj: string
  title: string
  description?: string
  tour_type: string
  tour_url?: string
  tour_data?: {
    scenes?: Array<{
      id: string
      title: string
      image: string
      hotspots?: any[]
    }>
  }
  starting_scene?: string
  auto_rotate?: boolean
  show_controls?: boolean
  enable_gyroscope?: boolean
  enable_vr_mode?: boolean
  embed_code?: string
  provider: string
  provider_tour_id?: string
  thumbnail?: string
  thumbnail_url?: string
  duration?: number
  view_count: number
  is_active: boolean
  tour_config?: VirtualTourConfig
  created_at: string
  updated_at: string
}

export interface Property3DViewerConfig {
  camera_position?: number[]
  camera_target?: number[]
  camera_fov?: number
  field_of_view?: number
  near_plane?: number
  far_plane?: number
  auto_rotate?: boolean
  auto_rotate_speed?: number
  enable_zoom?: boolean
  enable_pan?: boolean
  enable_rotate?: boolean
  enable_ar?: boolean
  enable_vr?: boolean
  // Additional properties used in components
  scale?: number
  position?: number[]
  min_distance?: number
  max_distance?: number
  interactive_hotspots?: PropertyHotspot[]
  lighting?: {
    type: string
    intensity: number
    color: string
    position: number[]
  }
  background_color?: string
  shadow_type?: string
  enable_shadows?: boolean
  quality_settings?: {
    mobile: string
    desktop: string
  }
}

export interface VirtualTourConfig {
  autoplay: boolean
  show_info: boolean
  show_controls: boolean
  allow_fullscreen: boolean
  quality: string
  loop: boolean
}

export interface PropertyHotspot {
  id: string
  label: string
  position: {
    x: number
    y: number
    z: number
  }
  position_x?: number
  position_y?: number
  position_z?: number
  content?: string
  link?: string
  hotspot_type: 'info' | 'navigation' | 'media' | 'interactive'
  title?: string
  description?: string
  icon?: string
  action_type?: string
  action_data?: any
}

export interface PropertyMediaSummary {
  images_count: number
  images_3d_count: number
  videos_3d_count: number
  models_3d_count: number
  documents_3d_count: number
  virtual_tours_3d_count: number
  has_3d: boolean
  has_virtual_tour: boolean
  primary_image?: PropertyImage | PropertyImage3D | null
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
    access?: string
    refresh?: string
    token?: string
    expires_in?: number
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