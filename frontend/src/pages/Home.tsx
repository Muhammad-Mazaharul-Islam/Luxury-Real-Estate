import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { OrbitControls, Environment } from '@react-three/drei'

// Components
import PropertyCard from '@components/property/PropertyCard'
import SearchFilters from '@components/forms/SearchFilters'

// 3D Components
import LoadingIndicator from '@components/3d/LoadingIndicator'
import SafeCanvas from '@components/3d/SafeCanvas'
const PropertyModel = lazy(() => import('@components/3d/PropertyModel'))

// Services
import { propertyService } from '@/services/propertyService'
import { Property } from '@/types/api'

// Animations
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.2,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 50 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.8,
      ease: "easeOut" as const,
    },
  },
}

const Home: React.FC = () => {
  const canvasRef = useRef<HTMLDivElement>(null)
  const [properties, setProperties] = useState<Property[]>([])
  const [loadingProperties, setLoadingProperties] = useState(true)
  
  useEffect(() => {
    // Cleanup any existing Three.js instances to prevent multiple instance warnings
    const cleanup = () => {
      if (typeof window !== 'undefined' && (window as any).THREE) {
        delete (window as any).THREE
      }
    }
    
    cleanup()
    return cleanup
  }, [])
  
  useEffect(() => {
    // Load featured properties from API
    const loadProperties = async () => {
      try {
        setLoadingProperties(true)
        const response = await propertyService.getProperties({ page: 1, per_page: 6 })
        if (response.success && response.data) {
          setProperties(response.data.data)
        }
      } catch (error) {
        console.error('Error loading properties:', error)
      } finally {
        setLoadingProperties(false)
      }
    }
    
    loadProperties()
  }, [])
  
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden">
        {/* 3D Background */}
        <div className="absolute inset-0 z-0" ref={canvasRef}>
          <SafeCanvas
            camera={{ position: [0, 2, 8], fov: 50 }}
          >
            <OrbitControls 
              enableZoom={false} 
              enablePan={false} 
              enableRotate={false} 
              autoRotate 
              autoRotateSpeed={0.8}
            />
            <Environment preset="sunset" />
            <Suspense fallback={<LoadingIndicator />}>
              <PropertyModel 
                property={{
                  id: 'demo-1',
                  name: 'Luxury Villa',
                  title: 'Luxury Villa',
                  location: 'Beverly Hills, CA',
                  slug: 'demo-1',
                  description: 'Demo property',
                  address: '123 Demo St',
                  price: 1000000,
                  bedrooms: 3,
                  bathrooms: 2,
                  square_feet: 2000,
                  property_type: 'house',
                  status: 'active',
                  created_at: '2024-01-01T00:00:00Z',
                  updated_at: '2024-01-01T00:00:00Z'
                }}
                modelUrl="/models/luxury-house.glb"
                scale={0.25}
                position={[0, -2, 0]}
              />
            </Suspense>
            <ambientLight intensity={0.4} />
            <directionalLight position={[10, 10, 5]} intensity={0.8} castShadow />
            <pointLight position={[-10, -10, -10]} intensity={0.3} color="#D4AF37" />
            <spotLight 
              position={[0, 20, 0]} 
              angle={0.3} 
              penumbra={1} 
              intensity={0.5} 
              color="#D4AF37"
            />
          </SafeCanvas>
        </div>

        {/* Hero Content */}
        <motion.div
          className="relative z-10 text-center max-w-4xl mx-auto px-6"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <motion.h1
            className="text-6xl md:text-8xl font-playfair font-bold text-gradient-gold mb-6"
            variants={itemVariants}
          >
            Luxury
            <br />
            <span className="text-white">Real Estate</span>
          </motion.h1>
          
          <motion.p
            className="text-xl md:text-2xl text-gray-300 mb-8 max-w-2xl mx-auto"
            variants={itemVariants}
          >
            Discover extraordinary properties with immersive 3D experiences and cutting-edge technology
          </motion.p>

          <motion.div
            className="flex flex-col sm:flex-row gap-4 justify-center"
            variants={itemVariants}
          >
            <button className="btn-primary text-lg px-8 py-4">
              Explore Properties
            </button>
            <button className="btn-secondary text-lg px-8 py-4">
              Schedule Tour
            </button>
          </motion.div>
        </motion.div>

        {/* Scroll indicator */}
        <motion.div
          className="absolute bottom-8 left-1/2 transform -translate-x-1/2"
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <div className="w-6 h-10 border-2 border-white/30 rounded-full flex justify-center">
            <div className="w-1 h-3 bg-luxury-gold rounded-full mt-2 animate-pulse" />
          </div>
        </motion.div>
      </section>

      {/* Advanced Search Section */}
      <section className="py-16 bg-glass-primary backdrop-blur-lg">
        <div className="container mx-auto px-6">
          <motion.div
            className="text-center mb-12"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <h2 className="text-4xl md:text-5xl font-playfair font-bold text-gradient-gold mb-4">
              Find Your Dream Property
            </h2>
            <p className="text-xl text-gray-300 max-w-2xl mx-auto">
              Use our advanced search filters to discover properties that match your exact preferences
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <SearchFilters />
          </motion.div>
        </div>
      </section>

      {/* Featured Properties Section */}
      <section className="py-16">
        <div className="container mx-auto px-6">
          <motion.div
            className="text-center mb-12"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <h2 className="text-4xl md:text-5xl font-playfair font-bold text-gradient-gold mb-4">
              Featured Properties
            </h2>
            <p className="text-xl text-gray-300 max-w-2xl mx-auto">
              Handpicked luxury properties with exceptional quality and exclusive features
            </p>
          </motion.div>

          <motion.div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            {loadingProperties ? (
              // Loading skeleton
              [...Array(6)].map((_, i) => (
                <motion.div key={i} variants={itemVariants}>
                  <div className="card-glass animate-pulse">
                    <div className="h-64 bg-white/10 rounded-xl mb-4"></div>
                    <div className="space-y-4">
                      <div className="h-6 bg-white/10 rounded"></div>
                      <div className="h-4 bg-white/10 rounded w-2/3"></div>
                      <div className="h-4 bg-white/10 rounded w-1/2"></div>
                    </div>
                  </div>
                </motion.div>
              ))
            ) : properties.length > 0 ? (
              properties.map((property) => (
                <motion.div key={property.id} variants={itemVariants}>
                  <PropertyCard 
                    property={property}
                  />
                </motion.div>
              ))
            ) : (
              <div className="col-span-3 text-center py-12">
                <p className="text-gray-400 text-lg">No properties available at the moment.</p>
              </div>
            )}
          </motion.div>

          <motion.div
            className="text-center mt-12"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.4 }}
          >
            <button className="btn-secondary">
              View All Properties
            </button>
          </motion.div>
        </div>
      </section>

      {/* Interactive 3D Showcase Section */}
      <section className="py-16 bg-glass-secondary backdrop-blur-lg">
        <div className="container mx-auto px-6">
          <motion.div
            className="text-center mb-12"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <h2 className="text-4xl md:text-5xl font-playfair font-bold text-gradient-gold mb-4">
              Immersive 3D Experience
            </h2>
            <p className="text-xl text-gray-300 max-w-2xl mx-auto">
              Explore properties like never before with our cutting-edge 3D visualization technology
            </p>
          </motion.div>

          <motion.div
            className="glass-effect rounded-3xl p-8 h-96"
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <div className="w-full h-full relative">
              <Suspense fallback={
                <div className="flex items-center justify-center h-full">
                  <div className="text-white text-center">
                    <div className="w-8 h-8 border-2 border-luxury-gold border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                    <p>Loading 3D Experience...</p>
                  </div>
                </div>
              }>
            <SafeCanvas
              camera={{ position: [6, 4, 6], fov: 50 }}
              fallback={
                <div className="flex items-center justify-center h-full">
                  <div className="text-white text-center">
                    <div className="w-8 h-8 border-2 border-luxury-gold border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                    <p>Loading Interactive Scene...</p>
                  </div>
                </div>
              }
            >
              <OrbitControls 
                enableZoom={true} 
                enablePan={true} 
                enableRotate={true}
                minDistance={3}
                maxDistance={15}
                autoRotate
                autoRotateSpeed={1}
                makeDefault
                dampingFactor={0.1}
                enableDamping
              />
              <Environment preset="city" />
              <Suspense fallback={<LoadingIndicator />}>
                <PropertyModel 
                  property={{
                    id: 'demo-2',
                    name: 'Modern Apartment',
                    title: 'Modern Apartment',
                    location: 'Downtown',
                    slug: 'demo-2',
                    description: 'Demo apartment',
                    address: '456 Demo Ave',
                    price: 800000,
                    bedrooms: 2,
                    bathrooms: 2,
                    square_feet: 1200,
                    property_type: 'apartment',
                    status: 'active',
                    created_at: '2024-01-01T00:00:00Z',
                    updated_at: '2024-01-01T00:00:00Z'
                  }}
                  modelUrl="/models/modern-apartment.glb"
                  scale={0.35}
                  position={[0, -1.5, 0]}
                />
              </Suspense>
              <ambientLight intensity={0.3} />
              <directionalLight position={[10, 10, 5]} intensity={0.6} castShadow />
              <pointLight position={[-5, 3, -5]} intensity={0.4} color="#D4AF37" />
              <hemisphereLight args={["#ffffff", "#444444", 0.2]} />
            </SafeCanvas>
            </Suspense>
            </div>
          </motion.div>

          <motion.div
            className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-12"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            <motion.div
              className="text-center"
              variants={itemVariants}
            >
              <div className="w-16 h-16 bg-luxury-gold rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-luxury-black" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2L2 7v10c0 5.55 3.84 9.739 9 11 5.16-1.261 9-5.45 9-11V7l-10-5z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">360° Virtual Tours</h3>
              <p className="text-gray-400">Complete immersive property exploration</p>
            </motion.div>

            <motion.div
              className="text-center"
              variants={itemVariants}
            >
              <div className="w-16 h-16 bg-luxury-gold rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-luxury-black" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">AR Visualization</h3>
              <p className="text-gray-400">Augmented reality property viewing</p>
            </motion.div>

            <motion.div
              className="text-center"
              variants={itemVariants}
            >
              <div className="w-16 h-16 bg-luxury-gold rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-luxury-black" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Real-time Updates</h3>
              <p className="text-gray-400">Live property status and pricing</p>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Statistics Section */}
      <section className="py-16">
        <div className="container mx-auto px-6">
          <motion.div
            className="grid grid-cols-2 md:grid-cols-4 gap-8"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            {[
              { number: '1,000+', label: 'Luxury Properties' },
              { number: '500+', label: 'Happy Clients' },
              { number: '$2B+', label: 'Properties Sold' },
              { number: '25+', label: 'Years Experience' },
            ].map((stat, index) => (
              <motion.div
                key={index}
                className="text-center"
                variants={itemVariants}
              >
                <div className="text-3xl md:text-4xl font-bold text-gradient-gold mb-2">
                  {stat.number}
                </div>
                <div className="text-gray-300">{stat.label}</div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>
    </div>
  )
}

export default Home