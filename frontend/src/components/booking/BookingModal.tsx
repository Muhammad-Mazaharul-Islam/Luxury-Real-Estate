import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { XMarkIcon, CalendarIcon, ClockIcon } from '@heroicons/react/24/outline'
import { useNavigate, useLocation } from 'react-router-dom'
import { bookingService } from '../../services/bookingService'
import { useAuth } from '../../contexts/AuthContext'
import { eventBus, EVENTS } from '@/utils/events'
import { getUserDisplayName } from '@/utils/userHelpers'

interface BookingModalProps {
  propertyId: string
  propertyName: string
  propertyPrice: number
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

const BookingModal: React.FC<BookingModalProps> = ({
  propertyId,
  propertyName,
  propertyPrice,
  isOpen,
  onClose,
  onSuccess
}) => {
  const { user, isLoading: authLoading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  
  // Debug logging
  useEffect(() => {
    console.log('🔍 BookingModal - Auth State:', { 
      user, 
      authLoading,
      hasUser: !!user,
      userName: user?.name,
      userEmail: user?.email
    })
    console.log('🔍 LocalStorage check:', {
      token: localStorage.getItem('luxury-estate-token')?.substring(0, 20) + '...',
      user: localStorage.getItem('luxury-estate-user')
    })
  }, [user, authLoading])
  
  const [formData, setFormData] = useState({
    scheduled_date: '',
    scheduled_time: '10:00',
    party_size: 1,
    special_requests: '',
    contact_name: getUserDisplayName(user),
    contact_email: user?.email || '',
    contact_phone: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Update form when user changes
  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        contact_name: getUserDisplayName(user),
        contact_email: user.email || ''
      }))
    }
  }, [user])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const bookingData: any = {
        property_id: propertyId,
        scheduled_date: `${formData.scheduled_date}T${formData.scheduled_time}:00`,
        party_size: formData.party_size,
        special_requests: formData.special_requests,
        contact_name: formData.contact_name,
        contact_email: formData.contact_email,
        contact_phone: formData.contact_phone,
        total_amount: propertyPrice,
        duration: 60
      }

      console.log('📤 Sending booking data:', bookingData)
      console.log('🔑 Property ID type:', typeof propertyId, propertyId)

      const response: any = await bookingService.createBooking(bookingData)
      
      console.log('✅ Booking response:', response)
      
      // Django returns booking data directly, not wrapped in {success, data}
      if (response && (response.id || response.booking_number)) {
        console.log('🎉 Booking created successfully!')
        
        // Emit event for other components to refresh
        eventBus.emit(EVENTS.BOOKING_CREATED, response)
        
        // Call success callback if provided
        if (onSuccess) {
          onSuccess()
        }
        
        onClose()
        
        // Reset form
        setFormData({
          scheduled_date: '',
          scheduled_time: '10:00',
          party_size: 1,
          special_requests: '',
          contact_name: getUserDisplayName(user),
          contact_email: user?.email || '',
          contact_phone: ''
        })
      } else {
        const errorMsg = response.message || 'Failed to create booking'
        console.error('❌ Booking failed:', response)
        setError(errorMsg)
      }
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || 
                      err.response?.data?.message || 
                      err.message || 
                      'An error occurred. Please try again.'
      console.error('❌ Booking error:', err)
      console.error('❌ Error response:', err.response?.data)
      setError(errorMsg)
    } finally {
      setLoading(false)
    }
  }

  const getTomorrowDate = () => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    return tomorrow.toISOString().split('T')[0]
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: "spring", duration: 0.5 }}
            className="bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 rounded-2xl shadow-2xl w-full max-w-md my-8 border border-golden/20 overflow-hidden"
          >
            {/* Header with gradient */}
            <div className="relative bg-gradient-to-r from-golden/20 to-amber-600/20 p-6 border-b border-golden/30">
              <div className="absolute inset-0 bg-[url('/images/pattern.png')] opacity-5"></div>
              <div className="relative flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold bg-gradient-to-r from-golden to-amber-500 bg-clip-text text-transparent">
                    Book Your Viewing
                  </h2>
                  <p className="text-sm text-gray-400 mt-1">Schedule a private property tour</p>
                </div>
                <button
                  onClick={onClose}
                  className="text-gray-400 hover:text-white transition-all hover:rotate-90 duration-300"
                >
                  <XMarkIcon className="w-6 h-6" />
                </button>
              </div>
            </div>

            {/* Property Info Card */}
            <div className="mx-6 mt-6 p-4 rounded-xl bg-gradient-to-br from-golden/10 to-amber-600/10 border border-golden/20">
              <h3 className="font-semibold text-white text-lg mb-1">{propertyName}</h3>
              <p className="text-golden text-xl font-bold">৳{propertyPrice.toLocaleString('en-BD')}</p>
            </div>

            {/* If not logged in, show login prompt */}
            {authLoading ? (
              <div className="p-12 text-center">
                <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-golden"></div>
                <p className="text-gray-400 mt-4">Checking authentication...</p>
              </div>
            ) : !user ? (
              <div className="p-6">
                <div className="bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-blue-500/30 rounded-xl p-6 text-center">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-golden to-amber-600 flex items-center justify-center">
                    <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">Sign In Required</h3>
                  <p className="text-gray-400 mb-6">Please sign in or create an account to book a property viewing</p>
                  <div className="flex gap-3">
                    <button
                      onClick={() => {
                        onClose()
                        navigate('/login', { state: { from: location } })
                      }}
                      className="flex-1 px-6 py-3 rounded-xl bg-gradient-to-r from-golden via-amber-500 to-golden text-white font-semibold hover:shadow-lg hover:shadow-golden/50 transition-all"
                    >
                      Sign In
                    </button>
                    <button
                      onClick={() => {
                        onClose()
                        navigate('/register', { state: { from: location } })
                      }}
                      className="flex-1 px-6 py-3 rounded-xl border border-golden/50 text-golden hover:bg-golden/10 transition-all"
                    >
                      Sign Up
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* Form - Only for logged in users */}
                <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[60vh] overflow-y-auto">
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="bg-red-500/20 border border-red-500/50 text-red-300 px-4 py-3 rounded-xl text-sm backdrop-blur-sm"
                    >
                      {error}
                    </motion.div>
                  )}

                  {/* Show logged in user info */}
                  <div className="bg-gradient-to-r from-green-500/10 to-emerald-500/10 border border-green-500/30 rounded-xl p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-golden to-amber-600 flex items-center justify-center text-white font-bold text-lg">
                        {getUserDisplayName(user).charAt(0)}
                      </div>
                      <div>
                        <p className="text-white font-semibold">{getUserDisplayName(user)}</p>
                        <p className="text-sm text-gray-400">{user.email}</p>
                      </div>
                    </div>
                  </div>

                  {/* Date */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-300 mb-2">
                      <CalendarIcon className="w-4 h-4 inline mr-2" />
                      Viewing Date *
                    </label>
                    <input
                      type="date"
                      required
                      min={getTomorrowDate()}
                      value={formData.scheduled_date}
                      onChange={(e) => setFormData({ ...formData, scheduled_date: e.target.value })}
                      className="w-full bg-white/5 border border-gray-600/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-golden focus:ring-2 focus:ring-golden/20 transition-all"
                    />
                  </div>

                  {/* Time */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-300 mb-2">
                      <ClockIcon className="w-4 h-4 inline mr-2" />
                      Preferred Time *
                    </label>
                    <select
                      value={formData.scheduled_time}
                      onChange={(e) => setFormData({ ...formData, scheduled_time: e.target.value })}
                      className="w-full bg-white/5 border border-gray-600/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-golden focus:ring-2 focus:ring-golden/20 transition-all"
                    >
                      <option value="09:00" className="bg-gray-800">9:00 AM</option>
                      <option value="10:00" className="bg-gray-800">10:00 AM</option>
                      <option value="11:00" className="bg-gray-800">11:00 AM</option>
                      <option value="12:00" className="bg-gray-800">12:00 PM</option>
                      <option value="14:00" className="bg-gray-800">2:00 PM</option>
                      <option value="15:00" className="bg-gray-800">3:00 PM</option>
                      <option value="16:00" className="bg-gray-800">4:00 PM</option>
                      <option value="17:00" className="bg-gray-800">5:00 PM</option>
                    </select>
                  </div>

                  {/* Number of Guests */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-300 mb-2">
                      Number of Guests *
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="10"
                      value={formData.party_size}
                      onChange={(e) => setFormData({ ...formData, party_size: parseInt(e.target.value) })}
                      className="w-full bg-white/5 border border-gray-600/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-golden focus:ring-2 focus:ring-golden/20 transition-all"
                    />
                  </div>

                  {/* Notes */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-300 mb-2">
                      Special Requests <span className="text-gray-500 font-normal">(Optional)</span>
                    </label>
                    <textarea
                      rows={3}
                      value={formData.special_requests}
                      onChange={(e) => setFormData({ ...formData, special_requests: e.target.value })}
                      placeholder="Any special requests or questions..."
                      className="w-full bg-white/5 border border-gray-600/50 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-golden focus:ring-2 focus:ring-golden/20 transition-all resize-none"
                    />
                  </div>
                </form>

                {/* Buttons - Outside form for better layout */}
                <div className="flex gap-3 px-6 pb-6">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 px-6 py-3 rounded-xl border border-gray-600/50 text-gray-300 hover:bg-white/5 hover:border-gray-500 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    onClick={handleSubmit}
                    disabled={loading}
                    className="flex-1 px-6 py-3 rounded-xl bg-gradient-to-r from-golden via-amber-500 to-golden text-white font-semibold hover:shadow-lg hover:shadow-golden/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none"
                  >
                    {loading ? (
                      <span className="flex items-center justify-center gap-2">
                        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        Booking...
                      </span>
                    ) : (
                      'Confirm Booking'
                    )}
                  </button>
                </div>
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

export default BookingModal
