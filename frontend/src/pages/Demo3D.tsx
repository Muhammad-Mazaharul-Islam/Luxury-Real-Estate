import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { formatPrice } from '../utils/currency'
import { 
  Property,
  PropertyMediaSummary
} from '../types/api'

// Mock data for demonstration
const demoProperty: Property = {
  id: 'demo-luxury-villa',
  name: 'Luxury Modern Villa',
  slug: 'luxury-modern-villa',
  title: 'Luxury Modern Villa',
  description: 'Experience luxury living in this stunning modern villa featuring cutting-edge 3D technology and immersive virtual tours.',
  price: 2500000,
  location: 'Beverly Hills, CA',
  address: '123 Beverly Hills Drive',
  city: 'Beverly Hills',
  state: 'CA',
  country: 'USA',
  bedrooms: 5,
  bathrooms: 4,
  square_feet: 4500,
  area: 4500,
  property_type: 'Villa',
  listing_type: 'For Sale',
  status: 'active',
  images: [],
  images_3d: [],
  videos_3d: [],
  models_3d: [],
  documents_3d: [],
  virtual_tours_3d: [],
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
  media_summary: {
    images_count: 12,
    images_3d_count: 8,
    videos_3d_count: 3,
    models_3d_count: 2,
    documents_3d_count: 5,
    virtual_tours_3d_count: 1,
    has_3d: true,
    has_virtual_tour: true,
    primary_image: null
  }
}

const demoMediaSummary: PropertyMediaSummary = {
  images_count: 12,
  images_3d_count: 8,
  videos_3d_count: 3,
  models_3d_count: 2,
  documents_3d_count: 5,
  virtual_tours_3d_count: 1,
  has_3d: true,
  has_virtual_tour: true,
  primary_image: null
}

