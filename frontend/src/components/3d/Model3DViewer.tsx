import React, { useRef, useEffect, useState, Suspense } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { 
  OrbitControls, 
  useGLTF, 
  Environment, 
  Html, 
  ContactShadows
} from '@react-three/drei'
import * as THREE from 'three'
import { 
  Property3DModel, 
  Property3DViewerConfig, 
  PropertyHotspot,
  Property
} from '../../types/api'

// Camera Controller Component
interface CameraControllerProps {
  viewerConfig: Property3DViewerConfig
}

const CameraController: React.FC<CameraControllerProps> = ({ viewerConfig }) => {
  const { camera } = useThree()
  
  useEffect(() => {
    if (viewerConfig.camera_position) {
      // Use copy() to avoid read-only property errors
      const newPosition = new THREE.Vector3(
        viewerConfig.camera_position[0],
        viewerConfig.camera_position[1],
        viewerConfig.camera_position[2]
      )
      camera.position.copy(newPosition)
    }
    
    if (viewerConfig.camera_fov) {
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = viewerConfig.camera_fov
        camera.updateProjectionMatrix()
      }
    }
  }, [camera, viewerConfig])
  
  return null
}

// Hotspot Component
interface HotspotProps {
  hotspot: PropertyHotspot
  onClick: (hotspot: PropertyHotspot) => void
}

const Hotspot: React.FC<HotspotProps> = ({ hotspot, onClick }) => {
  const meshRef = useRef<THREE.Mesh>(null)
  
  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.01
    }
  })

  return (
    <mesh
      ref={meshRef}
      position={[
        hotspot.position?.x || hotspot.position_x || 0, 
        hotspot.position?.y || hotspot.position_y || 0, 
        hotspot.position?.z || hotspot.position_z || 0
      ]}
      onClick={() => onClick(hotspot)}
    >
      <sphereGeometry args={[0.1, 16, 16]} />
      <meshBasicMaterial color="#ffff00" transparent opacity={0.8} />
    </mesh>
  )
}

// Model Component
interface ModelProps {
  url: string
  viewerConfig: Property3DViewerConfig
  hotspots: PropertyHotspot[]
  onHotspotClick: (hotspot: PropertyHotspot) => void
}

const Model: React.FC<ModelProps> = ({ url, viewerConfig, hotspots, onHotspotClick }) => {
  const modelRef = useRef<THREE.Group>(null)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    if (modelRef.current && viewerConfig) {
      if (viewerConfig.scale !== undefined) {
        modelRef.current.scale.setScalar(viewerConfig.scale)
      }
      
      if (viewerConfig.position) {
        const newPosition = new THREE.Vector3(
          viewerConfig.position[0],
          viewerConfig.position[1],
          viewerConfig.position[2]
        )
        modelRef.current.position.copy(newPosition)
      }
    }
  }, [viewerConfig])

  useEffect(() => {
    console.log('🎨 Model3DViewer - Loading 3D model from URL:', url)
    
    // Check if model file exists before trying to load
    fetch(url, { method: 'HEAD' })
      .then(response => {
        if (!response.ok) {
          console.warn('⚠️ 3D model file not found:', url)
          setLoadError(true)
        } else {
          setLoadError(false)
        }
      })
      .catch(err => {
        console.warn('⚠️ Error checking 3D model:', err)
        setLoadError(true)
      })
  }, [url])

  // If model file doesn't exist, show fallback
  if (loadError) {
    return <FallbackModel modelRef={modelRef} hotspots={hotspots} onHotspotClick={onHotspotClick} />
  }

  return (
    <ErrorBoundary fallback={<FallbackModel modelRef={modelRef} hotspots={hotspots} onHotspotClick={onHotspotClick} />}>
      <RealModel url={url} modelRef={modelRef} hotspots={hotspots} onHotspotClick={onHotspotClick} viewerConfig={viewerConfig} />
    </ErrorBoundary>
  )
}

// Fallback component for error boundary
interface FallbackModelProps {
  modelRef: React.RefObject<THREE.Group>
  hotspots: PropertyHotspot[]
  onHotspotClick: (hotspot: PropertyHotspot) => void
}

const FallbackModel: React.FC<FallbackModelProps> = ({ modelRef, hotspots, onHotspotClick }) => {
  return (
    <group ref={modelRef}>
      {/* Base/Foundation */}
      <mesh position={[0, -0.1, 0]}>
        <boxGeometry args={[3, 0.2, 3]} />
        <meshStandardMaterial color="#606060" />
      </mesh>
      
      {/* Main building body */}
      <mesh position={[0, 0.75, 0]}>
        <boxGeometry args={[2.5, 1.5, 2.5]} />
        <meshStandardMaterial color="#D4AF37" opacity={0.8} transparent />
      </mesh>
      
      {/* Roof */}
      <mesh position={[0, 1.8, 0]}>
        <coneGeometry args={[2, 1.2, 4]} />
        <meshStandardMaterial color="#8B7355" />
      </mesh>
      
      {/* Door */}
      <mesh position={[0, 0.2, 1.26]}>
        <boxGeometry args={[0.5, 1, 0.05]} />
        <meshStandardMaterial color="#654321" />
      </mesh>
      
      {/* Windows */}
      <mesh position={[-0.8, 0.5, 1.26]}>
        <boxGeometry args={[0.4, 0.4, 0.05]} />
        <meshStandardMaterial color="#87CEEB" opacity={0.7} transparent />
      </mesh>
      <mesh position={[0.8, 0.5, 1.26]}>
        <boxGeometry args={[0.4, 0.4, 0.05]} />
        <meshStandardMaterial color="#87CEEB" opacity={0.7} transparent />
      </mesh>

      {hotspots.map((hotspot, index) => (
        <Hotspot
          key={`hotspot-${index}-${hotspot.id}`}
          hotspot={hotspot}
          onClick={onHotspotClick}
        />
      ))}
    </group>
  )
}

