import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  CreditCardIcon,
  CheckCircleIcon,
  ClockIcon,
  XMarkIcon,
  MagnifyingGlassIcon,
  ArrowDownTrayIcon,
  FunnelIcon
} from '@heroicons/react/24/outline'
import { formatPrice } from '@/utils/currency'
import { bookingService } from '@/services/bookingService'

interface Payment {
  id: number
  booking_id: number
  property_name: string
  user_name: string
  user_email: string
  amount: number
  payment_status: string
  payment_method: string
  transaction_id?: string
  paid_at: string
  created_at: string
}

const PaymentManagement: React.FC = () => {
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  useEffect(() => {
    fetchPayments()
  }, [])

  const fetchPayments = async () => {
    try {
      setLoading(true)
      // Fetch bookings and extract payment information
      const response = await bookingService.getBookings()
      
      let bookings: any[] = []
      if (Array.isArray(response.data)) {
        bookings = response.data
      } else if (response.data?.results && Array.isArray(response.data.results)) {
        bookings = response.data.results
      } else if (response.data?.data && Array.isArray(response.data.data)) {
        bookings = response.data.data
      }
      
      // Convert bookings to payment records
      const paymentRecords = bookings
        .filter((b: any) => b.status === 'paid' || b.status === 'completed' || b.status === 'confirmed')
        .map((b: any) => ({
          id: b.id,
          booking_id: b.id,
          property_name: b.property_name || `Property #${b.property_id}`,
          user_name: b.user_name || 'Unknown User',
          user_email: b.user_email || '',
          amount: parseFloat(b.total_amount || 0),
          payment_status: b.status === 'paid' || b.status === 'completed' ? 'completed' : 'pending',
          payment_method: b.payment_method || 'bKash',
          transaction_id: b.transaction_id || `TXN-${b.id}`,
          paid_at: b.created_at,
          created_at: b.created_at,
        }))
      
      setPayments(paymentRecords)
    } catch (error) {
      console.error('Failed to fetch payments:', error)
      setPayments([])
    } finally {
      setLoading(false)
    }
  }

  const filteredPayments = React.useMemo(() => {
    if (!Array.isArray(payments)) return []
    
    return payments.filter(payment => {
      const matchesSearch = searchTerm === '' || 
        payment.transaction_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        payment.property_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        payment.user_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        payment.user_email.toLowerCase().includes(searchTerm.toLowerCase())
      
      const matchesStatus = statusFilter === 'all' || payment.payment_status === statusFilter
      
      return matchesSearch && matchesStatus
    })
  }, [payments, searchTerm, statusFilter])

  const stats = {
    total: Array.isArray(payments) ? payments.length : 0,
    completed: Array.isArray(payments) ? payments.filter(p => p.payment_status === 'completed').length : 0,
    pending: Array.isArray(payments) ? payments.filter(p => p.payment_status === 'pending').length : 0,
    totalRevenue: Array.isArray(payments) ? payments.reduce((sum, p) => sum + p.amount, 0) : 0,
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gradient-gold">Payment Management</h1>
          <p className="text-gray-400 mt-2">Monitor all payment transactions and revenue</p>
        </div>
        <button 
          onClick={fetchPayments}
          disabled={loading}
          className="bg-luxury-gold/20 hover:bg-luxury-gold/30 border border-luxury-gold/30 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-luxury-gold disabled:opacity-50"
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-effect rounded-xl p-6 border border-white/10"
        >
          <p className="text-sm text-gray-400">Total Transactions</p>
          <p className="text-2xl font-bold text-white mt-1">{stats.total}</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-effect rounded-xl p-6 border border-white/10"
        >
          <p className="text-sm text-gray-400">Completed</p>
          <p className="text-2xl font-bold text-green-400 mt-1">{stats.completed}</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-effect rounded-xl p-6 border border-white/10"
        >
          <p className="text-sm text-gray-400">Pending</p>
          <p className="text-2xl font-bold text-yellow-400 mt-1">{stats.pending}</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-effect rounded-xl p-6 border border-white/10"
        >
          <p className="text-sm text-gray-400">Total Revenue</p>
          <p className="text-2xl font-bold text-luxury-gold mt-1">{formatPrice(stats.totalRevenue)}</p>
        </motion.div>
      </div>

      {/* Filters */}
      <div className="glass-effect rounded-xl p-4 border border-white/10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <MagnifyingGlassIcon className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by transaction ID, property, or user..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-luxury-gold"
            />
          </div>
          <div className="flex items-center gap-2">
            <FunnelIcon className="w-5 h-5 text-gray-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="flex-1 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-luxury-gold"
            >
              <option value="all">All Status</option>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>
          </div>
        </div>
      </div>

      {/* Payments Table */}
      {loading ? (
        <div className="glass-effect rounded-xl border border-white/10 p-12 text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-luxury-gold"></div>
          <p className="text-gray-400 mt-4">Loading payments...</p>
        </div>
      ) : filteredPayments.length > 0 ? (
        <div className="glass-effect rounded-xl border border-white/10 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Transaction ID</th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Property</th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Customer</th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Date</th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Method</th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Amount</th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Status</th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPayments.map((payment) => (
                  <motion.tr
                    key={payment.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="border-b border-white/5 hover:bg-white/5 transition-colors"
                  >
                    <td className="py-4 px-6 text-sm text-gray-300 font-mono">
                      {payment.transaction_id}
                    </td>
                    <td className="py-4 px-6 text-sm text-white">{payment.property_name}</td>
                    <td className="py-4 px-6 text-sm">
                      <div>
                        <p className="text-white">{payment.user_name}</p>
                        <p className="text-gray-400 text-xs">{payment.user_email}</p>
                      </div>
                    </td>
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
          <p className="text-gray-300 text-lg">No payments found</p>
          <p className="text-gray-400 mt-2">
            {searchTerm || statusFilter !== 'all' 
              ? 'Try adjusting your filters' 
              : 'Payment transactions will appear here'
            }
          </p>
        </div>
      )}
    </div>
  )
}

export default PaymentManagement