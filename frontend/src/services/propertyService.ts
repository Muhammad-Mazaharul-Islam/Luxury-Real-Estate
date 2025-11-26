import { apiService } from './apiService'
import { API_ENDPOINTS } from '@/config/api'
import {
  ApiResponse,
  PaginatedResponse,
  Property,
  PropertySearchFilters,
  PropertyContactRequest,
  ScheduleViewingRequest,
  PropertyImage3D,
  PropertyVideo3D,
  Property3DModel,
  PropertyDocument3D,
  PropertyVirtualTour3D,
  PropertyMediaSummary,
  Property3DViewerConfig,
  PropertyHotspot,
} from '@/types/api'

interface CreatePropertyData {
  name: string
  description: string
  location: string
  address: string
  latitude?: number
  longitude?: number
  price: number
  bedrooms: number
  bathrooms: number
  sqft: number
  lot_size?: number
  year_built?: number
  property_type: string
  category_id: string
  amenities?: string[]
  features?: string[]
  is_featured?: boolean
  is_available_for_viewing?: boolean
  meta_title?: string
  meta_description?: string
  virtual_tour_url?: string
}

interface UpdatePropertyData extends Partial<CreatePropertyData> {}

class PropertyService {
  // Transform backend property data to match frontend expectations
  private transformProperty(property: any): Property {
    return {
      ...property,
      title: property.name || property.title, // Add title alias
      area: property.square_feet || property.area, // Add area alias
      listing_type: property.status || 'For Sale', // Add listing_type from status
    }
  }

  // Transform array of properties
  private transformProperties(properties: any[]): Property[] {
    return properties.map(property => this.transformProperty(property))
  }

