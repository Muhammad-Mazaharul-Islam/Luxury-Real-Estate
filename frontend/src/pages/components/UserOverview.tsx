import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useSelector } from 'react-redux'
import { formatPrice } from '../../utils/currency'
import { 
  CalendarIcon,
  CreditCardIcon,
  BuildingOfficeIcon,
  HeartIcon,
  UserCircleIcon,
  BellIcon
} from '@heroicons/react/24/outline'
import { RootState } from '@/store'
import { bookingService } from '@/services/bookingService'
import { propertyService } from '@/services/propertyService'
import { getUserFirstName } from '@/utils/userHelpers'
import { eventBus, EVENTS } from '@/utils/events'

const UserOverview: React.FC = () => {
  const { user } = useSelector((state: RootState) => state.auth)
  const [loading, setLoading] = useState(true)
  const [userStats, setUserStats] = useState({
    activeBookings: 0,
    completedBookings: 0,
    favoriteProperties: 0,
    totalSpent: 0,
  })
  const [recentBookings, setRecentBookings] = useState<any[]>([])
  const [favoriteProperties, setFavoriteProperties] = useState<any[]>([])

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true)
        
        // Fetch user bookings
        const bookingsResponse = await bookingService.getBookings()
        // Handle direct array response from Django ViewSet
        const bookings = Array.isArray(bookingsResponse) 
          ? bookingsResponse 
          : (bookingsResponse.data?.results || bookingsResponse.data || [])
        
        // Calculate stats from real data
        const activeCount = bookings.filter((b: any) => 
          b.status === 'pending' || b.status === 'confirmed'
        ).length
        
        const completedCount = bookings.filter((b: any) => 
          b.status === 'paid' || b.status === 'completed'
        ).length
        
        const totalSpent = bookings
          .filter((b: any) => b.status === 'paid' || b.status === 'completed')
          .reduce((sum: number, b: any) => sum + parseFloat(b.total_amount || 0), 0)
        
        setUserStats({
          activeBookings: activeCount,
          completedBookings: completedCount,
          favoriteProperties: 0, // Will implement favorites later
          totalSpent: totalSpent,
        })
        
        // Get recent bookings (last 5)
        const recent = bookings.slice(0, 5).map((booking: any) => ({
          id: booking.id,
          property: booking.property_name || `Property #${booking.property_id}`,
          date: booking.scheduled_date || booking.created_at,
          status: booking.status,
          amount: parseFloat(booking.total_amount || 0),
        }))
        
        setRecentBookings(recent)
        
      } catch (error) {
        console.error('Error fetching dashboard data:', error)
      } finally {
        setLoading(false)
      }
    }
    
    if (user) {
      fetchDashboardData()
    }
    
    // Listen for booking events to refresh data
    const unsubscribeCreated = eventBus.on(EVENTS.BOOKING_CREATED, () => {
      console.log('📢 UserOverview: Booking created, refreshing data...')
      if (user) fetchDashboardData()
    })
    
    const unsubscribeUpdated = eventBus.on(EVENTS.BOOKING_UPDATED, () => {
      console.log('📢 UserOverview: Booking updated, refreshing data...')
      if (user) fetchDashboardData()
    })
    
    const unsubscribeCancelled = eventBus.on(EVENTS.BOOKING_CANCELLED, () => {
      console.log('📢 UserOverview: Booking cancelled, refreshing data...')
      if (user) fetchDashboardData()
    })
    
    // Cleanup event listeners
    return () => {
      unsubscribeCreated()
      unsubscribeUpdated()
      unsubscribeCancelled()
    }
  }, [user])

  const StatCard = ({ title, value, icon: Icon, format = '' }: any) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-effect rounded-xl p-6 border border-white/10"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-400">{title}</p>
          <p className="text-2xl font-bold text-white mt-2">
            {format === 'currency' ? formatPrice(value) : value.toLocaleString()}
          </p>
        </div>
        <div className="w-12 h-12 bg-luxury-gold/20 rounded-lg flex items-center justify-center">
          <Icon className="w-6 h-6 text-luxury-gold" />
        </div>
      </div>
    </motion.div>
  )

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return 'bg-green-500/20 text-green-400'
      case 'pending': return 'bg-yellow-500/20 text-yellow-400'
      case 'completed': return 'bg-blue-500/20 text-blue-400'
      default: return 'bg-gray-500/20 text-gray-400'
    }
  }

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gradient-gold">
            Welcome back, {getUserFirstName(user)}!
          </h1>
          <p className="text-gray-400 mt-2">Here's your luxury real estate dashboard overview.</p>
        </div>
        <div className="flex items-center space-x-4">
          <button className="relative p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors">
            <BellIcon className="w-6 h-6" />
            <span className="absolute top-0 right-0 block w-3 h-3 bg-luxury-gold rounded-full"></span>
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="glass-effect rounded-xl p-6 border border-white/10 animate-pulse">
              <div className="h-20 bg-white/5 rounded"></div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Active Bookings"
            value={userStats.activeBookings}
            icon={CalendarIcon}
          />
          <StatCard
            title="Completed Bookings"
            value={userStats.completedBookings}
            icon={CalendarIcon}
          />
          <StatCard
            title="Favorite Properties"
            value={userStats.favoriteProperties}
            icon={HeartIcon}
          />
          <StatCard
            title="Total Spent"
            value={userStats.totalSpent}
            icon={CreditCardIcon}
            format="currency"
          />
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Bookings */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-effect rounded-xl p-6 border border-white/10"
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-white">Recent Bookings</h3>
            <button className="text-luxury-gold hover:text-luxury-gold/80 text-sm font-medium">
              View All
            </button>
          </div>
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="p-4 bg-white/5 rounded-lg animate-pulse">
                  <div className="h-4 bg-white/10 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-white/10 rounded w-1/2 mb-2"></div>
                  <div className="h-6 bg-white/10 rounded w-24"></div>
                </div>
              ))}
            </div>
          ) : recentBookings.length > 0 ? (
            <div className="space-y-4">
              {recentBookings.map((booking) => (
                <div key={booking.id} className="p-4 bg-white/5 rounded-lg">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h4 className="font-medium text-white">{booking.property}</h4>
                      <p className="text-sm text-gray-400 mt-1">
                        Booking Date: {new Date(booking.date).toLocaleDateString()}
                      </p>
                      <div className="flex items-center mt-2">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(booking.status)}`}>
                          {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-white">{formatPrice(booking.amount)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400">
              <CalendarIcon className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No bookings yet</p>
              <p className="text-sm mt-1">Book a property to see your bookings here</p>
            </div>
          )}
        </motion.div>

        {/* Favorite Properties */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-effect rounded-xl p-6 border border-white/10"
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-white">Favorite Properties</h3>
            <button className="text-luxury-gold hover:text-luxury-gold/80 text-sm font-medium">
              View All
            </button>
          </div>
          {loading ? (
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <div key={i} className="flex items-center p-4 bg-white/5 rounded-lg animate-pulse">
                  <div className="w-16 h-16 bg-white/10 rounded-lg mr-4"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-white/10 rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-white/10 rounded w-1/2 mb-2"></div>
                    <div className="h-4 bg-white/10 rounded w-1/3"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : favoriteProperties.length > 0 ? (
            <div className="space-y-4">
              {favoriteProperties.map((property) => (
                <div key={property.id} className="flex items-center p-4 bg-white/5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer">
                  <div className="w-16 h-16 bg-gradient-to-br from-luxury-gold/20 to-amber-400/20 rounded-lg flex items-center justify-center mr-4">
                    <BuildingOfficeIcon className="w-8 h-8 text-luxury-gold" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium text-white">{property.name}</h4>
                    <p className="text-sm text-gray-400">{property.location}</p>
                    <p className="text-sm font-semibold text-luxury-gold">
                      {formatPrice(property.price, { compact: true })}
                    </p>
                  </div>
                  <HeartIcon className="w-5 h-5 text-red-400 fill-current" />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400">
              <HeartIcon className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No favorite properties yet</p>
              <p className="text-sm mt-1">Add properties to favorites to see them here</p>
            </div>
          )}
        </motion.div>
      </div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="glass-effect rounded-xl p-6 border border-white/10"
      >
        <h3 className="text-xl font-semibold text-white mb-6">Quick Actions</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button className="flex flex-col items-center p-6 bg-luxury-gold/20 hover:bg-luxury-gold/30 rounded-lg transition-colors group">
            <BuildingOfficeIcon className="w-8 h-8 text-luxury-gold mb-3 group-hover:scale-110 transition-transform" />
            <span className="text-sm font-medium text-white">Browse Properties</span>
          </button>
          <button className="flex flex-col items-center p-6 bg-blue-500/20 hover:bg-blue-500/30 rounded-lg transition-colors group">
            <CalendarIcon className="w-8 h-8 text-blue-400 mb-3 group-hover:scale-110 transition-transform" />
            <span className="text-sm font-medium text-white">Schedule Visit</span>
          </button>
          <button className="flex flex-col items-center p-6 bg-green-500/20 hover:bg-green-500/30 rounded-lg transition-colors group">
            <CreditCardIcon className="w-8 h-8 text-green-400 mb-3 group-hover:scale-110 transition-transform" />
            <span className="text-sm font-medium text-white">Payment History</span>
          </button>
          <button className="flex flex-col items-center p-6 bg-purple-500/20 hover:bg-purple-500/30 rounded-lg transition-colors group">
            <UserCircleIcon className="w-8 h-8 text-purple-400 mb-3 group-hover:scale-110 transition-transform" />
            <span className="text-sm font-medium text-white">Update Profile</span>
          </button>
        </div>
      </motion.div>

      {/* Account Status */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="glass-effect rounded-xl p-6 border border-white/10"
      >
        <h3 className="text-xl font-semibold text-white mb-4">Account Status</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-3 bg-green-500/20 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            </div>
            <p className="text-green-400 font-medium">Verified Account</p>
            <p className="text-gray-400 text-sm">Email verified</p>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-3 bg-luxury-gold/20 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-luxury-gold" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            </div>
            <p className="text-luxury-gold font-medium">Premium Member</p>
            <p className="text-gray-400 text-sm">Gold tier benefits</p>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-3 bg-blue-500/20 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <p className="text-blue-400 font-medium">Active Support</p>
            <p className="text-gray-400 text-sm">24/7 assistance</p>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

export default UserOverview