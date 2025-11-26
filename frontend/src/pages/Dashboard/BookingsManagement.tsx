import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  CalendarIcon,
  UserIcon,
  BuildingOfficeIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  FunnelIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline'
import { bookingService } from '@/services/bookingService'
import { formatPrice } from '@/utils/currency'

interface Booking {
  id: number
  booking_number: string
  property_id: number
  property_name: string
  property_location: string
  user_id: number
  user_name: string
  user_email: string
  user_phone: string
  scheduled_date: string
  party_size: number
  status: 'pending' | 'confirmed' | 'paid' | 'completed' | 'canceled'
  total_amount: string
  contact_name: string
  contact_email: string
  contact_phone: string
  special_requests?: string
  created_at: string
}

const BookingsManagement: React.FC = () => {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null)
  const [showDetails, setShowDetails] = useState(false)

  useEffect(() => {
    fetchBookings()
  }, [])

  const fetchBookings = async () => {
    try {
      setLoading(true)
      const response: any = await bookingService.getBookings()
      console.log('📋 Bookings Management - Raw response:', response)
      
      // Handle paginated response from Django REST Framework
      let bookingData: any[] = []
      if (Array.isArray(response)) {
        bookingData = response
      } else if (response.results && Array.isArray(response.results)) {
        bookingData = response.results
      } else if (response.data?.results && Array.isArray(response.data.results)) {
        bookingData = response.data.results
      } else if (response.data && Array.isArray(response.data)) {
        bookingData = response.data
      }
      
      console.log('📋 Bookings Management - Parsed:', bookingData.length, 'bookings')
      setBookings(bookingData)
    } catch (error) {
      console.error('Failed to fetch bookings:', error)
    } finally {
      setLoading(false)
    }
  }

  const confirmBooking = async (bookingId: number) => {
    try {
      console.log('✅ Confirming booking:', bookingId)
      await bookingService.confirmBooking(bookingId.toString())
      // Refresh bookings
      fetchBookings()
      setShowDetails(false)
    } catch (error) {
      console.error('Failed to confirm booking:', error)
      alert('Failed to confirm booking. Please try again.')
    }
  }

  const cancelBooking = async (bookingId: number) => {
    if (!confirm('Are you sure you want to cancel this booking?')) return
    
    try {
      console.log('❌ Canceling booking:', bookingId)
      await bookingService.cancelBooking(bookingId.toString())
      // Refresh bookings
      fetchBookings()
      setShowDetails(false)
    } catch (error) {
      console.error('Failed to cancel booking:', error)
      alert('Failed to cancel booking. Please try again.')
    }
  }

  const completeBooking = async (bookingId: number) => {
    if (!confirm('Mark this booking as completed?')) return
    
    try {
      console.log('✅ Completing booking:', bookingId)
      await bookingService.completeBooking(bookingId.toString())
      // Refresh bookings
      fetchBookings()
      setShowDetails(false)
      alert('Booking marked as completed successfully!')
    } catch (error: any) {
      console.error('Failed to complete booking:', error)
      alert(`Failed to complete booking: ${error.response?.data?.error || error.message || 'Unknown error'}`)
    }
  }

  const getStatusColor = (status: string) => {
    const colors = {
      pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
      confirmed: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      paid: 'bg-green-500/20 text-green-400 border-green-500/30',
      completed: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
      canceled: 'bg-red-500/20 text-red-400 border-red-500/30'
    }
    return colors[status as keyof typeof colors] || colors.pending
  }

  const filteredBookings = bookings.filter(booking => {
    const matchesSearch = 
      booking.booking_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.property_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.contact_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.contact_email?.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesStatus = statusFilter === 'all' || booking.status === statusFilter
    
    return matchesSearch && matchesStatus
  })

  const stats = {
    total: bookings.length,
    pending: bookings.filter(b => b.status === 'pending').length,
    confirmed: bookings.filter(b => b.status === 'confirmed').length,
    completed: bookings.filter(b => b.status === 'completed').length
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gradient-gold">Booking Management</h1>
          <p className="text-gray-400 mt-2">View and manage all property bookings</p>
        </div>
        <button
          onClick={fetchBookings}
          disabled={loading}
          className="px-4 py-2 bg-luxury-gold/20 hover:bg-luxury-gold/30 border border-luxury-gold/30 rounded-lg text-white transition-all"
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-effect rounded-xl p-4 border border-white/10"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Total Bookings</p>
              <p className="text-2xl font-bold text-white mt-1">{stats.total}</p>
            </div>
            <CalendarIcon className="w-10 h-10 text-luxury-gold opacity-50" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-effect rounded-xl p-4 border border-white/10"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Pending</p>
              <p className="text-2xl font-bold text-yellow-400 mt-1">{stats.pending}</p>
            </div>
            <ClockIcon className="w-10 h-10 text-yellow-400 opacity-50" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-effect rounded-xl p-4 border border-white/10"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Confirmed</p>
              <p className="text-2xl font-bold text-blue-400 mt-1">{stats.confirmed}</p>
            </div>
            <CheckCircleIcon className="w-10 h-10 text-blue-400 opacity-50" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-effect rounded-xl p-4 border border-white/10"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Completed</p>
              <p className="text-2xl font-bold text-green-400 mt-1">{stats.completed}</p>
            </div>
            <CheckCircleIcon className="w-10 h-10 text-green-400 opacity-50" />
          </div>
        </motion.div>
      </div>

      {/* Filters */}
      <div className="glass-effect rounded-xl p-4 border border-white/10">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <MagnifyingGlassIcon className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by booking #, property, user, or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-luxury-gold"
            />
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2">
            <FunnelIcon className="w-5 h-5 text-gray-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-luxury-gold"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="paid">Paid</option>
              <option value="completed">Completed</option>
              <option value="canceled">Canceled</option>
            </select>
          </div>
        </div>
      </div>

      {/* Bookings Table */}
      <div className="glass-effect rounded-xl border border-white/10 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-luxury-gold"></div>
            <p className="text-gray-400 mt-4">Loading bookings...</p>
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <CalendarIcon className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p>No bookings found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-white/5 border-b border-white/10">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-300 uppercase">Booking #</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-300 uppercase">Property</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-300 uppercase">Customer</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-300 uppercase">Date</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-300 uppercase">Amount</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-300 uppercase">Status</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-300 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filteredBookings.map((booking) => (
                  <tr key={booking.id} className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4 text-sm font-mono text-luxury-gold">
                      {booking.booking_number}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <BuildingOfficeIcon className="w-5 h-5 text-luxury-gold" />
                        <div>
                          <p className="text-white font-medium">{booking.property_name || `Property #${booking.property_id}`}</p>
                          <p className="text-xs text-gray-400">{booking.property_location || 'N/A'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <UserIcon className="w-5 h-5 text-gray-400" />
                        <div>
                          <p className="text-white">{booking.contact_name}</p>
                          <p className="text-xs text-gray-400">{booking.contact_email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-white">
                      {new Date(booking.scheduled_date).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </td>
                    <td className="px-6 py-4 text-white font-semibold">
                      {formatPrice(parseFloat(booking.total_amount))}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(booking.status)}`}>
                        {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => {
                          setSelectedBooking(booking)
                          setShowDetails(true)
                        }}
                        className="text-luxury-gold hover:text-luxury-gold/80 font-medium text-sm"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Booking Details Modal */}
      {showDetails && selectedBooking && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-effect rounded-2xl border border-white/20 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
          >
            {/* Modal Header */}
            <div className="p-6 border-b border-white/10">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-bold text-white">Booking Details</h3>
                  <p className="text-luxury-gold font-mono text-sm mt-1">{selectedBooking.booking_number}</p>
                </div>
                <button
                  onClick={() => setShowDetails(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <XCircleIcon className="w-6 h-6" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              {/* Property Info */}
              <div>
                <h4 className="text-sm font-semibold text-gray-400 uppercase mb-3">Property</h4>
                <div className="glass-effect rounded-lg p-4 border border-white/10">
                  <div className="flex items-center gap-3">
                    <BuildingOfficeIcon className="w-8 h-8 text-luxury-gold" />
                    <div>
                      <p className="text-white font-semibold">{selectedBooking.property_name || `Property #${selectedBooking.property_id}`}</p>
                      <p className="text-gray-400 text-sm">{selectedBooking.property_location || 'N/A'}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Customer Info */}
              <div>
                <h4 className="text-sm font-semibold text-gray-400 uppercase mb-3">Customer Information</h4>
                <div className="glass-effect rounded-lg p-4 border border-white/10 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Name:</span>
                    <span className="text-white">{selectedBooking.contact_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Email:</span>
                    <span className="text-white">{selectedBooking.contact_email}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Phone:</span>
                    <span className="text-white">{selectedBooking.contact_phone || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Party Size:</span>
                    <span className="text-white">{selectedBooking.party_size} people</span>
                  </div>
                </div>
              </div>

              {/* Booking Details */}
              <div>
                <h4 className="text-sm font-semibold text-gray-400 uppercase mb-3">Booking Details</h4>
                <div className="glass-effect rounded-lg p-4 border border-white/10 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Scheduled Date:</span>
                    <span className="text-white">{new Date(selectedBooking.scheduled_date).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Amount:</span>
                    <span className="text-luxury-gold font-bold">{formatPrice(parseFloat(selectedBooking.total_amount))}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Status:</span>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(selectedBooking.status)}`}>
                      {selectedBooking.status.charAt(0).toUpperCase() + selectedBooking.status.slice(1)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Booked On:</span>
                    <span className="text-white">{new Date(selectedBooking.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>

              {/* Special Requests */}
              {selectedBooking.special_requests && (
                <div>
                  <h4 className="text-sm font-semibold text-gray-400 uppercase mb-3">Special Requests</h4>
                  <div className="glass-effect rounded-lg p-4 border border-white/10">
                    <p className="text-white">{selectedBooking.special_requests}</p>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div>
                <h4 className="text-sm font-semibold text-gray-400 uppercase mb-3">Actions</h4>
                <div className="flex flex-wrap gap-3">
                  {selectedBooking.status === 'pending' && (
                    <button
                      onClick={() => confirmBooking(selectedBooking.id)}
                      className="px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/30 text-blue-400 rounded-lg transition-all flex items-center gap-2"
                    >
                      <CheckCircleIcon className="w-5 h-5" />
                      Confirm Booking
                    </button>
                  )}
                  {(selectedBooking.status === 'confirmed' || selectedBooking.status === 'paid') && (
                    <button
                      onClick={() => completeBooking(selectedBooking.id)}
                      className="px-4 py-2 bg-green-500/20 hover:bg-green-500/30 border border-green-500/30 text-green-400 rounded-lg transition-all flex items-center gap-2"
                    >
                      <CheckCircleIcon className="w-5 h-5" />
                      Mark Complete
                    </button>
                  )}
                  {selectedBooking.status !== 'canceled' && selectedBooking.status !== 'completed' && (
                    <button
                      onClick={() => cancelBooking(selectedBooking.id)}
                      className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-400 rounded-lg transition-all flex items-center gap-2"
                    >
                      <XCircleIcon className="w-5 h-5" />
                      Cancel Booking
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}

export default BookingsManagement
