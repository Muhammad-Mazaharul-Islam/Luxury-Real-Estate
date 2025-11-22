import React from 'react'
import { motion } from 'framer-motion'
import clsx from 'clsx'

interface LoadingSpinnerProps {
  size?: 'small' | 'medium' | 'large'
  variant?: 'primary' | 'secondary' | 'white'
  className?: string
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ 
  size = 'medium', 
  variant = 'primary',
  className 
}) => {
  const sizeClasses = {
    small: 'w-4 h-4',
    medium: 'w-8 h-8',
    large: 'w-12 h-12',
  }

  const variantClasses = {
    primary: 'border-luxury-gold border-t-transparent',
    secondary: 'border-white/30 border-t-white',
    white: 'border-white/20 border-t-white',
  }

  return (
    <motion.div
      className={clsx(
        'inline-block border-2 rounded-full animate-spin',
        sizeClasses[size],
        variantClasses[variant],
        className
      )}
      animate={{ rotate: 360 }}
      transition={{
        duration: 1,
        repeat: Infinity,
        ease: 'linear',
      }}
    />
  )
}

export default LoadingSpinner