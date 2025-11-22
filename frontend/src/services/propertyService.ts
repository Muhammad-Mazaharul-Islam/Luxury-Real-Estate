import { apiService } from './apiService'
import { API_ENDPOINTS } from '@/config/api'
import {
  ApiResponse,
  PaginatedResponse,
  Property,
  PropertySearchFilters,
  PropertyContactRequest,
  ScheduleViewingRequest,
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
    return apiService.get<ApiResponse<PaginatedResponse<Property>>>(url)
  }

  async getProperty(id: string): Promise<ApiResponse<Property>> {
    return apiService.get<ApiResponse<Property>>(
      API_ENDPOINTS.PROPERTIES.DETAIL(id)
    )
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

  async upload3DModel(
    id: string,
    modelFile: File
  ): Promise<ApiResponse<any>> {
    return apiService.uploadFile<ApiResponse<any>>(
      API_ENDPOINTS.PROPERTIES.UPLOAD_3D_MODEL(id),
      modelFile,
      'model_file'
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

  // Helper methods
  formatPrice(price: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price)
  }

  formatPricePerSqft(pricePerSqft: number): string {
    return `$${pricePerSqft.toFixed(2)}/sqft`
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