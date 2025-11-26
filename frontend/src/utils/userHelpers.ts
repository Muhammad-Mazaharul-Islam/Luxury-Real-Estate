import { User } from '@/types/api'

/**
 * Get the display name for a user
 * Handles both Django backend format (first_name, last_name) and frontend format (name)
 */
export const getUserDisplayName = (user: User | null | undefined): string => {
  if (!user) return 'User'
  
  // Try computed name field first
  if (user.name) return user.name
  
  // Try combining first_name and last_name
  const fullName = `${user.first_name || ''} ${user.last_name || ''}`.trim()
  if (fullName) return fullName
  
  // Fallback to username
  return user.username || 'User'
}

/**
 * Get the first name or first part of display name
 */
export const getUserFirstName = (user: User | null | undefined): string => {
  if (!user) return 'User'
  
  // Try first_name field
  if (user.first_name) return user.first_name
  
  // Try splitting name field
  if (user.name) return user.name.split(' ')[0]
  
  // Fallback to username
  return user.username || 'User'
}

/**
 * Get user initials for avatar display
 */
export const getUserInitials = (user: User | null | undefined): string => {
  if (!user) return 'U'
  
  // Try first_name and last_name
  if (user.first_name && user.last_name) {
    return `${user.first_name[0]}${user.last_name[0]}`.toUpperCase()
  }
  
  // Try name field
  if (user.name) {
    const parts = user.name.split(' ')
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    }
    return user.name[0].toUpperCase()
  }
  
  // Fallback to username
  return (user.username?.[0] || 'U').toUpperCase()
}

/**
 * Get phone number in consistent format
 */
export const getUserPhone = (user: User | null | undefined): string => {
  if (!user) return ''
  return user.phone || user.phone_number || ''
}

/**
 * Transform Django user data to frontend format
 * This ensures all computed fields are present
 */
export const transformUserData = (user: User): User => {
  return {
    ...user,
    name: user.name || `${user.first_name} ${user.last_name}`.trim() || user.username,
    phone: user.phone || user.phone_number || '',
  }
}
