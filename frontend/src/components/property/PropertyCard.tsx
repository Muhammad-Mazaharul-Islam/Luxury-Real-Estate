import { motion } from 'framer-motion'
import { 
  HeartIcon, 
  ShareIcon, 
  MapPinIcon,
  HomeIcon,
  BuildingOfficeIcon,
  ArrowTopRightOnSquareIcon 
} from '@heroicons/react/24/outline'

interface PropertyCardProps {
  property: {
    id: number
    title: string
    price: number
    location: string
    bedrooms: number
    bathrooms: number
    area: number
    images: string[]
    features: string[]
  }
  onClick?: () => void
}

const PropertyCard = ({ property, onClick }: PropertyCardProps) => {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(price)
  }

  const formatArea = (area: number) => {
    return new Intl.NumberFormat('en-US').format(area)
  }

  return (
    <motion.div
      className="card-glass group cursor-pointer overflow-hidden"
      whileHover={{ y: -8, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      layout
    >
      {/* Property Image */}
      <div className="relative h-64 overflow-hidden rounded-xl mb-4">
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent z-10" />
        <img 
          src={property.images[0] || '/placeholder-property.svg'}
          alt={property.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          onError={(e) => {
            e.currentTarget.src = '/placeholder-property.svg'
          }}
        />
        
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
            {formatPrice(property.price)}
          </div>
        </div>
      </div>

      {/* Property Details */}
      <div className="space-y-4">
        <div>
          <h3 className="text-xl font-semibold text-white mb-2 group-hover:text-luxury-gold transition-colors">
            {property.title}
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
              {formatArea(property.area)} sqft
            </div>
          </div>
        </div>

        {/* Property Features */}
        <div className="flex flex-wrap gap-2">
          {property.features.slice(0, 3).map((feature, index) => (
            <span
              key={index}
              className="text-xs bg-white/10 text-gray-300 px-2 py-1 rounded-full"
            >
              {feature}
            </span>
          ))}
          {property.features.length > 3 && (
            <span className="text-xs bg-luxury-gold/20 text-luxury-gold px-2 py-1 rounded-full">
              +{property.features.length - 3} more
            </span>
          )}
        </div>

        {/* View Property Button */}
        <motion.button
          className="w-full btn-secondary opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={(e) => {
            e.stopPropagation()
            // Navigate to property details
          }}
        >
          View Property Details
        </motion.button>
      </div>
    </motion.div>
  )
}

export default PropertyCard