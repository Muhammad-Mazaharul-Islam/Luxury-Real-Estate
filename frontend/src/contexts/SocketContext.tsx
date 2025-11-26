import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import io, { Socket } from 'socket.io-client'

// Socket context types
export interface SocketContextType {
  socket: Socket | null
  isConnected: boolean
  joinRoom: (roomId: string) => void
  leaveRoom: (roomId: string) => void
  sendMessage: (event: string, data: any) => void
}

// Create context
const SocketContext = createContext<SocketContextType | undefined>(undefined)

// Hook to use socket context
export const useSocket = (): SocketContextType => {
  const context = useContext(SocketContext)
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider')
  }
  return context
}

// Socket provider component
interface SocketProviderProps {
  children: ReactNode
}

export const SocketProvider = ({ children }: SocketProviderProps) => {
  const [socket, setSocket] = useState<Socket | null>(null)
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    // Temporarily disable socket connection until backend WebSocket is configured
    console.log('Socket connection disabled - WebSocket server not configured in Laravel backend')
    return
    
    // Only initialize socket connection if backend URL is available
    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:8000'
    
    // Skip connection if using default localhost URL in development
    const isDevelopment = import.meta.env.DEV
    const isDefaultUrl = socketUrl === 'http://localhost:8000'
    
    if (isDevelopment && isDefaultUrl) {
      console.log('Socket connection disabled - backend not running on localhost:8000')
      return
    }
    
    // Initialize socket connection with better error handling
    const socketInstance = io(socketUrl, {
      transports: ['polling'], // Use polling first to avoid WebSocket issues
      autoConnect: true,
      timeout: 5000,
      reconnection: true,
      reconnectionAttempts: 2,
      reconnectionDelay: 3000,
      reconnectionDelayMax: 10000,
    })

    // Connection event handlers
    socketInstance.on('connect', () => {
      console.log('Socket connected:', socketInstance.id)
      setIsConnected(true)
    })

    socketInstance.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason)
      setIsConnected(false)
    })

    socketInstance.on('connect_error', () => {
      if (socketInstance.disconnected) {
        console.info('Backend unavailable - continuing without real-time features')
      }
      setIsConnected(false)
    })

    socketInstance.on('reconnect_failed', () => {
      console.warn('Socket reconnection failed - continuing without real-time features')
      setIsConnected(false)
    })

    setSocket(socketInstance)

    // Cleanup on unmount
    return () => {
      socketInstance.disconnect()
    }
  }, [])

  // Join a room
  const joinRoom = (roomId: string) => {
    if (socket && isConnected) {
      socket.emit('join_room', roomId)
    }
  }

  // Leave a room
  const leaveRoom = (roomId: string) => {
    if (socket && isConnected) {
      socket.emit('leave_room', roomId)
    }
  }

  // Send a message
  const sendMessage = (event: string, data: any) => {
    if (socket && isConnected) {
      socket.emit(event, data)
    }
  }

  const contextValue: SocketContextType = {
    socket,
    isConnected,
    joinRoom,
    leaveRoom,
    sendMessage,
  }

  return (
    <SocketContext.Provider value={contextValue}>
      {children}
    </SocketContext.Provider>
  )
}

export default SocketProvider