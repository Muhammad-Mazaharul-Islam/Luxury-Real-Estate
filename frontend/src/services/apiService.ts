import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios'
import { API_BASE_URL } from '@/config/api'

class ApiService {
  private api: AxiosInstance
  private static instance: ApiService

  constructor() {
    this.api = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      timeout: 30000, // 30 seconds
    })

    this.setupInterceptors()
  }

  static getInstance(): ApiService {
    if (!ApiService.instance) {
      ApiService.instance = new ApiService()
    }
    return ApiService.instance
  }

  private setupInterceptors(): void {
    // Request interceptor to add auth token
    this.api.interceptors.request.use(
      (config) => {
        console.log(`🚀 Request: ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`)
        console.log(`📋 Headers:`, config.headers)
        
        const token = this.getAuthToken()
        if (token) {
          config.headers.Authorization = `Bearer ${token}`
        }
        return config
      },
      (error) => {
        console.error(`❌ Request Error:`, error)
        return Promise.reject(error)
      }
    )

    // Response interceptor to handle errors and token refresh
    this.api.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config

        // Handle 401 errors (unauthorized)
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true

          try {
            const refreshToken = this.getRefreshToken()
            if (refreshToken) {
              await this.refreshAuthToken()
              const newToken = this.getAuthToken()
              if (newToken) {
                originalRequest.headers.Authorization = `Bearer ${newToken}`
                return this.api(originalRequest)
              }
            }
          } catch (refreshError) {
            this.removeAuthTokens()
            window.location.href = '/login'
            return Promise.reject(refreshError)
          }
        }

        // Handle network errors
        if (!error.response) {
          console.error('Network error:', error.message)
          throw new Error('Network error. Please check your connection.')
        }

        return Promise.reject(error)
      }
    )
  }

  // Auth token management
  private getAuthToken(): string | null {
    return localStorage.getItem('luxury-estate-token')
  }

  private getRefreshToken(): string | null {
    return localStorage.getItem('luxury-estate-refresh')
  }

  private setAuthTokens(token: string, refreshToken?: string): void {
    localStorage.setItem('luxury-estate-token', token)
    if (refreshToken) {
      localStorage.setItem('luxury-estate-refresh', refreshToken)
    }
  }

  private removeAuthTokens(): void {
    localStorage.removeItem('luxury-estate-token')
    localStorage.removeItem('luxury-estate-refresh')
    localStorage.removeItem('luxury-estate-user')
  }

  private async refreshAuthToken(): Promise<void> {
    const refreshToken = this.getRefreshToken()
    if (!refreshToken) {
      throw new Error('No refresh token available')
    }

    const response = await this.api.post('/auth/refresh', {
      refresh_token: refreshToken
    })

    const { token, refresh_token } = response.data.data
    this.setAuthTokens(token, refresh_token)
  }

  // HTTP methods
  async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.api.get(url, config)
    return response.data
  }

  async post<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    console.log(`🌐 POST ${API_BASE_URL}${url}`, data)
    
    try {
      const response: AxiosResponse<T> = await this.api.post(url, data, config)
      console.log(`📦 Response data:`, response.data)
      return response.data
    } catch (error) {
      console.error(`❌ API Error:`, error)
      throw error
    }
  }

  async put<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.api.put(url, data, config)
    return response.data
  }

  async patch<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.api.patch(url, data, config)
    return response.data
  }

  async delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.api.delete(url, config)
    return response.data
  }

  // File upload helper
  async uploadFile<T>(
    url: string,
    file: File,
    fieldName: string = 'file',
    additionalData?: Record<string, any>
  ): Promise<T> {
    const formData = new FormData()
    formData.append(fieldName, file)

    if (additionalData) {
      Object.keys(additionalData).forEach(key => {
        formData.append(key, additionalData[key])
      })
    }

    const response: AxiosResponse<T> = await this.api.post(url, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })

    return response.data
  }

  // Multiple files upload
  async uploadMultipleFiles<T>(
    url: string,
    files: File[],
    fieldName: string = 'files',
    additionalData?: Record<string, any>
  ): Promise<T> {
    const formData = new FormData()

    files.forEach((file, index) => {
      formData.append(`${fieldName}[${index}]`, file)
    })

    if (additionalData) {
      Object.keys(additionalData).forEach(key => {
        formData.append(key, additionalData[key])
      })
    }

    const response: AxiosResponse<T> = await this.api.post(url, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })

    return response.data
  }

  // Download file
  async downloadFile(url: string, filename?: string): Promise<void> {
    const response = await this.api.get(url, {
      responseType: 'blob',
    })

    const blob = new Blob([response.data])
    const downloadUrl = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = filename || 'download'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(downloadUrl)
  }

  // Auth helpers
  setAuthToken(token: string, refreshToken?: string): void {
    this.setAuthTokens(token, refreshToken)
  }

  clearAuth(): void {
    this.removeAuthTokens()
  }

  isAuthenticated(): boolean {
    return !!this.getAuthToken()
  }

  // Get base URL
  getBaseUrl(): string {
    return API_BASE_URL
  }

  // Get axios instance for advanced usage
  getAxiosInstance(): AxiosInstance {
    return this.api
  }
}

// Export singleton instance
export const apiService = ApiService.getInstance()
export default apiService