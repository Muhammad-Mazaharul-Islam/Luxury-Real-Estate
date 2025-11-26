import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  PlusIcon,
  MagnifyingGlassIcon,
  BuildingOfficeIcon,
  MapPinIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon
} from '@heroicons/react/24/outline'
import { propertyService } from '@/services/propertyService'
import { formatPrice } from '@/utils/currency'
import { Link } from 'react-router-dom'

interface Property {
  id: number
  name: string
  location: string
  price: number
  bedrooms: number
  bathrooms: number
  square_feet: number
  status: string
  property_type: string
  images?: any[]
  created_at: string
}

const PropertyManagementLive: React.FC = () => {
  const [properties, setProperties] = useState<Property[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  useEffect(() => {
    fetchProperties()
  }, [])

  const fetchProperties = async () => {
    try {
      setLoading(true)
      const response = await propertyService.getProperties()
      
      // Handle different response formats - ensure we always get an array
      let propertyData: Property[] = []
      if (Array.isArray(response.data)) {
        propertyData = response.data
      } else if (response.data?.results && Array.isArray(response.data.results)) {
        propertyData = response.data.results
      } else if (response.data?.data && Array.isArray(response.data.data)) {
        propertyData = response.data.data
      }
      
      console.log('Fetched properties:', propertyData.length)
      setProperties(propertyData)
    } catch (error) {
      console.error('Failed to fetch properties:', error)
      setProperties([]) // Set empty array on error
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteProperty = async (id: number) => {
    if (!confirm('Are you sure you want to delete this property?')) return
    
    try {
      await propertyService.deleteProperty(id.toString())
      fetchProperties() // Refresh list
    } catch (error) {
      console.error('Failed to delete property:', error)
      alert('Failed to delete property. Please try again.')
    }
  }

  const filteredProperties = React.useMemo(() => {
    if (!Array.isArray(properties)) return []
    
    return properties.filter(property => {
      const matchesSearch = searchTerm === '' || 
        property.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        property.location.toLowerCase().includes(searchTerm.toLowerCase())
      
      const matchesStatus = statusFilter === 'all' || property.status === statusFilter
      
      return matchesSearch && matchesStatus
    })
  }, [properties, searchTerm, statusFilter])

  const stats = {
    total: Array.isArray(properties) ? properties.length : 0,
    available: Array.isArray(properties) ? properties.filter(p => p.status === 'available').length : 0,
    sold: Array.isArray(properties) ? properties.filter(p => p.status === 'sold').length : 0,
    pending: Array.isArray(properties) ? properties.filter(p => p.status === 'pending').length : 0,
  }

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'available':
        return 'bg-green-500/20 text-green-400 border-green-500/30'
      case 'sold':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30'
      case 'pending':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30'
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gradient-gold">Property Management</h1>
          <p className="text-gray-400 mt-2">Manage your luxury real estate listings</p>
        </div>
        <button className="bg-luxury-gold hover:bg-luxury-gold/90 text-black font-semibold px-6 py-3 rounded-lg flex items-center gap-2 transition-colors">
          <PlusIcon className="w-5 h-5" />
          Add Property
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-effect rounded-xl p-4 border border-white/10"
        >
          <p className="text-sm text-gray-400">Total Properties</p>
          <p className="text-2xl font-bold text-white mt-1">{stats.total}</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-effect rounded-xl p-4 border border-white/10"
        >
          <p className="text-sm text-gray-400">Available</p>
          <p className="text-2xl font-bold text-green-400 mt-1">{stats.available}</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-effect rounded-xl p-4 border border-white/10"
        >
          <p className="text-sm text-gray-400">Pending</p>
          <p className="text-2xl font-bold text-yellow-400 mt-1">{stats.pending}</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-effect rounded-xl p-4 border border-white/10"
        >
          <p className="text-sm text-gray-400">Sold</p>
          <p className="text-2xl font-bold text-blue-400 mt-1">{stats.sold}</p>
        </motion.div>
      </div>

      {/* Filters */}
      <div className="glass-effect rounded-xl p-4 border border-white/10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <MagnifyingGlassIcon className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by name or location..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-luxury-gold"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-luxury-gold"
          >
            <option value="all">All Status</option>
            <option value="available">Available</option>
            <option value="pending">Pending</option>
            <option value="sold">Sold</option>
          </select>
        </div>
      </div>

      {/* Properties Grid */}
      {loading ? (
        <div className="glass-effect rounded-xl border border-white/10 p-12 text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-luxury-gold"></div>
          <p className="text-gray-400 mt-4">Loading properties...</p>
        </div>
      ) : filteredProperties.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProperties.map((property) => (
            <motion.div
              key={property.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-effect rounded-xl overflow-hidden border border-white/10 hover:border-luxury-gold/30 transition-all"
            >
              {/* Property Image */}
              <div className="relative h-48 bg-gradient-to-br from-luxury-gold/20 to-amber-600/20">
                {property.images && property.images.length > 0 ? (
                  <img
                    src={property.images[0].image_url || property.images[0].url}
                    alt={property.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <BuildingOfficeIcon className="w-16 h-16 text-luxury-gold/50" />
                  </div>
                )}
                <span className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(property.status)}`}>
                  {property.status?.charAt(0).toUpperCase() + property.status?.slice(1)}
                </span>
              </div>

              {/* Property Details */}
              <div className="p-6">
                <h3 className="text-lg font-semibold text-white mb-2 line-clamp-1">
                  {property.name}
                </h3>
                <p className="text-gray-400 text-sm flex items-center gap-1 mb-3">
                  <MapPinIcon className="w-4 h-4" />
                  {property.location}
                </p>

                <div className="flex items-center justify-between mb-4">
                  <span className="text-xl font-bold text-luxury-gold">
                    {formatPrice(property.price)}
                  </span>
                  <span className="text-gray-400 text-sm">{property.property_type}</span>
                </div>

                <div className="grid grid-cols-3 gap-2 mb-4 text-sm text-gray-400">
                  <div className="text-center">
                    <p className="font-semibold text-white">{property.bedrooms}</p>
                    <p>Beds</p>
                  </div>
                  <div className="text-center">
                    <p className="font-semibold text-white">{property.bathrooms}</p>
                    <p>Baths</p>
                  </div>
                  <div className="text-center">
                    <p className="font-semibold text-white">{property.square_feet}</p>
                    <p>sq ft</p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <Link
                    to={`/properties/${property.id}`}
                    className="flex-1 bg-white/10 hover:bg-white/20 text-white py-2 rounded-lg text-sm font-medium text-center transition-colors flex items-center justify-center gap-1"
                  >
                    <EyeIcon className="w-4 h-4" />
                    View
                  </Link>
                  <button className="flex-1 bg-luxury-gold/20 hover:bg-luxury-gold/30 text-luxury-gold py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-1">
                    <PencilIcon className="w-4 h-4" />
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeleteProperty(property.id)}
                    className="flex-1 bg-red-500/20 hover:bg-red-500/30 text-red-400 py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-1"
                  >
                    <TrashIcon className="w-4 h-4" />
                    Delete
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="glass-effect rounded-xl border border-white/10 p-12 text-center">
          <BuildingOfficeIcon className="w-16 h-16 mx-auto text-gray-600 mb-4" />
          <p className="text-gray-300 text-lg">No properties found</p>
          <p className="text-gray-400 mt-2">
            {searchTerm || statusFilter !== 'all' 
              ? 'Try adjusting your filters' 
              : 'Add your first property to get started'
            }
          </p>
        </div>
      )}
    </div>
  )
}

export default PropertyManagementLive
