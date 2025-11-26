import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useSearchParams } from 'react-router-dom'
import PropertyCard from '@/components/property/PropertyCard'
import SearchFilters from '@/components/forms/SearchFilters'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import { propertyService } from '@/services/propertyService'
import { categoryService } from '@/services/categoryService'
import { Property, PropertyCategory, PropertySearchFilters } from '@/types/api'

const Properties: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const [properties, setProperties] = useState<Property[]>([])
  const [categories, setCategories] = useState<PropertyCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    per_page: 12,
    total: 0
  })

  const [filters, setFilters] = useState<PropertySearchFilters>({
    page: parseInt(searchParams.get('page') || '1'),
    per_page: 12,
    location: searchParams.get('location') || undefined,
    property_type: searchParams.get('type') || undefined,
    category_id: searchParams.get('category') || undefined,
    min_price: searchParams.get('min_price') ? parseInt(searchParams.get('min_price')!) : undefined,
    max_price: searchParams.get('max_price') ? parseInt(searchParams.get('max_price')!) : undefined,
    bedrooms: searchParams.get('bedrooms') ? parseInt(searchParams.get('bedrooms')!) : undefined,
    bathrooms: searchParams.get('bathrooms') ? parseInt(searchParams.get('bathrooms')!) : undefined,
    sort_by: searchParams.get('sort') || 'created_at',
    sort_order: (searchParams.get('order') as 'asc' | 'desc') || 'desc'
  })

  // Load properties
  const loadProperties = async (searchFilters: PropertySearchFilters) => {
    try {
      setLoading(true)
      setError(null)
      
      const response = await propertyService.getProperties(searchFilters)
      
      if (response.success) {
        setProperties(response.data.data)
        setPagination({
          current_page: response.data.current_page,
          last_page: response.data.last_page,
          per_page: response.data.per_page,
          total: response.data.total
        })
      } else {
        setError(response.message)
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load properties')
    } finally {
      setLoading(false)
    }
  }

  // Load categories
  const loadCategories = async () => {
    try {
      const response = await categoryService.getCategories()
      if (response.success) {
        setCategories(response.data)
      }
    } catch (err) {
      console.error('Failed to load categories:', err)
    }
  }

  // Load initial data
  useEffect(() => {
    loadProperties(filters)
    loadCategories()
  }, [])

  // Handle filter changes
  const handleFilterChange = (newFilters: PropertySearchFilters) => {
    const updatedFilters = { ...newFilters, page: 1 }
    setFilters(updatedFilters)
    loadProperties(updatedFilters)

    // Update URL search params
    const params = new URLSearchParams()
    Object.entries(updatedFilters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.set(key, value.toString())
      }
    })
    setSearchParams(params)
  }

  return (
    <div className="min-h-screen pt-20 pb-16">
      <div className="container mx-auto px-6">
        {/* Header */}
        <motion.div
          className="text-center mb-12"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <h1 className="text-4xl md:text-5xl font-playfair font-bold text-gradient-gold mb-4">
            Luxury Properties
          </h1>
          <p className="text-xl text-gray-300 max-w-2xl mx-auto">
            Discover exceptional properties that redefine luxury living
          </p>
        </motion.div>

        {/* Search Filters */}
        <motion.div
          className="mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          <SearchFilters 
            onFilterChange={handleFilterChange}
            categories={categories}
            initialFilters={filters}
          />
        </motion.div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-16">
            <LoadingSpinner size="large" />
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <motion.div
            className="bg-red-500/10 border border-red-500/20 rounded-lg p-6 text-center"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <div className="text-red-400 mb-4">
              <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 18.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">Error Loading Properties</h3>
            <p className="text-red-400 mb-4">{error}</p>
            <button
              onClick={() => loadProperties(filters)}
              className="btn-primary"
            >
              Try Again
            </button>
          </motion.div>
        )}

        {/* Properties Grid */}
        {!loading && !error && (
          <>
            {properties.length > 0 ? (
              <motion.div
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ staggerChildren: 0.1 }}
              >
                {properties.map((property) => (
                  <motion.div
                    key={property.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                  >
                    <PropertyCard property={property} />
                  </motion.div>
                ))}
              </motion.div>
            ) : (
              <motion.div
                className="text-center py-16"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <div className="text-gray-400 mb-4">
                  <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">No Properties Found</h3>
                <p className="text-gray-400 mb-6">Try adjusting your search filters to find more properties.</p>
                <button
                  onClick={() => handleFilterChange({})}
                  className="btn-secondary"
                >
                  Clear Filters
                </button>
              </motion.div>
            )}

            {/* Results Summary */}
            {pagination.total > 0 && (
              <div className="text-center text-gray-400 mt-8">
                Showing {((pagination.current_page - 1) * pagination.per_page) + 1} - {Math.min(pagination.current_page * pagination.per_page, pagination.total)} of {pagination.total} properties
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default Properties