  async getProperties(
    params?: Partial<PropertySearchFilters>
  ): Promise<ApiResponse<PaginatedResponse<Property>>> {
    const searchParams = new URLSearchParams()
    
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          if (Array.isArray(value)) {
            value.forEach((v, index) => {
              searchParams.append(`${key}[${index}]`, v.toString())
            })
          } else {
            searchParams.append(key, value.toString())
          }
        }
      })
    }

    const url = `${API_ENDPOINTS.PROPERTIES.LIST}${searchParams.toString() ? '?' + searchParams.toString() : ''}`
    
    try {
      const response = await apiService.get<any>(url)
      
      // Transform Django's response format to match frontend expectations
      const djangoResponse = response.data || response
      
      const transformedResponse: ApiResponse<PaginatedResponse<Property>> = {
        success: true,
        data: {
          data: this.transformProperties(djangoResponse.results || []),
          total: djangoResponse.count || 0,
          per_page: 12, // Default pagination
          current_page: 1, // Calculate from params if needed
          last_page: Math.ceil((djangoResponse.count || 0) / 12)
        },
        message: 'Properties loaded successfully'
      }
      
      return transformedResponse
    } catch (error) {
      console.error('Error fetching properties:', error)
      return {
        success: false,
        data: {
          data: [],
          total: 0,
          per_page: 12,
          current_page: 1,
          last_page: 1
        },
        message: 'Failed to load properties',
        errors: [(error as any)?.response?.data?.message || 'Unknown error']
      }
    }
  }

  async getProperty(id: string): Promise<ApiResponse<Property>> {
    try {
      const response = await apiService.get<any>(
        API_ENDPOINTS.PROPERTIES.DETAIL(id)
      )
      
      // Django returns the property object directly
      const propertyData = response.data || response
      
      const transformedResponse: ApiResponse<Property> = {
        success: true,
        data: this.transformProperty(propertyData),
        message: 'Property loaded successfully'
      }
      
      return transformedResponse
    } catch (error) {
      console.error('Error fetching property:', error)
      return {
        success: false,
        data: {} as Property,
        message: 'Failed to load property',
        errors: [(error as any)?.response?.data?.message || 'Property not found']
      }
    }
  }

  async getFeaturedProperties(): Promise<ApiResponse<Property[]>> {
    return apiService.get<ApiResponse<Property[]>>(
      API_ENDPOINTS.PROPERTIES.FEATURED
    )
  }

  async getSimilarProperties(id: string): Promise<ApiResponse<Property[]>> {
    return apiService.get<ApiResponse<Property[]>>(
      API_ENDPOINTS.PROPERTIES.SIMILAR(id)
    )
  }

  async searchProperties(
    filters: PropertySearchFilters
  ): Promise<ApiResponse<PaginatedResponse<Property>>> {
    return apiService.post<ApiResponse<PaginatedResponse<Property>>>(
      API_ENDPOINTS.PROPERTIES.SEARCH,
      filters
    )
  }

  async createProperty(data: CreatePropertyData): Promise<ApiResponse<Property>> {
    return apiService.post<ApiResponse<Property>>(
      API_ENDPOINTS.PROPERTIES.CREATE,
      data
    )
  }

  async updateProperty(
    id: string,
    data: UpdatePropertyData
  ): Promise<ApiResponse<Property>> {
    return apiService.put<ApiResponse<Property>>(
      API_ENDPOINTS.PROPERTIES.UPDATE(id),
      data
    )
  }

  async deleteProperty(id: string): Promise<ApiResponse<null>> {
    return apiService.delete<ApiResponse<null>>(
      API_ENDPOINTS.PROPERTIES.DELETE(id)
    )
  }

  async uploadPropertyImages(
    id: string,
    images: File[]
  ): Promise<ApiResponse<any>> {
    return apiService.uploadMultipleFiles<ApiResponse<any>>(
      API_ENDPOINTS.PROPERTIES.UPLOAD_IMAGES(id),
      images,
      'images'
    )
  }

  async deletePropertyImage(
    id: string,
    imageId: string
  ): Promise<ApiResponse<null>> {
    return apiService.delete<ApiResponse<null>>(
      API_ENDPOINTS.PROPERTIES.DELETE_IMAGE(id, imageId)
    )
  }

  async trackView(id: string): Promise<ApiResponse<null>> {
    return apiService.post<ApiResponse<null>>(
      API_ENDPOINTS.PROPERTIES.TRACK_VIEW(id)
    )
  }

  async contactAgent(
    id: string,
    data: PropertyContactRequest
  ): Promise<ApiResponse<null>> {
    return apiService.post<ApiResponse<null>>(
      API_ENDPOINTS.PROPERTIES.CONTACT_AGENT(id),
      data
    )
  }

  async scheduleViewing(
    id: string,
    data: ScheduleViewingRequest
  ): Promise<ApiResponse<null>> {
    return apiService.post<ApiResponse<null>>(
      API_ENDPOINTS.PROPERTIES.SCHEDULE_VIEWING(id),
      data
    )
  }

  // ===== 3D MEDIA METHODS (Adapted for Django backend) =====

  // All 3D data comes from the main property detail endpoint
  async get3DModels(id: string): Promise<ApiResponse<Property3DModel[]>> {
    const response = await this.getProperty(id)
    if (response.success && response.data) {
      return {
        success: true,
        data: response.data.models_3d || [],
        message: 'Models retrieved successfully'
      }
    }
    return {
      success: false,
      data: [],
      message: 'Failed to retrieve models',
      errors: response.errors
    }
  }

  async getImages3D(id: string): Promise<ApiResponse<PropertyImage3D[]>> {
    const response = await this.getProperty(id)
    if (response.success && response.data) {
      return {
        success: true,
        data: response.data.images_3d || [],
        message: 'Images retrieved successfully'
      }
    }
    return {
      success: false,
      data: [],
      message: 'Failed to retrieve images',
      errors: response.errors
    }
  }

  async getVirtualTours3D(id: string): Promise<ApiResponse<PropertyVirtualTour3D[]>> {
    const response = await this.getProperty(id)
    if (response.success && response.data) {
      return {
        success: true,
        data: response.data.virtual_tours_3d || [],
        message: 'Virtual tours retrieved successfully'
      }
    }
    return {
      success: false,
      data: [],
      message: 'Failed to retrieve virtual tours',
      errors: response.errors
    }
  }

  async getMediaGallery(id: string): Promise<ApiResponse<{
    property: Partial<Property>
    images_3d: PropertyImage3D[]
    videos_3d: PropertyVideo3D[]
    models_3d: Property3DModel[]
    virtual_tour: PropertyVirtualTour3D | null
    media_summary: PropertyMediaSummary
  }>> {
    const response = await this.getProperty(id)
    if (response.success && response.data) {
      const property = response.data
      return {
        success: true,
        data: {
          property: property,
          images_3d: property.images_3d || [],
          videos_3d: property.videos_3d || [],
          models_3d: property.models_3d || [],
          virtual_tour: property.virtual_tours_3d?.[0] || null,
          media_summary: property.media_summary || {
            images_count: 0,
            images_3d_count: 0,
            videos_3d_count: 0,
            models_3d_count: 0,
            documents_3d_count: 0,
            virtual_tours_3d_count: 0,
            has_3d: false,
            has_virtual_tour: false,
            primary_image: null
          }
        },
        message: 'Media gallery retrieved successfully'
      }
    }
    return {
      success: false,
      data: {
        property: {},
        images_3d: [],
        videos_3d: [],
        models_3d: [],
        virtual_tour: null,
        media_summary: {
          images_count: 0,
          images_3d_count: 0,
          videos_3d_count: 0,
          models_3d_count: 0,
          documents_3d_count: 0,
          virtual_tours_3d_count: 0,
          has_3d: false,
          has_virtual_tour: false,
          primary_image: null
        }
      },
      message: 'Failed to retrieve media gallery',
      errors: response.errors
    }
  }

  // Simplified methods for Django backend compatibility
  async get3DViewer(id: string): Promise<ApiResponse<{
    property: Partial<Property>
    model: Property3DModel
    all_models: Property3DModel[]
    viewer_config: Property3DViewerConfig
  }>> {
    const response = await this.getProperty(id)
    if (response.success && response.data) {
      const property = response.data
      const models = property.models_3d || []
      const primaryModel = models.find(m => m.is_featured) || models[0]
      
      return {
        success: true,
        data: {
          property: property,
          model: primaryModel,
          all_models: models,
          viewer_config: {
            auto_rotate: true,
            enable_controls: true,
            background_color: '#000000',
            camera_position: [0, 0, 5],
            camera_target: [0, 0, 0],
            lighting_intensity: 1.0,
            wireframe_mode: false,
            show_stats: false,
            enable_vr: false,
            enable_fullscreen: true
          }
        },
        message: '3D viewer data retrieved successfully'
      }
    }
    return {
      success: false,
      data: {
        property: {},
        model: {} as Property3DModel,
        all_models: [],
        viewer_config: {
          auto_rotate: true,
          enable_controls: true,
          background_color: '#000000',
          camera_position: [0, 0, 5],
          camera_target: [0, 0, 0],
          lighting_intensity: 1.0,
          wireframe_mode: false,
          show_stats: false,
          enable_vr: false,
          enable_fullscreen: true
        }
      },
      message: 'Failed to retrieve 3D viewer data',
      errors: response.errors
    }
  }

  // Placeholder methods for unsupported operations (Django backend doesn't have separate endpoints)
  async upload3DModel(): Promise<ApiResponse<Property3DModel>> {
    return {
      success: false,
      data: {} as Property3DModel,
      message: '3D model upload not implemented in current backend'
    }
  }

  async uploadImages3D(): Promise<ApiResponse<PropertyImage3D[]>> {
    return {
      success: false,
      data: [],
      message: '3D image upload not implemented in current backend'
    }
  }

  async createVirtualTour3D(): Promise<ApiResponse<PropertyVirtualTour3D>> {
    return {
      success: false,
      data: {} as PropertyVirtualTour3D,
      message: 'Virtual tour creation not implemented in current backend'
    }
  }

  // Helper methods (deprecated - use currency utils instead)
  formatPrice(price: number): string {
    return new Intl.NumberFormat('en-BD', {
      style: 'currency',
      currency: 'BDT',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price)
  }

  formatPricePerSqft(pricePerSqft: number): string {
    return `৳${pricePerSqft.toLocaleString('en-BD', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    })}/sqft`
  }

  getPropertyTypeLabel(type: string): string {
    const types: Record<string, string> = {
      house: 'House',
      apartment: 'Apartment',
      condo: 'Condo',
      townhouse: 'Townhouse',
      villa: 'Villa',
      penthouse: 'Penthouse',
      land: 'Land',
      commercial: 'Commercial',
    }
    return types[type] || type
  }
}

export const propertyService = new PropertyService()
export default propertyService