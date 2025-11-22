import React from 'react'

interface CanvasErrorBoundaryProps {
  children: React.ReactNode
  fallback?: React.ReactNode
}

interface CanvasErrorBoundaryState {
  hasError: boolean
  error?: Error
}

class CanvasErrorBoundary extends React.Component<CanvasErrorBoundaryProps, CanvasErrorBoundaryState> {
  constructor(props: CanvasErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: Error): CanvasErrorBoundaryState {
    console.error('Canvas Error Boundary caught:', error)
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Canvas error details:', {
      error,
      errorInfo,
      stack: error.stack
    })
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: undefined })
  }

  render() {
    if (this.state.hasError) {
      const customFallback = this.props.fallback

      if (customFallback) {
        return customFallback
      }

      return (
        <div className="flex items-center justify-center h-full bg-gray-900/20 rounded-lg border border-gray-700/50">
          <div className="text-center text-white p-6">
            <div className="w-12 h-12 bg-orange-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
              <span className="text-orange-400 text-xl">⚠️</span>
            </div>
            <h3 className="text-sm font-medium mb-2">3D Scene Unavailable</h3>
            <p className="text-xs text-gray-400 mb-3 max-w-xs">
              The 3D visualization could not be loaded. This might be due to browser compatibility or WebGL issues.
            </p>
            <button 
              onClick={this.handleRetry}
              className="px-4 py-2 bg-luxury-gold text-black text-xs font-medium rounded hover:bg-luxury-gold/80 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

export default CanvasErrorBoundary