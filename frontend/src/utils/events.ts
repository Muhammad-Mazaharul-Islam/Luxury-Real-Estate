/**
 * Global event system for real-time updates across components
 * Allows components to emit and listen to custom events
 */

type EventCallback = (data?: any) => void

class EventBus {
  private events: Map<string, EventCallback[]> = new Map()

  /**
   * Subscribe to an event
   */
  on(event: string, callback: EventCallback): () => void {
    if (!this.events.has(event)) {
      this.events.set(event, [])
    }
    
    this.events.get(event)!.push(callback)
    
    // Return unsubscribe function
    return () => this.off(event, callback)
  }

  /**
   * Unsubscribe from an event
   */
  off(event: string, callback: EventCallback): void {
    const callbacks = this.events.get(event)
    if (callbacks) {
      const index = callbacks.indexOf(callback)
      if (index > -1) {
        callbacks.splice(index, 1)
      }
    }
  }

  /**
   * Emit an event
   */
  emit(event: string, data?: any): void {
    const callbacks = this.events.get(event)
    if (callbacks) {
      callbacks.forEach(callback => {
        try {
          callback(data)
        } catch (error) {
          console.error(`Error in event callback for "${event}":`, error)
        }
      })
    }
  }

  /**
   * Remove all listeners for an event
   */
  removeAllListeners(event: string): void {
    this.events.delete(event)
  }

  /**
   * Clear all events
   */
  clear(): void {
    this.events.clear()
  }
}

// Create singleton instance
export const eventBus = new EventBus()

// Event names for type safety
export const EVENTS = {
  // Booking events
  BOOKING_CREATED: 'booking:created',
  BOOKING_UPDATED: 'booking:updated',
  BOOKING_CANCELLED: 'booking:cancelled',
  BOOKING_CONFIRMED: 'booking:confirmed',
  
  // Property events
  PROPERTY_CREATED: 'property:created',
  PROPERTY_UPDATED: 'property:updated',
  PROPERTY_DELETED: 'property:deleted',
  PROPERTY_FAVORITED: 'property:favorited',
  PROPERTY_UNFAVORITED: 'property:unfavorited',
  
  // Payment events
  PAYMENT_CREATED: 'payment:created',
  PAYMENT_COMPLETED: 'payment:completed',
  
  // User events
  USER_UPDATED: 'user:updated',
  USER_PROFILE_UPDATED: 'user:profile_updated',
  
  // Auth events
  AUTH_LOGIN: 'auth:login',
  AUTH_LOGOUT: 'auth:logout',
  AUTH_TOKEN_REFRESHED: 'auth:token_refreshed',
} as const

export type EventName = typeof EVENTS[keyof typeof EVENTS]

// Helper hook for React components
export const useEvent = (event: EventName, callback: EventCallback) => {
  const callbackRef = React.useRef(callback)
  
  // Update callback ref when it changes
  React.useEffect(() => {
    callbackRef.current = callback
  }, [callback])
  
  React.useEffect(() => {
    const handler = (data?: any) => callbackRef.current(data)
    const unsubscribe = eventBus.on(event, handler)
    return unsubscribe
  }, [event])
}

// Import React for useEvent hook
import React from 'react'
