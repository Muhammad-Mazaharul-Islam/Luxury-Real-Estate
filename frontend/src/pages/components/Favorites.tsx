import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  HeartIcon,
  BuildingOfficeIcon,
  MapPinIcon,
  EyeIcon
} from '@heroicons/react/24/outline'
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid'
import { formatPrice } from '@/utils/currency'
import { Link } from 'react-router-dom'
import { propertyService } from '@/services/propertyService'

interface Property {
  id: number
  name: string
  location: string
  price: number
  bedrooms: number
  bathrooms: number
  square_feet: number
  property_type: string
  images?: any[]
}

const Favorites: React.FC = () => {
  const [favorites, setFavorites] = useState<Property[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchFavorites()
  }, [])

  const fetchFavorites = async () => {
    try {
      setLoading(true)
      // TODO: Implement favorites API endpoint
      // For now, get favorite IDs from localStorage and fetch those properties
      const favoriteIds = JSON.parse(localStorage.getItem('favoriteProperties') || '[]')
      
      if (favoriteIds.length === 0) {
        setFavorites([])
        setLoading(false)
        return
      }

      // Fetch all properties and filter favorites
      const response = await propertyService.getProperties()
      const allProperties = response.data?.results || response.data || []
      const favoriteProperties = allProperties.filter((p: Property) => 
        favoriteIds.includes(p.id)
      )
      
      setFavorites(favoriteProperties)
    } catch (error) {
      console.error('Failed to fetch favorites:', error)
    } finally {
      setLoading(false)
    }
  }

  const removeFavorite = (id: number) => {
    const favoriteIds = JSON.parse(localStorage.getItem('favoriteProperties') || '[]')
    const updated = favoriteIds.filter((fid: number) => fid !== id)
    localStorage.setItem('favoriteProperties', JSON.stringify(updated))
    setFavorites(prev => prev.filter(p => p.id !== id))
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gradient-gold">Favorite Properties</h1>
          <p className="text-gray-400 mt-2">Properties you've saved for later</p>
        </div>
        <div className="glass-effect rounded-xl px-4 py-2 border border-white/10">
          <p className="text-sm text-gray-400">
            <span className="text-white font-semibold">{favorites.length}</span> favorites
          </p>
        </div>
      </div>

      {/* Favorites Grid */}
      {loading ? (
        <div className="glass-effect rounded-xl border border-white/10 p-12 text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-luxury-gold"></div>
          <p className="text-gray-400 mt-4">Loading favorites...</p>
        </div>
      ) : favorites.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {favorites.map((property) => (
            <motion.div
              key={property.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-effect rounded-xl overflow-hidden border border-white/10 hover:border-luxury-gold/30 transition-all group"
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
                <button
                  onClick={() => removeFavorite(property.id)}
                  className="absolute top-3 right-3 w-10 h-10 bg-black/50 backdrop-blur-sm hover:bg-black/70 rounded-full flex items-center justify-center transition-colors"
                >
                  <HeartSolidIcon className="w-5 h-5 text-red-400" />
                </button>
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
                    className="flex-1 bg-luxury-gold hover:bg-luxury-gold/90 text-black py-2 rounded-lg text-sm font-medium text-center transition-colors flex items-center justify-center gap-1"
                  >
                    <EyeIcon className="w-4 h-4" />
                    View Details
                  </Link>
                  <button
                    onClick={() => removeFavorite(property.id)}
                    className="bg-red-500/20 hover:bg-red-500/30 text-red-400 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="glass-effect rounded-xl border border-white/10 p-12 text-center">
          <HeartIcon className="w-16 h-16 mx-auto text-gray-600 mb-4" />
          <p className="text-gray-300 text-lg">No favorite properties yet</p>
          <p className="text-gray-400 mt-2 mb-6">
            Browse properties and save your favorites by clicking the heart icon
          </p>
          <Link
            to="/properties"
            className="inline-block bg-luxury-gold hover:bg-luxury-gold/90 text-black px-6 py-3 rounded-lg font-semibold transition-colors"
          >
            Browse Properties
          </Link>
        </div>
      )}
    </div>
  )
}

export default Favorites