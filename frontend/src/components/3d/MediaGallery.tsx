import React, { useState, useCallback } from 'react'
import { 
  Property, 
  PropertyImage3D, 
  PropertyVideo3D, 
  Property3DModel, 
  PropertyDocument3D,
  PropertyVirtualTour3D,
  PropertyMediaSummary 
} from '../../types/api'
import Model3DViewer from './Model3DViewer'
import VirtualTourPlayer from './VirtualTourPlayer'

interface MediaGalleryProps {
  property: Property
  images3d: PropertyImage3D[]
  videos3d: PropertyVideo3D[]
  models3d: Property3DModel[]
  documents3d: PropertyDocument3D[]
  virtualTours3d: PropertyVirtualTour3D[]
  mediaSummary: PropertyMediaSummary
}

type MediaType = 'images' | 'videos' | 'models' | 'documents' | 'tours'

const MediaGallery: React.FC<MediaGalleryProps> = ({
  property,
  images3d = [],
  videos3d = [],
  models3d = [],
  documents3d = [],
  virtualTours3d = [],
  mediaSummary
}) => {
  const [activeTab, setActiveTab] = useState<MediaType>('images')
  const tabCounts = {
    images: images3d.length,
    videos: videos3d.length,
    models: models3d.length,
    documents: documents3d.length,
    tours: virtualTours3d.length
  }

  const tabs = [
    { id: 'images' as MediaType, label: 'Images', count: tabCounts.images },
    { id: 'videos' as MediaType, label: 'Videos', count: tabCounts.videos },
    { id: 'models' as MediaType, label: '3D Models', count: tabCounts.models },
    { id: 'documents' as MediaType, label: 'Documents', count: tabCounts.documents },
    { id: 'tours' as MediaType, label: 'Virtual Tours', count: tabCounts.tours }
  ]

  const handleItemClick = useCallback((item: any) => {
    // Handle item selection - could open modal or navigate
    console.log('Selected item:', item)
  }, [])

  const renderTabContent = () => {
    switch (activeTab) {
      case 'images':
        return (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {images3d.map((image) => (
              <div
                key={image.id}
                className="aspect-square bg-gray-100 rounded-lg overflow-hidden cursor-pointer hover:opacity-80 transition-opacity"
                onClick={() => handleItemClick(image)}
              >
                <img
                  src={image.image_url || '/placeholder-image.jpg'}
                  alt={image.alt_text || 'Property image'}
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        )

      case 'videos':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {videos3d.map((video) => (
              <div
                key={video.id}
                className="aspect-video bg-gray-100 rounded-lg overflow-hidden"
              >
                <video
                  controls
                  className="w-full h-full"
                  poster={video.thumbnail_url}
                >
                  <source src={video.video_url} type="video/mp4" />
                  Your browser does not support the video tag.
                </video>
              </div>
            ))}
          </div>
        )

      case 'models':
        return (
          <div className="space-y-6">
            {models3d.map((model) => (
              <div key={model.id} className="border rounded-lg p-4">
                <h3 className="text-lg font-semibold mb-4">3D Model</h3>
                <Model3DViewer
                  model={model}
                  viewerConfig={{
                    camera_position: [5, 5, 5],
                    camera_fov: 50,
                    min_distance: 1,
                    max_distance: 100,
                    enable_zoom: true,
                    enable_pan: true,
                    enable_rotate: true
                  }}
                  className="w-full h-96"
                  property={property}
                />
              </div>
            ))}
          </div>
        )

      case 'documents':
        return (
          <div className="grid grid-cols-1 gap-4">
            {documents3d.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center p-4 border rounded-lg hover:bg-gray-50 cursor-pointer"
                onClick={() => window.open(doc.document_url, '_blank')}
              >
                <div className="flex-shrink-0 mr-3">
                  📄
                </div>
                <div className="flex-1">
                  <h4 className="font-medium">{doc.title}</h4>
                  <p className="text-sm text-gray-500">{doc.description}</p>
                </div>
                <div className="text-sm text-gray-400">
                  {(doc.file_size / 1024 / 1024).toFixed(1)} MB
                </div>
              </div>
            ))}
          </div>
        )

      case 'tours':
        return (
          <div className="space-y-6">
            {virtualTours3d.map((tour) => (
              <div key={tour.id} className="border rounded-lg p-4">
                <h3 className="text-lg font-semibold mb-4">{tour.title}</h3>
                <VirtualTourPlayer
                  tour={tour}
                  property={property}
                  className="w-full h-96"
                />
              </div>
            ))}
          </div>
        )

      default:
        return <div>No content available</div>
    }
  }

  if (!mediaSummary || (!mediaSummary.has_3d && !mediaSummary.has_virtual_tour)) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">No 3D media available for this property</p>
      </div>
    )
  }

  return (
    <div className="w-full">
      {/* Tab Navigation */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-gold-500 text-gold-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.label}
              {tab.count > 0 && (
                <span className="ml-2 bg-gray-100 text-gray-900 py-0.5 px-2 rounded-full text-xs">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="min-h-96">
        {renderTabContent()}
      </div>
    </div>
  )
}

export default MediaGallery