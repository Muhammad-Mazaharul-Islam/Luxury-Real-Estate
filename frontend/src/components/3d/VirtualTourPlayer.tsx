import React, { useState, useEffect } from 'react'
import { PropertyVirtualTour3D, Property } from '../../types/api'

interface VirtualTourPlayerProps {
  tour: PropertyVirtualTour3D
  property: Property
  className?: string
}

// Utility function to detect provider from URL
export const detectProviderFromUrl = (url: string): string | null => {
  if (url.includes('matterport.com')) return 'matterport'
  if (url.includes('kuula.co')) return 'kuula'
  if (url.includes('roundme.com')) return 'roundme'
  if (url.includes('youvisit.com')) return 'youvisit'
  return null
}

// Utility function to validate tour URL
export const validateTourUrl = (url: string): boolean => {
  try {
    new URL(url)
    return detectProviderFromUrl(url) !== null
  } catch {
    return false
  }
}

const VirtualTourPlayer: React.FC<VirtualTourPlayerProps> = ({
  tour,
  className = ''
}) => {
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentScene, setCurrentScene] = useState<string>('')

  useEffect(() => {
    // Check if tour has URL or tour_data
    const hasUrl = tour.tour_url && tour.tour_url.length > 0
    const hasTourData = tour.tour_data && typeof tour.tour_data === 'object'
    
    if (!hasUrl && !hasTourData) {
      setError('No tour URL or data provided')
      setIsLoading(false)
      return
    }

    // If tour has data with scenes, set the starting scene
    if (hasTourData && tour.tour_data?.scenes) {
      const startingScene = tour.starting_scene || tour.tour_data.scenes[0]?.id
      setCurrentScene(startingScene || '')
    }

    // If tour has URL, validate it
    if (hasUrl && tour.tour_url && !validateTourUrl(tour.tour_url)) {
      setError('Invalid or unsupported tour URL')
      setIsLoading(false)
      return
    }

    // Simulate loading time
    const timer = setTimeout(() => {
      setIsLoading(false)
    }, 1000)

    return () => clearTimeout(timer)
  }, [tour])

  if (error) {
    return (
      <div className={`flex items-center justify-center h-96 bg-gray-100 rounded-lg ${className}`}>
        <div className="text-center">
          <div className="text-red-500 mb-2">⚠️</div>
          <p className="text-red-600">{error}</p>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className={`flex items-center justify-center h-96 bg-gray-100 rounded-lg ${className}`}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gold-500 mx-auto mb-2"></div>
          <p className="text-gray-600">Loading Virtual Tour...</p>
        </div>
      </div>
    )
  }

  // If tour has structured data (360 images), render custom player
  if (tour.tour_data && tour.tour_data.scenes) {
    const scenes = tour.tour_data.scenes
    const currentSceneData = scenes.find((scene: any) => scene.id === currentScene) || scenes[0]
    
    return (
      <div className={`relative ${className}`}>
        <div className="h-96 rounded-lg overflow-hidden bg-gray-900">
          {currentSceneData ? (
            <div className="relative h-full">
              {/* Scene Image */}
              <div 
                className="w-full h-full bg-cover bg-center"
                style={{
                  backgroundImage: `url(${currentSceneData.image})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }}
              >
                {/* Scene Title Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent">
                  <div className="absolute bottom-4 left-4 text-white">
                    <h3 className="text-lg font-semibold">{currentSceneData.title}</h3>
                    <p className="text-sm opacity-80">360° Virtual Tour</p>
                  </div>
                </div>
              </div>
              
              {/* Scene Navigation */}
              {scenes.length > 1 && (
                <div className="absolute top-4 right-4 bg-black/50 rounded-lg p-2">
                  <div className="flex flex-col space-y-2">
                    {scenes.map((scene: any) => (
                      <button
                        key={scene.id}
                        onClick={() => setCurrentScene(scene.id)}
                        className={`px-3 py-1 text-xs rounded ${
                          currentScene === scene.id
                            ? 'bg-gold-600 text-white'
                            : 'bg-white/20 text-white hover:bg-white/30'
                        }`}
                      >
                        {scene.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-white">
              <p>No scenes available</p>
            </div>
          )}
        </div>
        
        {/* Tour Info */}
        <div className="absolute top-4 left-4 bg-black bg-opacity-50 text-white p-2 rounded">
          <p className="font-medium text-sm">{tour.title}</p>
          {tour.description && (
            <p className="text-xs opacity-80">{tour.description}</p>
          )}
        </div>
      </div>
    )
  }

  // If tour has URL, render iframe
  const provider = tour.tour_url ? detectProviderFromUrl(tour.tour_url) : null

  return (
    <div className={`relative ${className}`}>
      <div className="h-96 rounded-lg overflow-hidden bg-gray-900">
        {provider === 'matterport' && (
          <iframe
            src={tour.tour_url}
            width="100%"
            height="100%"
            frameBorder="0"
            allowFullScreen
            allow="xr-spatial-tracking"
            title={`Virtual Tour: ${tour.title}`}
          />
        )}
        
        {provider === 'kuula' && (
          <iframe
            src={tour.tour_url}
            width="100%"
            height="100%"
            frameBorder="0"
            allowFullScreen
            title={`Virtual Tour: ${tour.title}`}
          />
        )}
        
        {!provider && tour.tour_url && (
          <div className="flex items-center justify-center h-full text-white">
            <div className="text-center">
              <p className="mb-4">Virtual Tour</p>
              <a
                href={tour.tour_url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 bg-gold-600 text-white rounded-lg hover:bg-gold-700 transition-colors"
              >
                Open Tour
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default VirtualTourPlayer