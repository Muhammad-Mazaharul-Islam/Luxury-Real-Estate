import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  BuildingOfficeIcon,
  UsersIcon,
  CalendarIcon,
  CreditCardIcon,
  ArrowUpIcon,
  ArrowDownIcon
} from '@heroicons/react/24/outline'
import { Chart as ChartJS, ArcElement, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, LineElement, PointElement, Filler } from 'chart.js'
import { Doughnut, Bar, Line } from 'react-chartjs-2'
import { adminService } from '@/services/adminService'
import { formatPrice } from '@/utils/currency'

// Register Chart.js components including Filler for area charts
ChartJS.register(ArcElement, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, LineElement, PointElement, Filler)

const AdminOverview: React.FC = () => {
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    properties: { total: 0, change: 0, trend: 'up' as 'up' | 'down' },
    users: { total: 0, change: 0, trend: 'up' as 'up' | 'down' },
    bookings: { total: 0, change: 0, trend: 'up' as 'up' | 'down' },
    revenue: { total: 0, change: 0, trend: 'up' as 'up' | 'down' },
  })
  
  // Log stats whenever they change
  useEffect(() => {
    console.log('📊 Current stats state:', stats)
  }, [stats])

  const [propertyStatusData, setPropertyStatusData] = useState({
    labels: [] as string[],
    datasets: [{
      data: [] as number[],
      backgroundColor: [
        'rgba(212, 175, 55, 0.8)',
        'rgba(59, 130, 246, 0.8)',
        'rgba(34, 197, 94, 0.8)',
        'rgba(239, 68, 68, 0.8)',
      ],
      borderColor: [
        'rgba(212, 175, 55, 1)',
        'rgba(59, 130, 246, 1)',
        'rgba(34, 197, 94, 1)',
        'rgba(239, 68, 68, 1)',
      ],
      borderWidth: 2,
    }],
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
      backgroundColor: 'rgba(212, 175, 55, 0.8)',
      borderColor: 'rgba(212, 175, 55, 1)',
      borderWidth: 1,
    }],
  })

  const [recentActivity, setRecentActivity] = useState<any[]>([])

  useEffect(() => {
    fetchAdminData()
    
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchAdminData, 30000)
    return () => clearInterval(interval)
  }, [])

  const fetchAdminData = async () => {
    try {
      setLoading(true)

      // Fetch all data in parallel
      const [statsRes, propertyStatusRes, revenueRes, bookingsRes, activityRes] = await Promise.all([
        adminService.getStats(),
        adminService.getPropertyStatus(),
        adminService.getRevenueChart(),
        adminService.getBookingsChart(),
        adminService.getRecentActivity()
      ]).catch(error => {
        console.error('Error fetching admin data:', error)
        return [
          { success: false, data: { properties: { total: 0, change: 0, trend: 'up' }, users: { total: 0, change: 0, trend: 'up' }, bookings: { total: 0, change: 0, trend: 'up' }, revenue: { total: 0, change: 0, trend: 'up' } } },
          { success: false, data: [] },
          { success: false, data: { labels: [], data: [] } },
          { success: false, data: { labels: [], data: [] } },
          { success: false, data: [] }
        ]
      })

      // Update stats
      if (statsRes.success) {
        console.log('📊 Setting admin stats:', statsRes.data)
        setStats(statsRes.data)
      } else {
        console.error('❌ Stats response not successful:', statsRes)
      }

      // Update property status chart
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

      // Update revenue chart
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

      // Update bookings chart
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

      // Update recent activity
      if (activityRes.success) {
        setRecentActivity(activityRes.data || [])
      }

    } catch (error) {
      console.error('❌ Error fetching admin data:', error)
    } finally {
      setLoading(false)
    }
  }

  const StatCard = ({ title, value, icon: Icon, change, trend, format = '' }: any) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-effect rounded-xl p-6 border border-white/10"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-400">{title}</p>
          <p className="text-3xl font-bold text-white mt-2">
            {format === 'currency' ? formatPrice(value) : value.toLocaleString()}
          </p>
        </div>
        <div className="w-12 h-12 bg-luxury-gold/20 rounded-lg flex items-center justify-center">
          <Icon className="w-6 h-6 text-luxury-gold" />
        </div>
      </div>
      <div className="flex items-center mt-4">
        {trend === 'up' ? (
          <ArrowUpIcon className="w-4 h-4 text-green-400 mr-1" />
        ) : (
          <ArrowDownIcon className="w-4 h-4 text-red-400 mr-1" />
        )}
        <span className={`text-sm font-medium ${trend === 'up' ? 'text-green-400' : 'text-red-400'}`}>
          {change}%
        </span>
        <span className="text-sm text-gray-400 ml-2">vs last month</span>
      </div>
    </motion.div>
  )

  const chartOptions = {
    responsive: true,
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
          <h1 className="text-3xl font-bold text-gradient-gold">Admin Dashboard</h1>
          <p className="text-gray-400 mt-2">Welcome back! Here's what's happening with your platform.</p>
        </div>
        <div className="flex items-center space-x-4">
          <button
            onClick={fetchAdminData}
            disabled={loading}
            className="bg-luxury-gold/20 hover:bg-luxury-gold/30 border border-luxury-gold/30 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-luxury-gold disabled:opacity-50"
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Stats Grid */}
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
            title="Total Properties"
            value={stats.properties.total}
            icon={BuildingOfficeIcon}
            change={stats.properties.change}
            trend={stats.properties.trend}
          />
          <StatCard
            title="Total Users"
            value={stats.users.total}
            icon={UsersIcon}
            change={stats.users.change}
            trend={stats.users.trend}
          />
          <StatCard
            title="Active Bookings"
            value={stats.bookings.total}
            icon={CalendarIcon}
            change={stats.bookings.change}
            trend={stats.bookings.trend}
          />
          <StatCard
            title="Monthly Revenue"
            value={stats.revenue.total}
            icon={CreditCardIcon}
            change={stats.revenue.change}
            trend={stats.revenue.trend}
            format="currency"
          />
        </div>
      )}

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Property Status */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-effect rounded-xl p-6 border border-white/10"
        >
          <h3 className="text-xl font-semibold text-white mb-4">Property Status</h3>
          <div className="h-80">
            <Doughnut data={propertyStatusData} options={doughnutOptions} />
          </div>
        </motion.div>

        {/* Weekly Bookings */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-effect rounded-xl p-6 border border-white/10"
        >
          <h3 className="text-xl font-semibold text-white mb-4">Weekly Bookings</h3>
          <div className="h-80">
            <Bar data={bookingsData} options={chartOptions} />
          </div>
        </motion.div>
      </div>

      {/* Revenue Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="glass-effect rounded-xl p-6 border border-white/10"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold text-white">Revenue Overview</h3>
          <div className="flex space-x-2">
            <button className="px-3 py-1 bg-luxury-gold text-black rounded-lg text-sm font-medium">
              Revenue
            </button>
            <button className="px-3 py-1 bg-white/10 text-white rounded-lg text-sm font-medium hover:bg-white/20">
              Bookings
            </button>
          </div>
        </div>
        <div className="h-80">
          <Line data={revenueData} options={chartOptions} />
        </div>
      </motion.div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="glass-effect rounded-xl p-6 border border-white/10"
      >
        <h3 className="text-xl font-semibold text-white mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button className="flex flex-col items-center p-4 bg-luxury-gold/20 hover:bg-luxury-gold/30 rounded-lg transition-colors group">
            <BuildingOfficeIcon className="w-8 h-8 text-luxury-gold mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-sm font-medium text-white">Add Property</span>
          </button>
          <button className="flex flex-col items-center p-4 bg-blue-500/20 hover:bg-blue-500/30 rounded-lg transition-colors group">
            <UsersIcon className="w-8 h-8 text-blue-400 mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-sm font-medium text-white">Manage Users</span>
          </button>
          <button className="flex flex-col items-center p-4 bg-green-500/20 hover:bg-green-500/30 rounded-lg transition-colors group">
            <CalendarIcon className="w-8 h-8 text-green-400 mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-sm font-medium text-white">View Bookings</span>
          </button>
          <button className="flex flex-col items-center p-4 bg-purple-500/20 hover:bg-purple-500/30 rounded-lg transition-colors group">
            <CreditCardIcon className="w-8 h-8 text-purple-400 mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-sm font-medium text-white">Payment Reports</span>
          </button>
        </div>
      </motion.div>

      {/* Recent Activity */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="glass-effect rounded-xl p-6 border border-white/10"
      >
        <h3 className="text-xl font-semibold text-white mb-4">Recent Activity</h3>
        <div className="space-y-4">
          {loading ? (
            [1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center justify-between p-4 bg-white/5 rounded-lg animate-pulse">
                <div className="flex items-center flex-1">
                  <div className="w-2 h-2 rounded-full mr-3 bg-white/20" />
                  <div className="flex-1">
                    <div className="h-4 bg-white/10 rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-white/10 rounded w-1/2"></div>
                  </div>
                </div>
                <div className="h-3 bg-white/10 rounded w-20"></div>
              </div>
            ))
          ) : recentActivity.length > 0 ? (
            recentActivity.map((activity, index) => (
              <div key={index} className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                <div className="flex items-center">
                  <div className={`w-2 h-2 rounded-full mr-3 ${
                    activity.type === 'user' ? 'bg-blue-400' :
                    activity.type === 'booking' ? 'bg-green-400' :
                    activity.type === 'payment' ? 'bg-yellow-400' : 'bg-purple-400'
                  }`} />
                  <div>
                    <p className="text-white font-medium">{activity.action}</p>
                    <p className="text-gray-400 text-sm">by {activity.user}</p>
                  </div>
                </div>
                <span className="text-gray-400 text-sm">{activity.time}</span>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-gray-400">
              <p>No recent activity</p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  )
}

export default AdminOverview