const Demo3D: React.FC = () => {
  const [activeDemo, setActiveDemo] = useState<'viewer' | 'tour' | 'gallery'>('viewer')

  const demoComponents = [
    {
      id: 'viewer',
      title: '🏠 3D Model Viewer',
      description: 'Interactive 3D model with hotspots'
    },
    {
      id: 'tour',
      title: '🥽 Virtual Tour Player',
      description: 'Immersive virtual reality experience'
    },
    {
      id: 'gallery',
      title: '📁 Media Gallery',
      description: 'Complete media collection'
    }
  ]

  return (
    <div className="min-h-screen pt-16 bg-dark">
      <div className="container mx-auto px-6 py-8">
        {/* Header */}
        <motion.div
          className="text-center mb-12"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <h1 className="text-5xl font-bold text-gradient-gold mb-4">
            3D Property Experience Demo
          </h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            Explore the future of real estate with our advanced 3D viewing technology, 
            virtual tours, and comprehensive media galleries.
          </p>
        </motion.div>

        {/* Demo Navigation */}
        <motion.div
          className="flex justify-center mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-2 flex gap-2">
            {demoComponents.map((component) => (
              <button
                key={component.id}
                onClick={() => setActiveDemo(component.id as typeof activeDemo)}
                className={`px-6 py-3 rounded-lg font-medium transition-all duration-300 ${
                  activeDemo === component.id
                    ? 'bg-golden text-black shadow-lg'
                    : 'text-gray-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <div className="text-sm font-semibold">{component.title}</div>
                <div className="text-xs opacity-80">{component.description}</div>
              </button>
            ))}
          </div>
        </motion.div>

        {/* Property Info */}
        <motion.div
          className="bg-white/10 backdrop-blur-sm rounded-lg border border-golden/20 p-6 mb-8"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.4 }}
        >
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-3xl font-bold text-golden mb-2">{demoProperty.title}</h2>
              <p className="text-lg text-gray-300 mb-4">{demoProperty.location}</p>
              <div className="flex items-center gap-6 text-gray-300">
                <span>🛏️ {demoProperty.bedrooms} beds</span>
                <span>🚿 {demoProperty.bathrooms} baths</span>
                <span>📏 {demoProperty.square_feet.toLocaleString()} sq ft</span>
                <span>🏷️ {demoProperty.property_type}</span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold text-golden mb-2">
                {formatPrice(demoProperty.price, { showInWords: true })}
              </div>
              <div className="text-sm text-gray-400">{demoProperty.listing_type}</div>
            </div>
          </div>
          
          <div className="mt-6 pt-6 border-t border-golden/20">
            <p className="text-gray-300">{demoProperty.description}</p>
          </div>
        </motion.div>

        {/* Demo Content */}
        <motion.div
          key={activeDemo}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-white/10 backdrop-blur-sm rounded-lg border border-golden/20 overflow-hidden"
        >
          {activeDemo === 'viewer' && (
            <div>
              <div className="px-6 py-4 border-b border-golden/20">
                <h3 className="text-2xl font-bold text-golden">Interactive 3D Model Viewer</h3>
                <p className="text-gray-300 mt-2">
                  Click and drag to rotate • Scroll to zoom • Click hotspots for details
                </p>
              </div>
              <div className="p-6">
                <div className="bg-gradient-to-br from-blue-900/30 to-purple-900/30 rounded-lg p-8">
                  <div className="text-center py-16">
                    <div className="text-6xl mb-6">🏗️</div>
                    <h4 className="text-2xl font-semibold text-white mb-4">
                      3D Model Viewer Demo
                    </h4>
                    <p className="text-gray-300 mb-6 max-w-2xl mx-auto">
                      This component would display an interactive 3D model using React Three Fiber. 
                      In a real implementation, users could:
                    </p>
                    <div className="grid md:grid-cols-2 gap-4 text-left max-w-2xl mx-auto">
                      <ul className="space-y-2 text-gray-300">
                        <li>• Rotate and zoom the model</li>
                        <li>• Click interactive hotspots</li>
                        <li>• View different angles</li>
                        <li>• Toggle lighting modes</li>
                      </ul>
                      <ul className="space-y-2 text-gray-300">
                        <li>• Measure distances</li>
                        <li>• Hide/show rooms</li>
                        <li>• Take screenshots</li>
                        <li>• View in VR mode</li>
                      </ul>
                    </div>
                    <div className="mt-8">
                      <div className="bg-white/10 rounded-lg p-4 inline-block">
                        <div className="text-sm text-gray-400 mb-2">Model Statistics</div>
                        <div className="grid grid-cols-3 gap-4 text-sm">
                          <div>
                            <div className="font-semibold text-white">Vertices</div>
                            <div className="text-gray-300">156,832</div>
                          </div>
                          <div>
                            <div className="font-semibold text-white">Triangles</div>
                            <div className="text-gray-300">312,449</div>
                          </div>
                          <div>
                            <div className="font-semibold text-white">File Size</div>
                            <div className="text-gray-300">15.2 MB</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeDemo === 'tour' && (
            <div>
              <div className="px-6 py-4 border-b border-golden/20">
                <h3 className="text-2xl font-bold text-golden">Virtual Tour Player</h3>
                <p className="text-gray-300 mt-2">
                  Immersive 360° virtual reality experience
                </p>
              </div>
              <div className="p-6">
                <div className="bg-gradient-to-br from-purple-900/30 to-pink-900/30 rounded-lg p-8">
                  <div className="text-center py-16">
                    <div className="text-6xl mb-6">🥽</div>
                    <h4 className="text-2xl font-semibold text-white mb-4">
                      Virtual Tour Demo
                    </h4>
                    <p className="text-gray-300 mb-6 max-w-2xl mx-auto">
                      This component integrates with popular VR tour platforms like Matterport, 
                      Kuula, and custom solutions. Features include:
                    </p>
                    <div className="grid md:grid-cols-2 gap-4 text-left max-w-2xl mx-auto">
                      <ul className="space-y-2 text-gray-300">
                        <li>• 360° panoramic views</li>
                        <li>• Room-to-room navigation</li>
                        <li>• Interactive information tags</li>
                        <li>• Floor plan integration</li>
                      </ul>
                      <ul className="space-y-2 text-gray-300">
                        <li>• VR headset support</li>
                        <li>• Guided tour mode</li>
                        <li>• Measurement tools</li>
                        <li>• Social sharing</li>
                      </ul>
                    </div>
                    <div className="mt-8 flex justify-center gap-4">
                      <div className="bg-white/10 rounded-lg p-4">
                        <div className="text-sm text-gray-400 mb-1">Views</div>
                        <div className="text-xl font-semibold text-white">1,247</div>
                      </div>
                      <div className="bg-white/10 rounded-lg p-4">
                        <div className="text-sm text-gray-400 mb-1">Provider</div>
                        <div className="text-xl font-semibold text-white">Matterport</div>
                      </div>
                      <div className="bg-white/10 rounded-lg p-4">
                        <div className="text-sm text-gray-400 mb-1">Duration</div>
                        <div className="text-xl font-semibold text-white">~8 min</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeDemo === 'gallery' && (
            <div>
              <div className="px-6 py-4 border-b border-golden/20">
                <h3 className="text-2xl font-bold text-golden">Complete Media Gallery</h3>
                <p className="text-gray-300 mt-2">
                  Comprehensive collection of all property media
                </p>
              </div>
              <div className="p-6">
                <div className="bg-gradient-to-br from-green-900/30 to-blue-900/30 rounded-lg p-8">
                  <div className="text-center py-16">
                    <div className="text-6xl mb-6">📁</div>
                    <h4 className="text-2xl font-semibold text-white mb-6">
                      Media Gallery Demo
                    </h4>
                    
                    {/* Media Summary Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 max-w-4xl mx-auto mb-8">
                      <div className="bg-white/10 rounded-lg p-4">
                        <div className="text-3xl mb-2">🖼️</div>
                        <div className="text-2xl font-bold text-blue-400">{demoMediaSummary.images_3d_count}</div>
                        <div className="text-sm text-gray-400">3D Images</div>
                      </div>
                      <div className="bg-white/10 rounded-lg p-4">
                        <div className="text-3xl mb-2">🎥</div>
                        <div className="text-2xl font-bold text-purple-400">{demoMediaSummary.videos_3d_count}</div>
                        <div className="text-sm text-gray-400">Videos</div>
                      </div>
                      <div className="bg-white/10 rounded-lg p-4">
                        <div className="text-3xl mb-2">🏠</div>
                        <div className="text-2xl font-bold text-green-400">{demoMediaSummary.models_3d_count}</div>
                        <div className="text-sm text-gray-400">3D Models</div>
                      </div>
                      <div className="bg-white/10 rounded-lg p-4">
                        <div className="text-3xl mb-2">📄</div>
                        <div className="text-2xl font-bold text-orange-400">{demoMediaSummary.documents_3d_count}</div>
                        <div className="text-sm text-gray-400">Documents</div>
                      </div>
                      <div className="bg-white/10 rounded-lg p-4">
                        <div className="text-3xl mb-2">🥽</div>
                        <div className="text-2xl font-bold text-red-400">{demoMediaSummary.virtual_tours_3d_count}</div>
                        <div className="text-sm text-gray-400">VR Tours</div>
                      </div>
                    </div>

                    <p className="text-gray-300 mb-6 max-w-2xl mx-auto">
                      The media gallery provides tabbed navigation through different media types, 
                      with modal viewing for detailed inspection. Features include:
                    </p>
                    
                    <div className="grid md:grid-cols-2 gap-4 text-left max-w-2xl mx-auto">
                      <ul className="space-y-2 text-gray-300">
                        <li>• Tabbed media organization</li>
                        <li>• Grid and list view modes</li>
                        <li>• Full-screen modal viewing</li>
                        <li>• Media metadata display</li>
                      </ul>
                      <ul className="space-y-2 text-gray-300">
                        <li>• Batch upload support</li>
                        <li>• Smart categorization</li>
                        <li>• Download management</li>
                        <li>• Share functionality</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </motion.div>

        {/* Technology Stack */}
        <motion.div
          className="mt-8 bg-white/5 backdrop-blur-sm rounded-lg border border-golden/10 p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
        >
          <h3 className="text-xl font-bold text-golden mb-4">Technology Stack</h3>
          <div className="grid md:grid-cols-4 gap-4 text-sm">
            <div>
              <h4 className="font-semibold text-white mb-2">Frontend</h4>
              <ul className="space-y-1 text-gray-400">
                <li>• React + TypeScript</li>
                <li>• React Three Fiber</li>
                <li>• Three.js</li>
                <li>• Framer Motion</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-2">Backend</h4>
              <ul className="space-y-1 text-gray-400">
                <li>• Django + DRF</li>
                <li>• PostgreSQL</li>
                <li>• AWS S3</li>
                <li>• Redis Cache</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-2">3D Processing</h4>
              <ul className="space-y-1 text-gray-400">
                <li>• GLB/GLTF Support</li>
                <li>• Model Optimization</li>
                <li>• Texture Compression</li>
                <li>• LOD Generation</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-2">VR Integration</h4>
              <ul className="space-y-1 text-gray-400">
                <li>• Matterport API</li>
                <li>• Kuula Platform</li>
                <li>• WebXR Support</li>
                <li>• Mobile VR</li>
              </ul>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

export default Demo3D