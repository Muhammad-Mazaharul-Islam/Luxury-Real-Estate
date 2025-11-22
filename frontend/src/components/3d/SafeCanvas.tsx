import React, { Suspense, useEffect, useState, useRef } from 'react'
import { Canvas, CanvasProps } from '@react-three/fiber'
import { ErrorBoundary } from 'react-error-boundary'

interface SafeCanvasProps extends CanvasProps {
  fallback?: React.ReactNode
  children: React.ReactNode
}

function CanvasErrorFallback({ error, resetErrorBoundary }: { error: Error; resetErrorBoundary: () => void }) {
  console.warn('Canvas Error Boundary triggered:', error)
  
  return (
    <div className="flex items-center justify-center h-full bg-gray-900/50 rounded-lg">
      <div className="text-white text-center">
        <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
          <span className="text-red-400 text-xl">⚠</span>
        </div>
        <p className="text-sm mb-2">3D Scene Error</p>
        <button 
          onClick={resetErrorBoundary}
          className="px-4 py-2 bg-luxury-gold text-luxury-black rounded-lg hover:bg-opacity-90 transition-colors text-sm"
        >
          Retry Scene
        </button>
      </div>
    </div>
  )
}

const SafeCanvas: React.FC<SafeCanvasProps> = ({ 
  fallback, 
  children, 
  onCreated,
  gl = {},
  ...props 
}) => {
  const [isClient, setIsClient] = useState(false)
  const [hasError, setHasError] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const cleanupRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    setIsClient(true)
    
    // Cleanup function to prevent multiple Three.js instances
    const cleanup = () => {
      if (typeof window !== 'undefined' && (window as any).__THREE_INSTANCES) {
        (window as any).__THREE_INSTANCES.forEach((instance: any) => {
          if (instance?.dispose) instance.dispose()
        })
        delete (window as any).__THREE_INSTANCES
      }
    }
    
    cleanupRef.current = cleanup
    return cleanup
  }, [])

  const handleCanvasCreated = (state: any) => {
    try {
      if (state?.gl?.domElement) {
        canvasRef.current = state.gl.domElement
        const canvas = state.gl.domElement
        
        // Track this instance to prevent conflicts
        if (typeof window !== 'undefined') {
          if (!(window as any).__THREE_INSTANCES) {
            (window as any).__THREE_INSTANCES = []
          }
          (window as any).__THREE_INSTANCES.push(state.gl)
        }
        
        if (canvas && canvas.isConnected && typeof canvas.addEventListener === 'function') {
          canvas.style.outline = 'none'
          canvas.style.touchAction = 'manipulation'
          
          // Add WebGL context handlers
          const handleContextLost = (event: Event) => {
            console.warn('WebGL context lost, preventing default behavior')
            event.preventDefault()
          }
          
          const handleContextRestored = () => {
            console.log('WebGL context restored')
            setHasError(false)
          }
          
          canvas.addEventListener('webglcontextlost', handleContextLost, false)
          canvas.addEventListener('webglcontextrestored', handleContextRestored, false)
          
          console.log('✅ SafeCanvas initialized successfully')
          
          if (onCreated) {
            onCreated(state)
          }
        } else {
          console.warn('⚠️ Canvas DOM element not properly connected')
        }
      }
    } catch (error) {
      console.error('Canvas creation error:', error)
      setHasError(true)
    }
  }

  const enhancedGlSettings = {
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: false,
    powerPreference: "high-performance" as const,
    failIfMajorPerformanceCaveat: false,
    stencil: false,
    depth: true,
    ...gl
  }

  const defaultFallback = (
    <div className="flex items-center justify-center h-full bg-gray-900/50 rounded-lg">
      <div className="text-white text-center">
        <div className="w-8 h-8 border-2 border-luxury-gold border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
        <p>Loading 3D Scene...</p>
      </div>
    </div>
  )

  if (!isClient) {
    return fallback || defaultFallback
  }

  if (hasError) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-900/50 rounded-lg">
        <div className="text-white text-center">
          <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-2">
            <span className="text-red-400 text-xl">⚠</span>
          </div>
          <p className="text-sm">3D Scene Error</p>
          <button 
            onClick={() => setHasError(false)}
            className="mt-2 px-3 py-1 bg-luxury-gold text-black text-xs rounded hover:bg-luxury-gold/80 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <ErrorBoundary FallbackComponent={CanvasErrorFallback} onReset={() => setHasError(false)}>
      <Suspense fallback={fallback || defaultFallback}>
        <Canvas
          {...props}
          gl={enhancedGlSettings}
          dpr={Math.min(window.devicePixelRatio || 1, 2)}
          onCreated={handleCanvasCreated}
          onError={(error) => {
            console.error('Canvas error:', error)
            setHasError(true)
          }}
        >
          {children}
        </Canvas>
      </Suspense>
    </ErrorBoundary>
  )
}

export default SafeCanvas