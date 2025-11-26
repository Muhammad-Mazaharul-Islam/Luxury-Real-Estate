import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { 
  Property, 
  PropertyImage3D,
  PropertyVideo3D,
  Property3DModel,
  PropertyDocument3D,
  PropertyVirtualTour3D,
  PropertyMediaSummary,
  PropertyHotspot,
  Property3DViewerConfig
} from '../types/api'
import { propertyService } from '../services/propertyService'
import Model3DViewer from '../components/3d/Model3DViewer'
import VirtualTourPlayer from '../components/3d/VirtualTourPlayer'
import MediaGallery from '../components/3d/MediaGallery'
import BookingModal from '../components/booking/BookingModal'
import { formatPrice, formatPricePerSqft } from '../utils/currency'

const PropertyDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  
  // Core state
  const [property, setProperty] = useState<Property | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // 3D Media state
  const [images3d, setImages3d] = useState<PropertyImage3D[]>([])
  const [videos3d, setVideos3d] = useState<PropertyVideo3D[]>([])
  const [models3d, setModels3d] = useState<Property3DModel[]>([])
  const [documents3d, setDocuments3d] = useState<PropertyDocument3D[]>([])
  const [virtualTours3d, setVirtualTours3d] = useState<PropertyVirtualTour3D[]>([])
  const [mediaSummary, setMediaSummary] = useState<PropertyMediaSummary | null>(null)

  // 3D Viewer state
  const [featured3DModel, setFeatured3DModel] = useState<Property3DModel | null>(null)
  const [viewerConfig, setViewerConfig] = useState<Property3DViewerConfig | null>(null)
  const [hotspots, setHotspots] = useState<PropertyHotspot[]>([])
  const [featuredVirtualTour, setFeaturedVirtualTour] = useState<PropertyVirtualTour3D | null>(null)

  // UI state
  const [activeView, setActiveView] = useState<'overview' | '3d-model' | 'virtual-tour' | 'gallery'>('overview')
  const [bookingModalOpen, setBookingModalOpen] = useState(false)
  const [bookingSuccess, setBookingSuccess] = useState(false)

  useEffect(() => {
    if (id) {
      loadPropertyData(id)
    }
  }, [id])

  const loadPropertyData = async (propertyId: string) => {
    try {
      setLoading(true)
      setError(null)

      // Load property data with all 3D information included
      const propertyResponse = await propertyService.getProperty(propertyId)
      if (propertyResponse.success && propertyResponse.data) {
        const propertyData = propertyResponse.data
        setProperty(propertyData)

        console.log('🏠 Property loaded:', {
          id: propertyData.id,
          title: propertyData.title,
          models_3d_count: propertyData.models_3d?.length || 0,
          models_3d: propertyData.models_3d
        })

        // Extract 3D data from property response
        setImages3d(propertyData.images_3d || [])
        setVideos3d(propertyData.videos_3d || [])
        setModels3d(propertyData.models_3d || [])
        setDocuments3d(propertyData.documents_3d || [])
        setVirtualTours3d(propertyData.virtual_tours_3d || [])
        setMediaSummary(propertyData.media_summary || null)

        // Set featured 3D model if available
        const featuredModel = propertyData.models_3d?.find(model => model.is_featured) || propertyData.models_3d?.[0]
        console.log('🎯 Featured 3D Model:', featuredModel)
        
        if (featuredModel) {
          setFeatured3DModel(featuredModel)
          
          // Set viewer configuration
          const config: Property3DViewerConfig = {
            camera_position: featuredModel.camera_position || [5, 5, 5],
            camera_target: featuredModel.camera_target || [0, 0, 0],
            enable_zoom: true,
            enable_pan: true,
            enable_rotate: true,
            interactive_hotspots: featuredModel.interactive_hotspots || []
          }
          setViewerConfig(config)
          setHotspots(featuredModel.interactive_hotspots || [])
        }

        // Set featured virtual tour
        const featuredTour = propertyData.virtual_tours_3d?.[0] // Just use first tour since is_featured may not exist
        if (featuredTour) {
          setFeaturedVirtualTour(featuredTour)
        }
      }
    } catch (error) {
      console.error('Error loading property:', error)
      setError('Failed to load property details. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleHotspotClick = (hotspot: PropertyHotspot) => {
    // Handle hotspot interactions
    alert(`Hotspot clicked: ${hotspot.label || hotspot.title}`)
  }

  const handleBookingSuccess = () => {
    setBookingSuccess(true)
    setTimeout(() => setBookingSuccess(false), 5000)
  }

  if (!id) {
    return (
      <div className="min-h-screen pt-16 px-6">
        <div className="container mx-auto">
          <div className="text-center py-16">
            <h1 className="text-4xl font-bold text-red-600 mb-4">Error</h1>
            <p className="text-gray-300">Property ID is required</p>
          </div>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen pt-16 px-6">
        <div className="container mx-auto">
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-golden"></div>
            <div className="ml-4 text-xl text-gray-300">Loading property details...</div>
          </div>
        </div>
      </div>
    )
  }

  if (error || !property) {
    return (
      <div className="min-h-screen pt-16 px-6">
        <div className="container mx-auto">
          <div className="text-center py-16">
            <h1 className="text-4xl font-bold text-red-600 mb-4">Error</h1>
            <p className="text-gray-300">{error || 'Property not found'}</p>
            <button
              onClick={() => navigate('/properties')}
              className="mt-4 px-6 py-3 bg-golden text-black rounded-lg hover:bg-golden/90 transition-colors"
            >
              Back to Properties
            </button>
          </div>
        </div>
      </div>
    )
  }

  const hasMedia3D = mediaSummary?.has_3d || false
  const hasVirtualTour = mediaSummary?.has_virtual_tour || false

  console.log('🎬 UI State:', {
    hasMedia3D,
    hasVirtualTour,
    featured3DModel: featured3DModel?.id,
    featured3DModelUrl: featured3DModel?.model_url,
    viewerConfig,
    mediaSummary,
    models3dCount: models3d.length,
    conditionCheck: {
      hasMedia3D,
      hasFeatured3DModel: !!featured3DModel,
      hasViewerConfig: !!viewerConfig,
      willRender: hasMedia3D && !!featured3DModel && !!viewerConfig
    }
  })

  console.log('🔍 Detailed Check:', {
    'mediaSummary?.has_3d': mediaSummary?.has_3d,
    'mediaSummary?.models_3d_count': mediaSummary?.models_3d_count,
    'featured3DModel exists': !!featured3DModel,
    'viewerConfig exists': !!viewerConfig
  })

  return (
    <div className="min-h-screen pt-16 bg-dark">
      {/* Navigation */}
      <div className="bg-black/50 backdrop-blur-sm border-b border-golden/20">
        <div className="container mx-auto px-6">
          <div className="flex justify-between items-center py-4">
            <button
              onClick={() => navigate('/properties')}
              className="flex items-center text-golden hover:text-golden/80 transition-colors"
            >
              ← Back to Properties
            </button>
            
            <div className="flex items-center gap-4">
              <button
                onClick={() => setActiveView('overview')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  activeView === 'overview' 
                    ? 'bg-golden text-black' 
                    : 'bg-white/10 text-gray-300 hover:bg-white/20'
                }`}
              >
                Overview
              </button>
              
              {hasMedia3D && featured3DModel && (
                <button
                  onClick={() => setActiveView('3d-model')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    activeView === '3d-model' 
                      ? 'bg-golden text-black' 
                      : 'bg-white/10 text-gray-300 hover:bg-white/20'
                  }`}
                >
                  🏠 3D Model
                </button>
              )}
              
              {hasVirtualTour && featuredVirtualTour && (
                <button
                  onClick={() => setActiveView('virtual-tour')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    activeView === 'virtual-tour' 
                      ? 'bg-golden text-black' 
                      : 'bg-white/10 text-gray-300 hover:bg-white/20'
                  }`}
                >
                  🥽 Virtual Tour
                </button>
              )}
              
              <button
                onClick={() => setActiveView('gallery')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  activeView === 'gallery' 
                    ? 'bg-golden text-black' 
                    : 'bg-white/10 text-gray-300 hover:bg-white/20'
                }`}
              >
                📁 Gallery
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8">
        {/* Property Header */}
        <div className="bg-white/10 backdrop-blur-sm rounded-lg border border-golden/20 overflow-hidden mb-8">
          <div className="px-6 py-8">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h1 className="text-4xl font-bold text-gradient-gold mb-4">{property.name}</h1>
                <p className="text-xl text-gray-300 mb-4">{property.location}</p>
                <div className="flex items-center gap-6 text-gray-300">
                  <span>🛏️ {property.bedrooms} beds</span>
                  <span>🚿 {property.bathrooms} baths</span>
                  <span>📏 {property.square_feet} sq ft</span>
                  <span>🏷️ {property.property_type}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-3xl font-bold text-golden mb-2">
                  {formatPrice(property.price)}
                </div>
                <div className="text-sm text-gray-400 mb-4">
                  {property.listing_type}
                </div>
                <button
                  onClick={() => setBookingModalOpen(true)}
                  className="px-6 py-3 bg-gradient-to-r from-golden to-amber-500 text-black font-semibold rounded-lg hover:from-amber-500 hover:to-golden transition-all shadow-lg"
                >
                  📅 Book Viewing
                </button>
              </div>
            </div>

            {property.description && (
              <div className="border-t border-golden/20 pt-6">
                <p className="text-gray-300 leading-relaxed">{property.description}</p>
              </div>
            )}
          </div>
        </div>

        {/* Content based on active view */}
        {activeView === 'overview' && (
          <div className="space-y-8">
            {/* Featured 3D Model */}
            {hasMedia3D && featured3DModel && viewerConfig && (
              <div className="bg-white/10 backdrop-blur-sm rounded-lg border border-golden/20 overflow-hidden">
                <div className="px-6 py-4 border-b border-golden/20">
                  <h2 className="text-2xl font-bold text-golden">3D Model Viewer</h2>
                </div>
                <div className="p-6">
                  <Model3DViewer
                    property={property}
                    model={featured3DModel}
                    viewerConfig={viewerConfig}
                    hotspots={hotspots}
                    onHotspotClick={handleHotspotClick}
                    className="w-full h-96"
                  />
                </div>
              </div>
            )}

            {/* Featured Virtual Tour */}
            {hasVirtualTour && featuredVirtualTour && (
              <div className="bg-white/10 backdrop-blur-sm rounded-lg border border-golden/20 overflow-hidden">
                <div className="px-6 py-4 border-b border-golden/20">
                  <h2 className="text-2xl font-bold text-golden">Virtual Tour</h2>
                </div>
                <div className="p-6">
                  <VirtualTourPlayer
                    property={property}
                    tour={featuredVirtualTour}
                    className="w-full h-96"
                  />
                </div>
              </div>
            )}

            {/* Property Features */}
            <div className="bg-white/10 backdrop-blur-sm rounded-lg border border-golden/20 p-6">
              <h2 className="text-2xl font-bold text-golden mb-6">Property Features</h2>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-200 mb-3">Property Details</h3>
                  <ul className="space-y-2 text-gray-300">
                    <li>• Property Type: {property.property_type}</li>
                    <li>• Listing Type: {property.listing_type}</li>
                    <li>• Bedrooms: {property.bedrooms}</li>
                    <li>• Bathrooms: {property.bathrooms}</li>
                    <li>• Total Area: {property.square_feet} sq ft</li>
                    <li>• Price: {formatPrice(property.price)}</li>
                  </ul>
                </div>
                
                {mediaSummary && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-200 mb-3">Media Collection</h3>
                    <ul className="space-y-2 text-gray-300">
                      <li>• 3D Images: {mediaSummary.images_3d_count}</li>
                      <li>• Videos: {mediaSummary.videos_3d_count}</li>
                      <li>• 3D Models: {mediaSummary.models_3d_count}</li>
                      <li>• Documents: {mediaSummary.documents_3d_count}</li>
                      <li>• Virtual Tours: {mediaSummary.virtual_tours_3d_count}</li>
                      <li>• Has 3D Content: {mediaSummary.has_3d ? 'Yes' : 'No'}</li>
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 3D Model View */}
        {activeView === '3d-model' && featured3DModel && viewerConfig && (
          <div className="bg-white/10 backdrop-blur-sm rounded-lg border border-golden/20 overflow-hidden">
            <div className="px-6 py-4 border-b border-golden/20">
              <h2 className="text-2xl font-bold text-golden">Interactive 3D Model</h2>
            </div>
            <div className="p-6">
              <Model3DViewer
                property={property}
                model={featured3DModel}
                viewerConfig={viewerConfig}
                hotspots={hotspots}
                onHotspotClick={handleHotspotClick}
                className="w-full h-[600px]"
              />
            </div>
          </div>
        )}

        {/* Virtual Tour View */}
        {activeView === 'virtual-tour' && featuredVirtualTour && (
          <div className="bg-white/10 backdrop-blur-sm rounded-lg border border-golden/20 overflow-hidden">
            <div className="px-6 py-4 border-b border-golden/20">
              <h2 className="text-2xl font-bold text-golden">Immersive Virtual Tour</h2>
            </div>
            <div className="p-6">
              <VirtualTourPlayer
                property={property}
                tour={featuredVirtualTour}
                className="w-full h-[600px]"
              />
            </div>
          </div>
        )}

        {/* Gallery View */}
        {activeView === 'gallery' && mediaSummary && (
          <div className="bg-white/10 backdrop-blur-sm rounded-lg border border-golden/20 overflow-hidden">
            <div className="px-6 py-4 border-b border-golden/20">
              <h2 className="text-2xl font-bold text-golden">Complete Media Gallery</h2>
            </div>
            <div className="p-6">
              <MediaGallery
                property={property}
                images3d={images3d}
                videos3d={videos3d}
                models3d={models3d}
                documents3d={documents3d}
                virtualTours3d={virtualTours3d}
                mediaSummary={mediaSummary}
              />
            </div>
          </div>
        )}
      </div>

      {/* Booking Success Message */}
      {bookingSuccess && (
        <div className="fixed bottom-8 right-8 bg-green-500 text-white px-6 py-4 rounded-lg shadow-lg z-50 animate-bounce">
          ✅ Booking request submitted successfully!
        </div>
      )}

      {/* Booking Modal */}
      {property && (
        <BookingModal
          propertyId={property.id}
          propertyName={property.name}
          propertyPrice={property.price}
          isOpen={bookingModalOpen}
          onClose={() => setBookingModalOpen(false)}
          onSuccess={handleBookingSuccess}
        />
      )}
    </div>
  )
}

export default PropertyDetails