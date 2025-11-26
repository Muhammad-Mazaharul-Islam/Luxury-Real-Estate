import React from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { 
  HeartIcon, 
  ShareIcon, 
  MapPinIcon,
  HomeIcon,
  BuildingOfficeIcon,
  ArrowTopRightOnSquareIcon 
} from '@heroicons/react/24/outline'
import { Property } from '../../types/api'
import { formatPrice as formatBDT } from '../../utils/currency'

interface PropertyCardProps {
  property: Property
  onClick?: () => void
}

const PropertyCard: React.FC<PropertyCardProps> = ({ property, onClick }) => {
  const navigate = useNavigate()

  const formatArea = (area: number) => {
    return new Intl.NumberFormat('en-US').format(area)
  }

  const handleCardClick = () => {
    if (onClick) {
      onClick()
    } else {
      navigate(`/properties/${property.id}`)
    }
  }

  // Get primary image or fallback
  const primaryImage = property.images?.[0]?.image_url || 
                      property.images_3d?.[0]?.image_url || 
                      '/placeholder-property.svg'

  // Check for 3D media availability
  const hasMedia3D = property.media_summary?.has_3d || false
  const hasVirtualTour = property.media_summary?.has_virtual_tour || false
  const modelsCount = property.media_summary?.models_3d_count || 0
  const virtualToursCount = property.media_summary?.virtual_tours_3d_count || 0

  return (
    <motion.div
      className="card-glass group cursor-pointer overflow-hidden"
      whileHover={{ y: -8, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={handleCardClick}
      layout
    >
      {/* Property Image */}
      <div className="relative h-64 overflow-hidden rounded-xl mb-4">
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent z-10" />
        <img 
          src={primaryImage}
          alt={property.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          onError={(e) => {
            e.currentTarget.src = '/placeholder-property.svg'
          }}
        />
        
        {/* 3D Media Badges */}
        {(hasMedia3D || hasVirtualTour) && (
          <div className="absolute top-4 left-4 z-20 flex flex-col gap-2">
            {hasMedia3D && modelsCount > 0 && (
              <div className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1">
                🏠 {modelsCount} 3D Model{modelsCount > 1 ? 's' : ''}
              </div>
            )}
            {hasVirtualTour && virtualToursCount > 0 && (
              <div className="bg-gradient-to-r from-blue-500 to-cyan-500 text-white px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1">
                🥽 Virtual Tour
              </div>
            )}
          </div>
        )}
        
        {/* Property Actions */}
        <div className="absolute top-4 right-4 z-20 flex space-x-2">
          <motion.button
            className="p-2 bg-white/20 backdrop-blur-sm rounded-full text-white hover:bg-white/30 transition-colors"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={(e) => {
              e.stopPropagation()
              // Handle favorite
            }}
          >
            <HeartIcon className="w-5 h-5" />
          </motion.button>
          <motion.button
            className="p-2 bg-white/20 backdrop-blur-sm rounded-full text-white hover:bg-white/30 transition-colors"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={(e) => {
              e.stopPropagation()
              // Handle share
            }}
          >
            <ShareIcon className="w-5 h-5" />
          </motion.button>
        </div>

        {/* Price Badge */}
        <div className="absolute bottom-4 left-4 z-20">
          <div className="bg-luxury-gold text-luxury-black px-3 py-1 rounded-full font-semibold">
            {formatBDT(property.price, { showInWords: true })}
          </div>
        </div>

        {/* Listing Type Badge */}
        <div className="absolute bottom-4 right-4 z-20">
          <div className="bg-black/70 backdrop-blur-sm text-white px-2 py-1 rounded-full text-xs font-medium">
            {property.listing_type}
          </div>
        </div>
      </div>

      {/* Property Details */}
      <div className="space-y-4">
        <div>
          <h3 className="text-xl font-semibold text-white mb-2 group-hover:text-luxury-gold transition-colors">
            {property.name}
          </h3>
          <div className="flex items-center text-gray-400 text-sm">
            <MapPinIcon className="w-4 h-4 mr-1" />
            {property.location}
          </div>
        </div>

        {/* Property Specs */}
        <div className="flex justify-between items-center py-3 border-t border-white/10">
          <div className="flex items-center space-x-4 text-sm text-gray-300">
            <div className="flex items-center">
              <HomeIcon className="w-4 h-4 mr-1" />
              {property.bedrooms} beds
            </div>
            <div className="flex items-center">
              <BuildingOfficeIcon className="w-4 h-4 mr-1" />
              {property.bathrooms} baths
            </div>
            <div className="flex items-center">
              <ArrowTopRightOnSquareIcon className="w-4 h-4 mr-1" />
              {formatArea(property.square_feet)} sqft
            </div>
          </div>
        </div>

        {/* Property Type */}
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-400">
            {property.property_type}
          </span>
          {property.media_summary && (
            <div className="flex items-center gap-2 text-xs text-gray-400">
              <span>📸 {property.media_summary.images_3d_count}</span>
              <span>🎥 {property.media_summary.videos_3d_count}</span>
              <span>📄 {property.media_summary.documents_3d_count}</span>
            </div>
          )}
        </div>

        {/* Description Preview */}
        {property.description && (
          <p className="text-sm text-gray-400 line-clamp-2">
            {property.description}
          </p>
        )}

        {/* View Property Button */}
        <motion.button
          className="w-full btn-secondary opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={(e) => {
            e.stopPropagation()
            handleCardClick()
          }}
        >
          View Property Details
        </motion.button>
      </div>
    </motion.div>
  )
}

export default PropertyCard