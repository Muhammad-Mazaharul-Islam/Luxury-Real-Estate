import React from 'react'
import { Navigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { RootState } from '@/store'

interface RoleGuardProps {
  children: React.ReactNode
  roles: ('admin' | 'user' | 'agent')[]
  redirectTo?: string
  fallback?: React.ReactNode
}

const RoleGuard: React.FC<RoleGuardProps> = ({ 
  children, 
  roles, 
  redirectTo = '/dashboard', 
  fallback 
}) => {
  const { user, isAuthenticated } = useSelector((state: RootState) => state.auth)
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  // Check if user has required role
  const userRole = user?.profile?.role || user?.role || 'user'
  const hasAccess = roles.includes(userRole as any)
  
  if (!hasAccess) {
    if (fallback) {
      return <>{fallback}</>
    }
    return <Navigate to={redirectTo} replace />
  }

  return <>{children}</>
}

export default RoleGuard