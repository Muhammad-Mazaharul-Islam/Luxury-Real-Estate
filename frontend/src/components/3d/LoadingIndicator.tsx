import React from 'react'

interface LoadingIndicatorProps {
  message?: string
  className?: string
}

const LoadingIndicator: React.FC<LoadingIndicatorProps> = ({
  message = 'Loading...',
  className = ''
}) => {
  return (
    <div className={`flex flex-col items-center justify-center p-8 ${className}`}>
      <div className="relative">
        <div className="w-12 h-12 border-4 border-gray-200 border-t-gold-500 rounded-full animate-spin"></div>
      </div>
      <p className="mt-4 text-gray-600 text-sm">{message}</p>
    </div>
  )
}

export default LoadingIndicator