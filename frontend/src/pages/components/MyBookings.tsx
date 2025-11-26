import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  CalendarIcon,
  MapPinIcon,
  ClockIcon,
  XMarkIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  BuildingOfficeIcon,
  PhoneIcon,
  EnvelopeIcon
} from '@heroicons/react/24/outline'
import { bookingService } from '@/services/bookingService'
import { formatPrice } from '@/utils/currency'
import { eventBus, EVENTS } from '@/utils/events'

interface Booking {
  id: number
  property_id: number
  property_name: string
  property_location: string
  scheduled_date: string
  scheduled_time?: string
  party_size: number
  total_amount: number | string
  status: string
  booking_number: string
  user_name: string
  user_email: string
  user_phone: string
  contact_name: string
  contact_email: string
  contact_phone: string
  special_requests?: string
  created_at: string
}

const MyBookings: React.FC = () => {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [paymentBooking, setPaymentBooking] = useState<Booking | null>(null)
  const [paymentMethod, setPaymentMethod] = useState('bkash')
  const [bkashNumber, setBkashNumber] = useState('')
  const [processingPayment, setProcessingPayment] = useState(false)

  useEffect(() => {
    fetchBookings()
    
    // Listen for booking events to refresh list
    const unsubscribeCreated = eventBus.on(EVENTS.BOOKING_CREATED, () => {
      console.log('📢 MyBookings: Booking created, refreshing list...')
      fetchBookings()
    })
    
    const unsubscribeUpdated = eventBus.on(EVENTS.BOOKING_UPDATED, () => {
      console.log('📢 MyBookings: Booking updated, refreshing list...')
      fetchBookings()
    })
    
    const unsubscribeCancelled = eventBus.on(EVENTS.BOOKING_CANCELLED, () => {
      console.log('📢 MyBookings: Booking cancelled, refreshing list...')
      fetchBookings()
    })
    
    // Cleanup
    return () => {
      unsubscribeCreated()
      unsubscribeUpdated()
      unsubscribeCancelled()
    }
  }, [])

  const fetchBookings = async () => {
    try {
      setLoading(true)
      console.log('📡 Fetching bookings...')
      
      const response: any = await bookingService.getBookings()
      console.log('📥 Raw response:', response)
      console.log('📥 Response constructor:', response?.constructor?.name)
      console.log('📥 Is Array?:', Array.isArray(response))
      
      // Django ViewSet + apiService returns response.data which IS the array
      // So response here should already be the array
      let bookingData: any[] = []
      
      if (Array.isArray(response)) {
        // Direct array from Django
        bookingData = response
        console.log('✅ Using direct array response')
      } else if (response && typeof response === 'object') {
        // Check for various wrapping patterns
        if (response.data && Array.isArray(response.data)) {
          bookingData = response.data
          console.log('✅ Using response.data array')
        } else if (response.results && Array.isArray(response.results)) {
          bookingData = response.results
          console.log('✅ Using response.results array')
        } else if (response.data && response.data.results && Array.isArray(response.data.results)) {
          bookingData = response.data.results
          console.log('✅ Using response.data.results array')
        } else {
          console.error('❌ Unknown response format:', Object.keys(response))
        }
      }
      
      console.log('✅ Bookings loaded:', bookingData.length)
      if (bookingData.length > 0) {
        console.log('✅ First booking:', bookingData[0])
      }
      setBookings(bookingData)
    } catch (error: any) {
      console.error('❌ Failed to fetch bookings:', error)
      console.error('❌ Error details:', error.response?.data)
    } finally {
      setLoading(false)
    }
  }

  const handleCancelBooking = async (id: number) => {
    if (!confirm('Are you sure you want to cancel this booking?')) return
    
    try {
      await bookingService.cancelBooking(id.toString(), 'User requested cancellation')
      
      // Emit event for other components
      eventBus.emit(EVENTS.BOOKING_CANCELLED, { id })
      
      // Refresh list
      fetchBookings()
      setSelectedBooking(null)
    } catch (error) {
      console.error('Failed to cancel booking:', error)
      alert('Failed to cancel booking. Please try again.')
    }
  }

  const handlePayment = (booking: Booking) => {
    setPaymentBooking(booking)
    setShowPaymentModal(true)
    setBkashNumber('')
  }

  const processPayment = async () => {
    if (!paymentBooking) return
    
    // Validate bKash number
    if (paymentMethod === 'bkash') {
      if (!bkashNumber || bkashNumber.length !== 11) {
        alert('Please enter a valid 11-digit bKash number')
        return
      }
    }
    
    setProcessingPayment(true)
    
    try {
      console.log(`💳 Processing ${paymentMethod} payment for booking ${paymentBooking.id}...`)
      console.log(`📱 bKash Number: ${bkashNumber}`)
      
      // Call the payment endpoint
      await bookingService.completePayment(paymentBooking.id.toString(), {
        payment_method: paymentMethod,
        bkash_number: bkashNumber
      })
      
      // Emit event
      eventBus.emit(EVENTS.PAYMENT_COMPLETED, { id: paymentBooking.id })
      
      // Close modals and refresh
      setShowPaymentModal(false)
      setPaymentBooking(null)
      setSelectedBooking(null)
      fetchBookings()
      
      alert(`✅ Payment successful! Your booking is now confirmed.\n\nPayment Method: ${paymentMethod.toUpperCase()}\nbKash Number: ${bkashNumber}`)
    } catch (error: any) {
      console.error('Payment failed:', error)
      alert(`Failed to process payment: ${error.response?.data?.error || error.message || 'Unknown error'}`)
    } finally {
      setProcessingPayment(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'confirmed':
        return <CheckCircleIcon className="w-5 h-5 text-green-400" />
      case 'pending':
        return <ClockIcon className="w-5 h-5 text-yellow-400" />
      case 'cancelled':
        return <XMarkIcon className="w-5 h-5 text-red-400" />
      case 'completed':
        return <CheckCircleIcon className="w-5 h-5 text-blue-400" />
      default:
        return <ExclamationCircleIcon className="w-5 h-5 text-gray-400" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed':
        return 'bg-green-500/20 text-green-400 border-green-500/30'
      case 'pending':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
      case 'cancelled':
        return 'bg-red-500/20 text-red-400 border-red-500/30'
      case 'completed':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30'
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30'
    }
  }

  const filteredBookings = statusFilter === 'all' 
    ? bookings 
    : bookings.filter(b => b.status === statusFilter)

  const stats = {
    total: bookings.length,
    pending: bookings.filter(b => b.status === 'pending').length,
    confirmed: bookings.filter(b => b.status === 'confirmed').length,
    completed: bookings.filter(b => b.status === 'completed').length,
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gradient-gold">My Bookings</h1>
          <p className="text-gray-400 mt-2">Manage your property visit bookings</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-effect rounded-xl p-4 border border-white/10"
        >
          <p className="text-sm text-gray-400">Total Bookings</p>
          <p className="text-2xl font-bold text-white mt-1">{stats.total}</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-effect rounded-xl p-4 border border-white/10"
        >
          <p className="text-sm text-gray-400">Pending</p>
          <p className="text-2xl font-bold text-yellow-400 mt-1">{stats.pending}</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-effect rounded-xl p-4 border border-white/10"
        >
          <p className="text-sm text-gray-400">Confirmed</p>
          <p className="text-2xl font-bold text-green-400 mt-1">{stats.confirmed}</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-effect rounded-xl p-4 border border-white/10"
        >
          <p className="text-sm text-gray-400">Completed</p>
          <p className="text-2xl font-bold text-blue-400 mt-1">{stats.completed}</p>
        </motion.div>
      </div>

      {/* Filter */}
      <div className="glass-effect rounded-xl p-4 border border-white/10">
        <div className="flex items-center gap-4">
          <span className="text-gray-400 text-sm">Filter by status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-luxury-gold"
          >
            <option value="all">All Bookings</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Bookings List */}
      {loading ? (
        <div className="glass-effect rounded-xl border border-white/10 p-12 text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-luxury-gold"></div>
          <p className="text-gray-400 mt-4">Loading bookings...</p>
        </div>
      ) : filteredBookings.length > 0 ? (
        <div className="grid grid-cols-1 gap-4">
          {filteredBookings.map((booking) => (
            <motion.div
              key={booking.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-effect rounded-xl p-6 border border-white/10 hover:border-luxury-gold/30 transition-all cursor-pointer"
              onClick={() => setSelectedBooking(booking)}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4 flex-1">
                  <div className="w-12 h-12 bg-luxury-gold/20 rounded-lg flex items-center justify-center flex-shrink-0">
                    <BuildingOfficeIcon className="w-6 h-6 text-luxury-gold" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-white">{booking.property_name}</h3>
                    <div className="flex items-center gap-4 mt-2 text-sm text-gray-400">
                      <span className="flex items-center gap-1">
                        <MapPinIcon className="w-4 h-4" />
                        {booking.property_location}
                      </span>
                      <span className="flex items-center gap-1">
                        <CalendarIcon className="w-4 h-4" />
                        {booking.scheduled_date ? new Date(booking.scheduled_date).toLocaleDateString() : 'N/A'}
                      </span>
                      <span className="flex items-center gap-1">
                        <ClockIcon className="w-4 h-4" />
                        {booking.scheduled_time || 'N/A'}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-3">
                      <span className={`flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(booking.status)}`}>
                        {getStatusIcon(booking.status)}
                        {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                      </span>
                      <span className="text-lg font-bold text-luxury-gold">
                        {formatPrice(typeof booking.total_amount === 'string' 
                          ? parseFloat(booking.total_amount) 
                          : booking.total_amount)}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  {booking.status === 'confirmed' && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handlePayment(booking)
                      }}
                      className="px-4 py-2 bg-luxury-gold hover:bg-luxury-gold/80 text-black rounded-lg transition-colors font-medium whitespace-nowrap"
                    >
                      Pay Now
                    </button>
                  )}
                  {(booking.status === 'pending' || booking.status === 'confirmed') && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleCancelBooking(booking.id)
                      }}
                      className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-colors whitespace-nowrap"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="glass-effect rounded-xl border border-white/10 p-12 text-center">
          <CalendarIcon className="w-16 h-16 mx-auto text-gray-600 mb-4" />
          <p className="text-gray-300 text-lg">No bookings found</p>
          <p className="text-gray-400 mt-2">
            {statusFilter === 'all' ? 'Book a property to see your bookings here' : `No ${statusFilter} bookings`}
          </p>
        </div>
      )}

      {/* Booking Details Modal */}
      <AnimatePresence>
        {selectedBooking && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setSelectedBooking(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-effect rounded-xl p-8 border border-white/10 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gradient-gold">Booking Details</h2>
                <button
                  onClick={() => setSelectedBooking(null)}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  <XMarkIcon className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-6">
                {/* Property Info */}
                <div>
                  <h3 className="text-lg font-semibold text-white mb-3">Property Information</h3>
                  <div className="bg-white/5 rounded-lg p-4 space-y-2">
                    <p className="text-white font-medium text-lg">{selectedBooking.property_name}</p>
                    <p className="text-gray-400 flex items-center gap-2">
                      <MapPinIcon className="w-4 h-4" />
                      {selectedBooking.property_location}
                    </p>
                  </div>
                </div>

                {/* Booking Info */}
                <div>
                  <h3 className="text-lg font-semibold text-white mb-3">Booking Information</h3>
                  <div className="bg-white/5 rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Booking ID</span>
                      <span className="text-white font-medium">#{selectedBooking.id}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Date</span>
                      <span className="text-white">{new Date(selectedBooking.scheduled_date).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Time</span>
                      <span className="text-white">{selectedBooking.scheduled_time}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Status</span>
                      <span className={`flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(selectedBooking.status)}`}>
                        {getStatusIcon(selectedBooking.status)}
                        {selectedBooking.status.charAt(0).toUpperCase() + selectedBooking.status.slice(1)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-white/10">
                      <span className="text-gray-400 font-medium">Amount</span>
                      <span className="text-luxury-gold font-bold text-xl">{formatPrice(selectedBooking.total_amount)}</span>
                    </div>
                  </div>
                </div>

                {/* Contact Info */}
                <div>
                  <h3 className="text-lg font-semibold text-white mb-3">Contact Information</h3>
                  <div className="bg-white/5 rounded-lg p-4 space-y-3">
                    <div className="flex items-center gap-3">
                      <EnvelopeIcon className="w-5 h-5 text-gray-400" />
                      <span className="text-white">{selectedBooking.user_email}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <PhoneIcon className="w-5 h-5 text-gray-400" />
                      <span className="text-white">{selectedBooking.user_phone}</span>
                    </div>
                  </div>
                </div>

                {/* Special Requests */}
                {selectedBooking.special_requests && (
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-3">Special Requests</h3>
                    <div className="bg-white/5 rounded-lg p-4">
                      <p className="text-gray-300">{selectedBooking.special_requests}</p>
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-3 pt-4">
                  {selectedBooking.status === 'confirmed' && (
                    <button
                      onClick={() => handlePayment(selectedBooking)}
                      className="flex-1 bg-luxury-gold hover:bg-luxury-gold/80 text-black py-3 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                    >
                      <CheckCircleIcon className="w-5 h-5" />
                      Complete Payment
                    </button>
                  )}
                  {(selectedBooking.status === 'pending' || selectedBooking.status === 'confirmed') && (
                    <button
                      onClick={() => handleCancelBooking(selectedBooking.id)}
                      className="flex-1 bg-red-500/20 hover:bg-red-500/30 text-red-400 py-3 rounded-lg font-medium transition-colors"
                    >
                      Cancel Booking
                    </button>
                  )}
                  <button
                    onClick={() => setSelectedBooking(null)}
                    className="flex-1 bg-white/10 hover:bg-white/20 text-white py-3 rounded-lg font-medium transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Payment Modal */}
      <AnimatePresence>
        {showPaymentModal && paymentBooking && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
            onClick={() => !processingPayment && setShowPaymentModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-effect rounded-2xl p-8 border border-luxury-gold/30 max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gradient-gold">Complete Payment</h2>
                <button
                  onClick={() => !processingPayment && setShowPaymentModal(false)}
                  disabled={processingPayment}
                  className="text-gray-400 hover:text-white transition-colors disabled:opacity-50"
                >
                  <XMarkIcon className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-6">
                {/* Booking Summary */}
                <div className="bg-white/5 rounded-lg p-4 space-y-2">
                  <h3 className="text-sm font-semibold text-gray-400 uppercase mb-2">Booking Summary</h3>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-300">Property</span>
                    <span className="text-white font-medium">{paymentBooking.property_name}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-300">Booking ID</span>
                    <span className="text-white font-mono">#{paymentBooking.booking_number}</span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-white/10">
                    <span className="text-white font-semibold">Total Amount</span>
                    <span className="text-luxury-gold font-bold text-xl">
                      {formatPrice(typeof paymentBooking.total_amount === 'string' 
                        ? parseFloat(paymentBooking.total_amount) 
                        : paymentBooking.total_amount)}
                    </span>
                  </div>
                </div>

                {/* Payment Method */}
                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-3">Payment Method</label>
                  <div className="space-y-2">
                    <button
                      onClick={() => setPaymentMethod('bkash')}
                      disabled={processingPayment}
                      className={`w-full p-4 rounded-lg border-2 transition-all flex items-center gap-3 ${
                        paymentMethod === 'bkash'
                          ? 'border-pink-500 bg-pink-500/10'
                          : 'border-white/10 bg-white/5 hover:border-white/20'
                      } disabled:opacity-50`}
                    >
                      <div className="w-12 h-12 bg-pink-500 rounded-lg flex items-center justify-center flex-shrink-0">
                        <span className="text-white font-bold text-lg">bK</span>
                      </div>
                      <div className="text-left flex-1">
                        <p className="text-white font-semibold">bKash</p>
                        <p className="text-gray-400 text-sm">Mobile payment</p>
                      </div>
                      {paymentMethod === 'bkash' && (
                        <CheckCircleIcon className="w-6 h-6 text-pink-500" />
                      )}
                    </button>

                    <button
                      onClick={() => setPaymentMethod('nagad')}
                      disabled={processingPayment}
                      className={`w-full p-4 rounded-lg border-2 transition-all flex items-center gap-3 ${
                        paymentMethod === 'nagad'
                          ? 'border-orange-500 bg-orange-500/10'
                          : 'border-white/10 bg-white/5 hover:border-white/20'
                      } disabled:opacity-50`}
                    >
                      <div className="w-12 h-12 bg-orange-500 rounded-lg flex items-center justify-center flex-shrink-0">
                        <span className="text-white font-bold text-lg">N</span>
                      </div>
                      <div className="text-left flex-1">
                        <p className="text-white font-semibold">Nagad</p>
                        <p className="text-gray-400 text-sm">Mobile payment</p>
                      </div>
                      {paymentMethod === 'nagad' && (
                        <CheckCircleIcon className="w-6 h-6 text-orange-500" />
                      )}
                    </button>

                    <button
                      onClick={() => setPaymentMethod('rocket')}
                      disabled={processingPayment}
                      className={`w-full p-4 rounded-lg border-2 transition-all flex items-center gap-3 ${
                        paymentMethod === 'rocket'
                          ? 'border-purple-500 bg-purple-500/10'
                          : 'border-white/10 bg-white/5 hover:border-white/20'
                      } disabled:opacity-50`}
                    >
                      <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center flex-shrink-0">
                        <span className="text-white font-bold text-lg">R</span>
                      </div>
                      <div className="text-left flex-1">
                        <p className="text-white font-semibold">Rocket</p>
                        <p className="text-gray-400 text-sm">Mobile payment</p>
                      </div>
                      {paymentMethod === 'rocket' && (
                        <CheckCircleIcon className="w-6 h-6 text-purple-500" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Mobile Number Input */}
                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-2">
                    {paymentMethod.charAt(0).toUpperCase() + paymentMethod.slice(1)} Number
                  </label>
                  <input
                    type="tel"
                    value={bkashNumber}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '').slice(0, 11)
                      setBkashNumber(value)
                    }}
                    placeholder="01XXXXXXXXX"
                    disabled={processingPayment}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-luxury-gold disabled:opacity-50"
                  />
                  <p className="text-gray-400 text-xs mt-2">
                    Enter your 11-digit {paymentMethod} number
                  </p>
                </div>

                {/* Payment Instructions */}
                <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
                  <p className="text-blue-300 text-sm">
                    <strong>Payment Instructions:</strong>
                    <br />
                    1. Enter your {paymentMethod} number
                    <br />
                    2. Click "Process Payment"
                    <br />
                    3. Complete payment on your {paymentMethod} app
                    <br />
                    4. Your booking will be confirmed
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setShowPaymentModal(false)}
                    disabled={processingPayment}
                    className="flex-1 bg-white/10 hover:bg-white/20 text-white py-3 rounded-lg font-medium transition-colors disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={processPayment}
                    disabled={processingPayment || !bkashNumber || bkashNumber.length !== 11}
                    className="flex-1 bg-luxury-gold hover:bg-luxury-gold/80 text-black py-3 rounded-lg font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {processingPayment ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-black"></div>
                        Processing...
                      </>
                    ) : (
                      <>
                        <CheckCircleIcon className="w-5 h-5" />
                        Process Payment
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default MyBookings