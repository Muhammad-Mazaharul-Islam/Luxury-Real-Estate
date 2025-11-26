import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { formatPrice, CURRENCY_SYMBOL } from '../../utils/currency'
import { 
  PlusIcon,
  MagnifyingGlassIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon,
  PhotoIcon,
  Cog6ToothIcon,
  BuildingOfficeIcon,
  MapPinIcon,
  CurrencyDollarIcon,
  HomeIcon
} from '@heroicons/react/24/outline'
import { useForm } from 'react-hook-form'

interface Property {
  id: number
  name: string
  slug: string
  description: string
  location: string
  price: number
  bedrooms: number
  bathrooms: number
  area: number
  status: 'active' | 'inactive' | 'sold' | 'pending'
  category: string
  images: string[]
  created_at: string
}

const PropertyManagement: React.FC = () => {
  const [properties, setProperties] = useState<Property[]>([])
  const [filteredProperties, setFilteredProperties] = useState<Property[]>([])
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create')
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [isLoading, setIsLoading] = useState(false)

  // Sample properties data - replace with API calls
  const sampleProperties: Property[] = [
    {
      id: 1,
      name: 'Luxury Villa in Beverly Hills',
      slug: 'luxury-villa-beverly-hills',
      description: 'Stunning modern villa with panoramic city views, infinity pool, and high-end finishes throughout.',
      location: 'Beverly Hills, CA',
      price: 12500000,
      bedrooms: 6,
      bathrooms: 8,
      area: 8500,
      status: 'active',
      category: 'Villa',
      images: ['/api/placeholder/400/300'],
      created_at: '2024-01-15'
    },
    {
      id: 2,
      name: 'Manhattan Penthouse',
      slug: 'manhattan-penthouse-luxury',
      description: 'Exclusive penthouse with 360-degree city views, private elevator, and rooftop terrace.',
      location: 'Manhattan, NY',
      price: 25000000,
      bedrooms: 4,
      bathrooms: 5,
      area: 6000,
      status: 'active',
      category: 'Penthouse',
      images: ['/api/placeholder/400/300'],
      created_at: '2024-01-20'
    },
    {
      id: 3,
      name: 'Malibu Beach House',
      slug: 'malibu-beach-house-oceanfront',
      description: 'Oceanfront estate with private beach access, modern amenities, and stunning sunset views.',
      location: 'Malibu, CA',
      price: 18000000,
      bedrooms: 5,
      bathrooms: 6,
      area: 7200,
      status: 'pending',
      category: 'Beach House',
      images: ['/api/placeholder/400/300'],
      created_at: '2024-01-25'
    }
  ]

  const { register, handleSubmit, reset, formState: { errors } } = useForm<Partial<Property>>()

  useEffect(() => {
    setProperties(sampleProperties)
    setFilteredProperties(sampleProperties)
  }, [])

  useEffect(() => {
    let filtered = properties

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(property =>
        property.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        property.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
        property.category.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(property => property.status === statusFilter)
    }

    setFilteredProperties(filtered)
  }, [searchTerm, statusFilter, properties])

  const handleCreateProperty = () => {
    setModalMode('create')
    setSelectedProperty(null)
    reset()
    setIsModalOpen(true)
  }

  const handleEditProperty = (property: Property) => {
    setModalMode('edit')
    setSelectedProperty(property)
    reset(property)
    setIsModalOpen(true)
  }

  const handleViewProperty = (property: Property) => {
    setModalMode('view')
    setSelectedProperty(property)
    setIsModalOpen(true)
  }

  const handleDeleteProperty = (id: number) => {
    if (window.confirm('Are you sure you want to delete this property?')) {
      setProperties(prev => prev.filter(p => p.id !== id))
    }
  }

  const onSubmit = async (data: Partial<Property>) => {
    setIsLoading(true)
    try {
      if (modalMode === 'create') {
        const newProperty: Property = {
          ...data,
          id: Date.now(),
          slug: data.name?.toLowerCase().replace(/\s+/g, '-') || '',
          images: [],
          created_at: new Date().toISOString().split('T')[0]
        } as Property
        setProperties(prev => [...prev, newProperty])
      } else if (modalMode === 'edit' && selectedProperty) {
        setProperties(prev => prev.map(p => 
          p.id === selectedProperty.id ? { ...selectedProperty, ...data } : p
        ))
      }
      setIsModalOpen(false)
    } catch (error) {
      console.error('Error saving property:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const colors = {
      active: 'bg-green-500/20 text-green-400',
      inactive: 'bg-gray-500/20 text-gray-400',
      sold: 'bg-blue-500/20 text-blue-400',
      pending: 'bg-yellow-500/20 text-yellow-400'
    }
    return `px-2 py-1 rounded text-xs font-medium ${colors[status as keyof typeof colors]}`
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gradient-gold">Property Management</h1>
          <p className="text-gray-400 mt-2">Manage your luxury real estate listings</p>
        </div>
        <motion.button
          onClick={handleCreateProperty}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="btn-primary flex items-center space-x-2"
        >
          <PlusIcon className="w-5 h-5" />
          <span>Add Property</span>
        </motion.button>
      </div>

      {/* Filters */}
      <div className="glass-effect rounded-xl p-6 border border-white/10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Search */}
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search properties..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-luxury-gold"
            />
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-luxury-gold"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="sold">Sold</option>
            <option value="inactive">Inactive</option>
          </select>

          {/* Stats */}
          <div className="flex items-center justify-end space-x-4 text-sm text-gray-400">
            <span>Total: {properties.length}</span>
            <span>Active: {properties.filter(p => p.status === 'active').length}</span>
          </div>
        </div>
      </div>

      {/* Properties Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence>
          {filteredProperties.map((property) => (
            <motion.div
              key={property.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="glass-effect rounded-xl border border-white/10 overflow-hidden hover:border-luxury-gold/30 transition-colors"
            >
              {/* Image */}
              <div className="relative h-48 bg-gradient-to-br from-luxury-gold/20 to-amber-400/20">
                <div className="absolute inset-0 flex items-center justify-center">
                  <BuildingOfficeIcon className="w-16 h-16 text-luxury-gold/50" />
                </div>
                <div className="absolute top-3 right-3">
                  <span className={getStatusBadge(property.status)}>
                    {property.status.charAt(0).toUpperCase() + property.status.slice(1)}
                  </span>
                </div>
              </div>

              {/* Content */}
              <div className="p-6">
                <h3 className="font-semibold text-white text-lg mb-2 line-clamp-2">
                  {property.name}
                </h3>
                
                <div className="space-y-2 mb-4">
                  <div className="flex items-center text-gray-400 text-sm">
                    <MapPinIcon className="w-4 h-4 mr-2" />
                    {property.location}
                  </div>
                  <div className="flex items-center text-luxury-gold font-semibold">
                    <CurrencyDollarIcon className="w-4 h-4 mr-2" />
                    {formatPrice(property.price, { compact: true })}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 mb-4 text-sm text-gray-400">
                  <div className="flex items-center">
                    <HomeIcon className="w-4 h-4 mr-1" />
                    {property.bedrooms} bed
                  </div>
                  <div>{property.bathrooms} bath</div>
                  <div>{property.area} sqft</div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500">{property.category}</span>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleViewProperty(property)}
                      className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                    >
                      <EyeIcon className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleEditProperty(property)}
                      className="p-2 text-gray-400 hover:text-luxury-gold hover:bg-luxury-gold/10 rounded-lg transition-colors"
                    >
                      <PencilIcon className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteProperty(property.id)}
                      className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Property Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="glass-effect rounded-xl border border-white/10 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-white">
                    {modalMode === 'create' ? 'Add New Property' : 
                     modalMode === 'edit' ? 'Edit Property' : 'Property Details'}
                  </h2>
                  <button
                    onClick={() => setIsModalOpen(false)}
                    className="text-gray-400 hover:text-white transition-colors"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                {modalMode === 'view' ? (
                  // View Mode
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">Name</label>
                        <p className="text-white">{selectedProperty?.name}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">Status</label>
                        <span className={getStatusBadge(selectedProperty?.status || '')}>
                          {selectedProperty?.status}
                        </span>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">Description</label>
                      <p className="text-white">{selectedProperty?.description}</p>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">Price</label>
                        <p className="text-luxury-gold font-semibold">{selectedProperty && formatPrice(selectedProperty.price, { showInWords: true })}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">Bedrooms</label>
                        <p className="text-white">{selectedProperty?.bedrooms}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">Bathrooms</label>
                        <p className="text-white">{selectedProperty?.bathrooms}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  // Create/Edit Form
                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Property Name</label>
                        <input
                          {...register('name', { required: 'Property name is required' })}
                          className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-luxury-gold"
                          placeholder="Enter property name"
                        />
                        {errors.name && <p className="text-red-400 text-sm mt-1">{errors.name.message}</p>}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Location</label>
                        <input
                          {...register('location', { required: 'Location is required' })}
                          className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-luxury-gold"
                          placeholder="Enter location"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Price ($)</label>
                        <input
                          {...register('price', { required: 'Price is required', min: 0 })}
                          type="number"
                          className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-luxury-gold"
                          placeholder="Enter price"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Category</label>
                        <select
                          {...register('category', { required: 'Category is required' })}
                          className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-luxury-gold"
                        >
                          <option value="">Select category</option>
                          <option value="Villa">Villa</option>
                          <option value="Penthouse">Penthouse</option>
                          <option value="Mansion">Mansion</option>
                          <option value="Beach House">Beach House</option>
                          <option value="Condo">Condo</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Bedrooms</label>
                        <input
                          {...register('bedrooms', { required: 'Bedrooms is required', min: 1 })}
                          type="number"
                          className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-luxury-gold"
                          placeholder="Number of bedrooms"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Bathrooms</label>
                        <input
                          {...register('bathrooms', { required: 'Bathrooms is required', min: 1 })}
                          type="number"
                          className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-luxury-gold"
                          placeholder="Number of bathrooms"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Area (sqft)</label>
                        <input
                          {...register('area', { required: 'Area is required', min: 1 })}
                          type="number"
                          className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-luxury-gold"
                          placeholder="Property area"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Status</label>
                        <select
                          {...register('status', { required: 'Status is required' })}
                          className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-luxury-gold"
                        >
                          <option value="">Select status</option>
                          <option value="active">Active</option>
                          <option value="pending">Pending</option>
                          <option value="sold">Sold</option>
                          <option value="inactive">Inactive</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
                      <textarea
                        {...register('description', { required: 'Description is required' })}
                        rows={4}
                        className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-luxury-gold resize-none"
                        placeholder="Enter property description"
                      />
                    </div>

                    {/* Form Actions */}
                    <div className="flex items-center justify-end space-x-4 pt-6 border-t border-white/10">
                      <button
                        type="button"
                        onClick={() => setIsModalOpen(false)}
                        className="px-6 py-3 text-gray-400 hover:text-white transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isLoading}
                        className="btn-primary px-6 py-3 disabled:opacity-50"
                      >
                        {isLoading ? 'Saving...' : modalMode === 'create' ? 'Create Property' : 'Update Property'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default PropertyManagement