import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  CreditCardIcon,
  CheckCircleIcon,
  ClockIcon,
  XMarkIcon,
  ArrowDownTrayIcon
} from '@heroicons/react/24/outline'
import { formatPrice } from '@/utils/currency'
import { bookingService } from '@/services/bookingService'

interface Payment {
  id: number
  booking_id: number
  property_name: string
  amount: number
  payment_status: string
  payment_method: string
  transaction_id?: string
  paid_at: string
  created_at: string
}

const MyPayments: React.FC = () => {
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchPayments()
  }, [])

  const fetchPayments = async () => {
    try {
      setLoading(true)
      // Fetch bookings and extract payment information
      const response = await bookingService.getBookings()
      const bookings = response.data?.results || response.data || []
      
      // Convert bookings to payment records (only paid ones)
      const paymentRecords = bookings
        .filter((b: any) => b.status === 'paid' || b.status === 'completed')
        .map((b: any) => ({
          id: b.id,
          booking_id: b.id,
          property_name: b.property_name || `Property #${b.property_id}`,
          amount: parseFloat(b.total_amount || 0),
          payment_status: 'completed',
          payment_method: b.payment_method || 'bKash',
          transaction_id: b.transaction_id,
          paid_at: b.created_at,
          created_at: b.created_at,
        }))
      
      setPayments(paymentRecords)
    } catch (error) {
      console.error('Failed to fetch payments:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircleIcon className="w-5 h-5 text-green-400" />
      case 'pending':
        return <ClockIcon className="w-5 h-5 text-yellow-400" />
      case 'failed':
        return <XMarkIcon className="w-5 h-5 text-red-400" />
      default:
        return <CreditCardIcon className="w-5 h-5 text-gray-400" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-500/20 text-green-400 border-green-500/30'
      case 'pending':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
      case 'failed':
        return 'bg-red-500/20 text-red-400 border-red-500/30'
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30'
    }
  }

  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gradient-gold">My Payments</h1>
          <p className="text-gray-400 mt-2">View your payment history and transaction records</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-effect rounded-xl p-6 border border-white/10"
        >
          <p className="text-sm text-gray-400">Total Payments</p>
          <p className="text-2xl font-bold text-white mt-1">{payments.length}</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-effect rounded-xl p-6 border border-white/10"
        >
          <p className="text-sm text-gray-400">Total Paid</p>
          <p className="text-2xl font-bold text-luxury-gold mt-1">{formatPrice(totalPaid)}</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-effect rounded-xl p-6 border border-white/10"
        >
          <p className="text-sm text-gray-400">Payment Method</p>
          <p className="text-2xl font-bold text-white mt-1">bKash</p>
        </motion.div>
      </div>

      {/* Payments List */}
      {loading ? (
        <div className="glass-effect rounded-xl border border-white/10 p-12 text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-luxury-gold"></div>
          <p className="text-gray-400 mt-4">Loading payments...</p>
        </div>
      ) : payments.length > 0 ? (
        <div className="glass-effect rounded-xl border border-white/10 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Transaction ID</th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Property</th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Date</th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Method</th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Amount</th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Status</th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <motion.tr
                    key={payment.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="border-b border-white/5 hover:bg-white/5 transition-colors"
                  >
                    <td className="py-4 px-6 text-sm text-gray-300 font-mono">
                      {payment.transaction_id || `TXN-${payment.id}`}
                    </td>
                    <td className="py-4 px-6 text-sm text-white">{payment.property_name}</td>
                    <td className="py-4 px-6 text-sm text-gray-300">
                      {new Date(payment.paid_at).toLocaleDateString()}
                    </td>
                    <td className="py-4 px-6 text-sm text-gray-300">{payment.payment_method}</td>
                    <td className="py-4 px-6 text-sm font-semibold text-luxury-gold">
                      {formatPrice(payment.amount)}
                    </td>
                    <td className="py-4 px-6">
                      <span className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border w-fit ${getStatusColor(payment.payment_status)}`}>
                        {getStatusIcon(payment.payment_status)}
                        {payment.payment_status.charAt(0).toUpperCase() + payment.payment_status.slice(1)}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <button className="text-luxury-gold hover:text-luxury-gold/80 text-sm font-medium flex items-center gap-1">
                        <ArrowDownTrayIcon className="w-4 h-4" />
                        Receipt
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="glass-effect rounded-xl border border-white/10 p-12 text-center">
          <CreditCardIcon className="w-16 h-16 mx-auto text-gray-600 mb-4" />
          <p className="text-gray-300 text-lg">No payment history</p>
          <p className="text-gray-400 mt-2">Your payment transactions will appear here once you complete a booking</p>
        </div>
      )}
    </div>
  )
}

export default MyPayments