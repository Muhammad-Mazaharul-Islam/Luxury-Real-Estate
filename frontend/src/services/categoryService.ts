import { apiService } from './apiService'
import { API_ENDPOINTS } from '@/config/api'
import {
  ApiResponse,
  PaginatedResponse,
  PropertyCategory,
  Property,
} from '@/types/api'

interface CreateCategoryData {
  name: string
  description?: string
  parent_id?: string
  sort_order?: number
  is_active?: boolean
  meta_title?: string
  meta_description?: string
}

interface UpdateCategoryData extends Partial<CreateCategoryData> {}

class CategoryService {
  async getCategories(): Promise<ApiResponse<PropertyCategory[]>> {
    return apiService.get<ApiResponse<PropertyCategory[]>>(
      API_ENDPOINTS.CATEGORIES.LIST
    )
  }

  async getCategory(id: string): Promise<ApiResponse<PropertyCategory>> {
    return apiService.get<ApiResponse<PropertyCategory>>(
      API_ENDPOINTS.CATEGORIES.DETAIL(id)
    )
  }

  async getCategoryProperties(
    id: string,
    page?: number,
    perPage?: number
  ): Promise<ApiResponse<PaginatedResponse<Property>>> {
    const params = new URLSearchParams()
    if (page) params.append('page', page.toString())
    if (perPage) params.append('per_page', perPage.toString())

    const url = `${API_ENDPOINTS.CATEGORIES.PROPERTIES(id)}${params.toString() ? '?' + params.toString() : ''}`
    return apiService.get<ApiResponse<PaginatedResponse<Property>>>(url)
  }

  async createCategory(data: CreateCategoryData): Promise<ApiResponse<PropertyCategory>> {
    return apiService.post<ApiResponse<PropertyCategory>>(
      API_ENDPOINTS.CATEGORIES.CREATE,
      data
    )
  }

  async updateCategory(
    id: string,
    data: UpdateCategoryData
  ): Promise<ApiResponse<PropertyCategory>> {
    return apiService.put<ApiResponse<PropertyCategory>>(
      API_ENDPOINTS.CATEGORIES.UPDATE(id),
      data
    )
  }

  async deleteCategory(id: string): Promise<ApiResponse<null>> {
    return apiService.delete<ApiResponse<null>>(
      API_ENDPOINTS.CATEGORIES.DELETE(id)
    )
  }

  // Helper methods
  buildCategoryTree(categories: PropertyCategory[]): PropertyCategory[] {
    const categoryMap = new Map<string, PropertyCategory>()
    const rootCategories: PropertyCategory[] = []

    // First pass: create map of all categories
    categories.forEach(category => {
      categoryMap.set(category.id, { ...category, children: [] })
    })

    // Second pass: build tree structure
    categories.forEach(category => {
      const categoryWithChildren = categoryMap.get(category.id)!
      
      if (category.parent_id) {
        const parent = categoryMap.get(category.parent_id)
        if (parent) {
          parent.children = parent.children || []
          parent.children.push(categoryWithChildren)
        }
      } else {
        rootCategories.push(categoryWithChildren)
      }
    })

    // Sort by sort_order
    const sortCategories = (cats: PropertyCategory[]) => {
      cats.sort((a, b) => a.sort_order - b.sort_order)
      cats.forEach(cat => {
        if (cat.children && cat.children.length > 0) {
          sortCategories(cat.children)
        }
      })
    }

    sortCategories(rootCategories)
    return rootCategories
  }

  getCategoryBreadcrumbs(category: PropertyCategory, allCategories: PropertyCategory[]): PropertyCategory[] {
    const breadcrumbs: PropertyCategory[] = []
    let currentCategory: PropertyCategory | undefined = category

    while (currentCategory) {
      breadcrumbs.unshift(currentCategory)
      
      if (currentCategory.parent_id) {
        currentCategory = allCategories.find(cat => cat.id === currentCategory!.parent_id)
      } else {
        currentCategory = undefined
      }
    }

    return breadcrumbs
  }

  getAllDescendants(category: PropertyCategory, allCategories: PropertyCategory[]): PropertyCategory[] {
    const descendants: PropertyCategory[] = []
    const children = allCategories.filter(cat => cat.parent_id === category.id)
    
    children.forEach(child => {
      descendants.push(child)
      descendants.push(...this.getAllDescendants(child, allCategories))
    })

    return descendants
  }
}

export const categoryService = new CategoryService()
export default categoryService