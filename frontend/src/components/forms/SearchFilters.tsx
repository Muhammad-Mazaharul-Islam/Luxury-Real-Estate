import { useState } from 'react'
import { motion } from 'framer-motion'
import { 
  MagnifyingGlassIcon,
  MapPinIcon,
  CurrencyDollarIcon,
  HomeIcon,
  AdjustmentsHorizontalIcon 
} from '@heroicons/react/24/outline'

const SearchFilters: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('')
  const [location, setLocation] = useState('')
  const [priceRange, setPriceRange] = useState({ min: '', max: '' })
  const [propertyType, setPropertyType] = useState('')
  const [bedrooms, setBedrooms] = useState('')
  const [showAdvanced, setShowAdvanced] = useState(false)

  const propertyTypes = [
    'All Types',
    'House',
    'Apartment',
    'Condo',
    'Villa',
    'Penthouse',
    'Townhouse',
  ]

  const bedroomOptions = ['Any', '1+', '2+', '3+', '4+', '5+']

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    // Handle search logic
    console.log({
      searchQuery,
      location,
      priceRange,
      propertyType,
      bedrooms,
    })
  }

  return (
    <motion.div
      className="glass-effect rounded-2xl p-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      <form onSubmit={handleSearch} className="space-y-6">
        {/* Main Search Row */}
        <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {/* Search Query */}
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search properties..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-glass pl-10 w-full"
            />
          </div>

          {/* Location */}
          <div className="relative">
            <MapPinIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="input-glass pl-10 w-full"
            />
          </div>

          {/* Property Type */}
          <div className="relative">
            <HomeIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <select
              value={propertyType}
              onChange={(e) => setPropertyType(e.target.value)}
              className="input-glass pl-10 w-full appearance-none"
            >
              {propertyTypes.map((type) => (
                <option key={type} value={type} className="bg-luxury-gray-dark">
                  {type}
                </option>
              ))}
            </select>
          </div>

          {/* Price Range */}
          <div className="relative">
            <CurrencyDollarIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <select
              className="input-glass pl-10 w-full appearance-none"
              onChange={(e) => {
                const [min, max] = e.target.value.split('-')
                setPriceRange({ min, max })
              }}
            >
              <option value="" className="bg-luxury-gray-dark">Price Range</option>
              <option value="0-5000000" className="bg-luxury-gray-dark">Under ৳50 Lakh</option>
              <option value="5000000-10000000" className="bg-luxury-gray-dark">৳50 Lakh - ৳1 Crore</option>
              <option value="10000000-30000000" className="bg-luxury-gray-dark">৳1 Crore - ৳3 Crore</option>
              <option value="30000000-50000000" className="bg-luxury-gray-dark">৳3 Crore - ৳5 Crore</option>
              <option value="50000000-" className="bg-luxury-gray-dark">৳5 Crore+</option>
            </select>
          </div>

          {/* Search Button */}
          <button
            type="submit"
            className="btn-primary w-full flex items-center justify-center space-x-2"
          >
            <MagnifyingGlassIcon className="w-5 h-5" />
            <span>Search</span>
          </button>
        </div>

        {/* Advanced Filters Toggle */}
        <div className="flex justify-between items-center">
          <motion.button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center space-x-2 text-gray-400 hover:text-luxury-gold transition-colors"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <AdjustmentsHorizontalIcon className="w-5 h-5" />
            <span>Advanced Filters</span>
            <motion.div
              animate={{ rotate: showAdvanced ? 180 : 0 }}
              transition={{ duration: 0.3 }}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </motion.div>
          </motion.button>

          <div className="text-sm text-gray-400">
            Found 1,234 properties
          </div>
        </div>

        {/* Advanced Filters */}
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ 
            height: showAdvanced ? 'auto' : 0,
            opacity: showAdvanced ? 1 : 0 
          }}
          transition={{ duration: 0.3 }}
          className="overflow-hidden"
        >
          <div className="pt-6 border-t border-white/10 space-y-6">
            {/* Additional Filter Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {/* Bedrooms */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Bedrooms
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {bedroomOptions.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setBedrooms(option)}
                      className={`py-2 px-3 rounded-lg text-sm transition-colors ${
                        bedrooms === option
                          ? 'bg-luxury-gold text-luxury-black'
                          : 'glass-effect-subtle text-gray-300 hover:bg-white/10'
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>

              {/* Bathrooms */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Bathrooms
                </label>
                <select className="input-glass w-full">
                  <option className="bg-luxury-gray-dark">Any</option>
                  <option className="bg-luxury-gray-dark">1+</option>
                  <option className="bg-luxury-gray-dark">2+</option>
                  <option className="bg-luxury-gray-dark">3+</option>
                  <option className="bg-luxury-gray-dark">4+</option>
                </select>
              </div>

              {/* Square Footage */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Square Feet
                </label>
                <div className="flex space-x-2">
                  <input
                    type="number"
                    placeholder="Min"
                    className="input-glass w-full"
                  />
                  <input
                    type="number"
                    placeholder="Max"
                    className="input-glass w-full"
                  />
                </div>
              </div>

              {/* Year Built */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Year Built
                </label>
                <select className="input-glass w-full">
                  <option className="bg-luxury-gray-dark">Any Year</option>
                  <option className="bg-luxury-gray-dark">2020+</option>
                  <option className="bg-luxury-gray-dark">2010+</option>
                  <option className="bg-luxury-gray-dark">2000+</option>
                  <option className="bg-luxury-gray-dark">1990+</option>
                </select>
              </div>
            </div>

            {/* Amenities */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-4">
                Amenities
              </label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  'Pool', 'Gym', 'Parking', 'Garden',
                  'Security', 'Balcony', 'Fireplace', 'Air Conditioning',
                  'Elevator', 'Terrace', 'Storage', 'Pet Friendly'
                ].map((amenity) => (
                  <label key={amenity} className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      className="rounded border-gray-600 bg-transparent focus:ring-luxury-gold"
                    />
                    <span className="text-sm text-gray-300">{amenity}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-4">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setSearchQuery('')
                  setLocation('')
                  setPriceRange({ min: '', max: '' })
                  setPropertyType('')
                  setBedrooms('')
                }}
              >
                Clear Filters
              </button>
              <button
                type="submit"
                className="btn-primary"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </motion.div>
      </form>
    </motion.div>
  )
}

export default SearchFilters