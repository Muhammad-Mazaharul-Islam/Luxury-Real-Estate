import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  ChartBarIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  CalendarIcon,
  UsersIcon,
  BuildingOfficeIcon,
  CreditCardIcon
} from '@heroicons/react/24/outline'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, LineElement, PointElement, ArcElement } from 'chart.js'
import { Bar, Line, Doughnut } from 'react-chartjs-2'
import { adminService } from '@/services/adminService'
import { formatPrice } from '@/utils/currency'

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, LineElement, PointElement, ArcElement)

const Analytics: React.FC = () => {
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState('month')
  const [stats, setStats] = useState({
    totalRevenue: 0,
    revenueChange: 0,
    totalBookings: 0,
    bookingsChange: 0,
    totalProperties: 0,
    propertiesChange: 0,
    totalUsers: 0,
    usersChange: 0,
  })

  const [revenueData, setRevenueData] = useState({
    labels: [] as string[],
    datasets: [{
      label: 'Revenue (৳)',
      data: [] as number[],
      backgroundColor: 'rgba(212, 175, 55, 0.1)',
      borderColor: 'rgba(212, 175, 55, 1)',
      borderWidth: 2,
      fill: true,
      tension: 0.4,
    }],
  })

  const [bookingsData, setBookingsData] = useState({
    labels: [] as string[],
    datasets: [{
      label: 'Bookings',
      data: [] as number[],
      backgroundColor: 'rgba(59, 130, 246, 0.8)',
      borderColor: 'rgba(59, 130, 246, 1)',
      borderWidth: 1,
    }],
  })

  const [propertyStatusData, setPropertyStatusData] = useState({
    labels: [] as string[],
    datasets: [{
      data: [] as number[],
      backgroundColor: [
        'rgba(34, 197, 94, 0.8)',
        'rgba(239, 68, 68, 0.8)',
        'rgba(234, 179, 8, 0.8)',
        'rgba(59, 130, 246, 0.8)',
      ],
      borderColor: [
        'rgba(34, 197, 94, 1)',
        'rgba(239, 68, 68, 1)',
        'rgba(234, 179, 8, 1)',
        'rgba(59, 130, 246, 1)',
      ],
      borderWidth: 2,
    }],
  })

  useEffect(() => {
    fetchAnalytics()
  }, [timeRange])

  const fetchAnalytics = async () => {
    try {
      setLoading(true)

      const [statsRes, revenueRes, bookingsRes, propertyStatusRes] = await Promise.all([
        adminService.getStats(),
        adminService.getRevenueChart(),
        adminService.getBookingsChart(),
        adminService.getPropertyStatus()
      ])

      if (statsRes.success) {
        const data = statsRes.data
        setStats({
          totalRevenue: data.revenue?.total || 0,
          revenueChange: data.revenue?.change || 0,
          totalBookings: data.bookings?.total || 0,
          bookingsChange: data.bookings?.change || 0,
          totalProperties: data.properties?.total || 0,
          propertiesChange: data.properties?.change || 0,
          totalUsers: data.users?.total || 0,
          usersChange: data.users?.change || 0,
        })
      }

      if (revenueRes.success) {
        setRevenueData(prev => ({
          ...prev,
          labels: revenueRes.data.labels,
          datasets: [{
            ...prev.datasets[0],
            data: revenueRes.data.data
          }]
        }))
      }

      if (bookingsRes.success) {
        setBookingsData(prev => ({
          ...prev,
          labels: bookingsRes.data.labels,
          datasets: [{
            ...prev.datasets[0],
            data: bookingsRes.data.data
          }]
        }))
      }

      if (propertyStatusRes.success) {
        const statusData = propertyStatusRes.data
        setPropertyStatusData(prev => ({
          ...prev,
          labels: statusData.map((item: any) => item.status || 'Unknown'),
          datasets: [{
            ...prev.datasets[0],
            data: statusData.map((item: any) => item.count)
          }]
        }))
      }

    } catch (error) {
      console.error('Error fetching analytics:', error)
    } finally {
      setLoading(false)
    }
  }

  const StatCard = ({ title, value, change, icon: Icon, format = '' }: any) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-effect rounded-xl p-6 border border-white/10"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="w-12 h-12 bg-luxury-gold/20 rounded-lg flex items-center justify-center">
          <Icon className="w-6 h-6 text-luxury-gold" />
        </div>
        <div className={`flex items-center gap-1 text-sm font-medium ${change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
          {change >= 0 ? (
            <ArrowTrendingUpIcon className="w-4 h-4" />
          ) : (
            <ArrowTrendingDownIcon className="w-4 h-4" />
          )}
          {Math.abs(change)}%
        </div>
      </div>
      <p className="text-sm text-gray-400">{title}</p>
      <p className="text-2xl font-bold text-white mt-1">
        {format === 'currency' ? formatPrice(value) : value.toLocaleString()}
      </p>
    </motion.div>
  )

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: {
          color: 'rgba(255, 255, 255, 0.8)',
        },
      },
    },
    scales: {
      x: {
        ticks: { color: 'rgba(255, 255, 255, 0.6)' },
        grid: { color: 'rgba(255, 255, 255, 0.1)' },
      },
      y: {
        ticks: { color: 'rgba(255, 255, 255, 0.6)' },
        grid: { color: 'rgba(255, 255, 255, 0.1)' },
      },
    },
  }

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right' as const,
        labels: {
          color: 'rgba(255, 255, 255, 0.8)',
          usePointStyle: true,
          padding: 20,
        },
      },
    },
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gradient-gold">Analytics Dashboard</h1>
          <p className="text-gray-400 mt-2">Comprehensive platform analytics and insights</p>
        </div>
        <div className="flex items-center gap-4">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-luxury-gold"
          >
            <option value="week">Last 7 Days</option>
            <option value="month">Last 30 Days</option>
            <option value="quarter">Last 3 Months</option>
            <option value="year">Last Year</option>
          </select>
          <button
            onClick={fetchAnalytics}
            disabled={loading}
            className="bg-luxury-gold/20 hover:bg-luxury-gold/30 border border-luxury-gold/30 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-luxury-gold disabled:opacity-50"
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Key Metrics */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="glass-effect rounded-xl p-6 border border-white/10 animate-pulse">
              <div className="h-24 bg-white/5 rounded"></div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Total Revenue"
            value={stats.totalRevenue}
            change={stats.revenueChange}
            icon={CreditCardIcon}
            format="currency"
          />
          <StatCard
            title="Total Bookings"
            value={stats.totalBookings}
            change={stats.bookingsChange}
            icon={CalendarIcon}
          />
          <StatCard
            title="Total Properties"
            value={stats.totalProperties}
            change={stats.propertiesChange}
            icon={BuildingOfficeIcon}
          />
          <StatCard
            title="Total Users"
            value={stats.totalUsers}
            change={stats.usersChange}
            icon={UsersIcon}
          />
        </div>
      )}

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-effect rounded-xl p-6 border border-white/10"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-semibold text-white">Revenue Trend</h3>
            <ChartBarIcon className="w-6 h-6 text-luxury-gold" />
          </div>
          <div className="h-80">
            <Line data={revenueData} options={chartOptions} />
          </div>
        </motion.div>

        {/* Bookings Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-effect rounded-xl p-6 border border-white/10"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-semibold text-white">Bookings Over Time</h3>
            <CalendarIcon className="w-6 h-6 text-blue-400" />
          </div>
          <div className="h-80">
            <Bar data={bookingsData} options={chartOptions} />
          </div>
        </motion.div>
      </div>

      {/* Property Status Distribution */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="glass-effect rounded-xl p-6 border border-white/10"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold text-white">Property Status Distribution</h3>
          <BuildingOfficeIcon className="w-6 h-6 text-green-400" />
        </div>
        <div className="h-80">
          <Doughnut data={propertyStatusData} options={doughnutOptions} />
        </div>
      </motion.div>

      {/* Quick Insights */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="glass-effect rounded-xl p-6 border border-white/10"
      >
        <h3 className="text-xl font-semibold text-white mb-4">Quick Insights</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white/5 rounded-lg p-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-2 h-2 bg-green-400 rounded-full"></div>
              <p className="text-gray-400 text-sm">Average Booking Value</p>
            </div>
            <p className="text-2xl font-bold text-white">
              {formatPrice(stats.totalBookings > 0 ? stats.totalRevenue / stats.totalBookings : 0)}
            </p>
          </div>
          <div className="bg-white/5 rounded-lg p-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
              <p className="text-gray-400 text-sm">Properties per User</p>
            </div>
            <p className="text-2xl font-bold text-white">
              {stats.totalUsers > 0 ? (stats.totalProperties / stats.totalUsers).toFixed(2) : '0.00'}
            </p>
          </div>
          <div className="bg-white/5 rounded-lg p-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
              <p className="text-gray-400 text-sm">Conversion Rate</p>
            </div>
            <p className="text-2xl font-bold text-white">
              {stats.totalProperties > 0 ? ((stats.totalBookings / stats.totalProperties) * 100).toFixed(1) : '0.0'}%
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

export default Analytics