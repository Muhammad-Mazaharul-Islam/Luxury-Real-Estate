import React, { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { ErrorBoundary } from 'react-error-boundary'

interface SafeCanvasProps {
  children: React.ReactNode
  camera?: {
    position?: [number, number, number]
    fov?: number
  }
  className?: string
  fallback?: React.ReactNode
}

const ErrorFallback: React.FC<{ error: Error }> = ({ error }) => (
  <div className="flex items-center justify-center h-full bg-gray-100 text-gray-600 p-4">
    <div className="text-center">
      <h3 className="text-lg font-semibold mb-2">3D Rendering Error</h3>
      <p className="text-sm">{error.message}</p>
    </div>
  </div>
)

const LoadingFallback: React.FC = () => (
  <div className="flex items-center justify-center h-full bg-gray-50">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gold-500"></div>
  </div>
)

const SafeCanvas: React.FC<SafeCanvasProps> = ({
  children,
  camera = { position: [0, 0, 5], fov: 50 },
  className = '',
  fallback: _fallback = <LoadingFallback />
}) => {
  return (
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <div className={`w-full h-full ${className}`}>
        <Canvas
          camera={camera}
          style={{ background: 'transparent' }}
          gl={{ 
            antialias: true, 
            alpha: true,
            powerPreference: 'high-performance'
          }}
          onCreated={({ gl }) => {
            gl.setPixelRatio(Math.min(window.devicePixelRatio, 2))
          }}
        >
          <Suspense fallback={null}>
            {children}
          </Suspense>
        </Canvas>
      </div>
    </ErrorBoundary>
  )
}

export default SafeCanvas