// Error Boundary Component for React Three Fiber
class ErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; fallback: React.ReactNode }) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: Error) {
    console.error('❌ 3D Model Error:', error)
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

// Separate component for real model to isolate useGLTF hook
interface RealModelProps {
  url: string
  modelRef: React.RefObject<THREE.Group>
  hotspots: PropertyHotspot[]
  onHotspotClick: (hotspot: PropertyHotspot) => void
  viewerConfig: Property3DViewerConfig
}

const RealModel: React.FC<RealModelProps> = ({ url, modelRef, hotspots, onHotspotClick, viewerConfig }) => {
  const { scene } = useGLTF(url)
  
  useEffect(() => {
    console.log('✅ 3D Model loaded successfully:', url)
    console.log('📦 Scene details:', {
      children: scene.children.length,
      boundingBox: new THREE.Box3().setFromObject(scene),
      scale: scene.scale.toArray()
    })
    
    // Calculate bounding box to center the model
    const box = new THREE.Box3().setFromObject(scene)
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    
    console.log('📏 Model dimensions:', {
      width: size.x.toFixed(2),
      height: size.y.toFixed(2),
      depth: size.z.toFixed(2),
      center: { x: center.x.toFixed(2), y: center.y.toFixed(2), z: center.z.toFixed(2) }
    })
    
    // Apply scale if provided
    if (modelRef.current && viewerConfig?.scale) {
      modelRef.current.scale.setScalar(viewerConfig.scale)
    }
  }, [url, viewerConfig, modelRef, scene])

  return (
    <group ref={modelRef} scale={[0.5, 0.5, 0.5]} position={[0, -2, 0]}>
      <primitive object={scene} />
      {hotspots.map((hotspot, index) => (
        <Hotspot
          key={`hotspot-${index}-${hotspot.id}`}
          hotspot={hotspot}
          onClick={onHotspotClick}
        />
      ))}
    </group>
  )
}

// Loading Component
const Loading = () => (
  <Html center>
    <div className="flex items-center justify-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gold-500"></div>
      <span className="ml-2 text-gray-600">Loading 3D Model...</span>
    </div>
  </Html>
)

// Main Component Interface
export interface Model3DViewerProps {
  model: Property3DModel
  viewerConfig: Property3DViewerConfig
  hotspots?: PropertyHotspot[]
  onHotspotClick?: (hotspot: PropertyHotspot) => void
  className?: string
  property?: Property
}

const Model3DViewer: React.FC<Model3DViewerProps> = ({
  model,
  viewerConfig,
  hotspots = [],
  onHotspotClick = () => {},
  className = '',
  property: _property
}) => {
  const [error] = useState<string | null>(null)

  if (!model?.model_url) {
    return (
      <div className={`flex items-center justify-center h-96 bg-gray-100 rounded-lg ${className}`}>
        <p className="text-gray-500">No 3D model available</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className={`flex items-center justify-center h-96 bg-gray-100 rounded-lg ${className}`}>
        <p className="text-red-500">Error loading 3D model: {error}</p>
      </div>
    )
  }

  return (
    <div className={`h-96 rounded-lg overflow-hidden ${className}`}>
      <Canvas
        style={{ background: '#1a1a1a' }}
        camera={{ 
          position: [6, 4, 6],
          fov: 50 
        }}
        gl={{ antialias: true, alpha: false }}
      >
        <Suspense fallback={<Loading />}>
          <OrbitControls
            enableZoom={true}
            enablePan={true}
            enableRotate={true}
            minDistance={3}
            maxDistance={15}
            autoRotate
            autoRotateSpeed={0.8}
            makeDefault
            dampingFactor={0.1}
            enableDamping
          />
          
          <Model
            url={model.model_url}
            viewerConfig={viewerConfig}
            hotspots={hotspots}
            onHotspotClick={onHotspotClick}
          />
          
          <ambientLight intensity={0.3} />
          <directionalLight position={[10, 10, 5]} intensity={0.6} castShadow />
          <pointLight position={[-5, 3, -5]} intensity={0.4} color="#D4AF37" />
          <spotLight 
            position={[0, 10, 0]} 
            angle={0.3} 
            penumbra={1} 
            intensity={0.5} 
            color="#D4AF37"
          />
          
          <Environment preset="city" />
        </Suspense>
      </Canvas>
    </div>
  )
}

// Utility function for preloading models
export const preloadModel = (url: string) => {
  useGLTF.preload(url)
}

// Re-export useGLTF for convenience
export { useGLTF }

export default Model3DViewer