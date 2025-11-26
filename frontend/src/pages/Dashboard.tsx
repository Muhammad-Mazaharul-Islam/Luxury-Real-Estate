import React, { useState, useEffect } from 'react'
import { Routes, Route, Link, useLocation, Navigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useSelector } from 'react-redux'
import { 
  HomeIcon, 
  BuildingOfficeIcon, 
  UsersIcon, 
  CalendarIcon,
  CreditCardIcon,
  ChartBarIcon,
  Cog6ToothIcon,
  BellIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline'

import { RootState } from '@/store'
import RoleGuard from '@/components/common/RoleGuard'
import { getUserDisplayName, getUserInitials } from '@/utils/userHelpers'

// Admin Dashboard Components (lazy loaded)
const AdminOverview = React.lazy(() => import('./components/AdminOverview'))
const PropertyManagement = React.lazy(() => import('./components/PropertyManagementLive'))
const UserManagement = React.lazy(() => import('./Dashboard/UsersManagement'))
const BookingManagement = React.lazy(() => import('./Dashboard/BookingsManagement'))
const PaymentManagement = React.lazy(() => import('./components/PaymentManagement'))
const Analytics = React.lazy(() => import('./components/Analytics'))
const Settings = React.lazy(() => import('./components/Settings'))

// User Dashboard Components
const UserOverview = React.lazy(() => import('./components/UserOverview'))
const MyBookings = React.lazy(() => import('./components/MyBookings'))
const MyPayments = React.lazy(() => import('./components/MyPayments'))
const Favorites = React.lazy(() => import('./components/Favorites'))
const UserSettings = React.lazy(() => import('./components/UserSettings'))

const Dashboard: React.FC = () => {
  const location = useLocation()
  const { user } = useSelector((state: RootState) => state.auth)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  
  const userRole = user?.profile?.role || user?.role || 'user'
  const isAdmin = userRole === 'admin'

  // Admin navigation items
  const adminNavItems = [
    { name: 'Overview', href: '/dashboard', icon: HomeIcon },
    { name: 'Properties', href: '/dashboard/properties', icon: BuildingOfficeIcon },
    { name: 'Users', href: '/dashboard/users', icon: UsersIcon },
    { name: 'Bookings', href: '/dashboard/bookings', icon: CalendarIcon },
    { name: 'Payments', href: '/dashboard/payments', icon: CreditCardIcon },
    { name: 'Analytics', href: '/dashboard/analytics', icon: ChartBarIcon },
    { name: 'Settings', href: '/dashboard/settings', icon: Cog6ToothIcon },
  ]

  // User navigation items
  const userNavItems = [
    { name: 'Overview', href: '/dashboard', icon: HomeIcon },
    { name: 'My Bookings', href: '/dashboard/bookings', icon: CalendarIcon },
    { name: 'My Payments', href: '/dashboard/payments', icon: CreditCardIcon },
    { name: 'Favorites', href: '/dashboard/favorites', icon: BuildingOfficeIcon },
    { name: 'Settings', href: '/dashboard/settings', icon: Cog6ToothIcon },
  ]

  const navItems = isAdmin ? adminNavItems : userNavItems

  const isActiveRoute = (href: string) => {
    if (href === '/dashboard') {
      return location.pathname === href
    }
    return location.pathname.startsWith(href)
  }

  return (
    <div className="min-h-screen bg-luxury-black">
      <div className="flex">
        {/* Sidebar */}
        <div className={`
          fixed inset-y-0 left-0 z-50 w-64 transform transition-transform duration-300 ease-in-out
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0 lg:static lg:inset-0
        `}>
          <div className="flex h-full flex-col bg-luxury-black/90 backdrop-blur-xl border-r border-white/10">
            {/* Header */}
            <div className="flex h-16 items-center justify-between px-6 border-b border-white/10">
              <h1 className="text-xl font-bold text-gradient-gold">
                {isAdmin ? 'Admin Panel' : 'Dashboard'}
              </h1>
              <button
                onClick={() => setSidebarOpen(false)}
                className="lg:hidden text-white/70 hover:text-white"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* User info */}
            <div className="p-6 border-b border-white/10">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-r from-luxury-gold to-amber-400 flex items-center justify-center">
                    <span className="text-black font-bold text-sm">
                      {getUserInitials(user)}
                    </span>
                  </div>
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-white">
                    {getUserDisplayName(user)}
                  </p>
                  <p className="text-xs text-gray-400 capitalize">{userRole}</p>
                </div>
              </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 space-y-1 px-4 py-4">
              {navItems.map((item) => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={`
                      group flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200
                      ${isActiveRoute(item.href)
                        ? 'bg-luxury-gold text-black shadow-lg'
                        : 'text-white/70 hover:text-white hover:bg-white/10'
                      }
                    `}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <Icon className="mr-3 h-5 w-5" />
                    {item.name}
                  </Link>
                )
              })}
            </nav>

            {/* Footer */}
            <div className="p-4 border-t border-white/10">
              <Link
                to="/"
                className="flex items-center px-3 py-2 text-sm text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
              >
                <HomeIcon className="mr-3 h-5 w-5" />
                Back to Site
              </Link>
            </div>
          </div>
        </div>

        {/* Mobile sidebar overlay */}
        {sidebarOpen && (
          <div 
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Main content */}
        <div className="flex-1 lg:pl-64">
          {/* Top bar */}
          <div className="sticky top-0 z-40 bg-luxury-black/90 backdrop-blur-xl border-b border-white/10">
            <div className="flex h-16 items-center justify-between px-6">
              {/* Mobile menu button */}
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden text-white/70 hover:text-white"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>

              {/* Search bar (admin only) */}
              {isAdmin && (
                <div className="flex-1 max-w-lg mx-4">
                  <div className="relative">
                    <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search properties, users, bookings..."
                      className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-luxury-gold focus:border-transparent"
                    />
                  </div>
                </div>
              )}

              {/* Notifications */}
              <div className="flex items-center space-x-4">
                <button className="relative p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors">
                  <BellIcon className="w-6 h-6" />
                  <span className="absolute top-0 right-0 block w-3 h-3 bg-red-500 rounded-full"></span>
                </button>
              </div>
            </div>
          </div>

          {/* Page content */}
          <main className="p-6">
            <React.Suspense fallback={
              <div className="flex items-center justify-center h-96">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-luxury-gold"></div>
              </div>
            }>
              <AnimatePresence mode="wait">
                <motion.div
                  key={location.pathname}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <Routes>
                    {/* Admin Routes */}
                    <Route path="/" element={
                      isAdmin ? (
                        <RoleGuard roles={['admin']}>
                          <AdminOverview />
                        </RoleGuard>
                      ) : (
                        <UserOverview />
                      )
                    } />
                    
                    {/* Admin only routes */}
                    <Route path="/properties" element={
                      <RoleGuard roles={['admin']}>
                        <PropertyManagement />
                      </RoleGuard>
                    } />
                    <Route path="/users" element={
                      <RoleGuard roles={['admin']}>
                        <UserManagement />
                      </RoleGuard>
                    } />
                    <Route path="/analytics" element={
                      <RoleGuard roles={['admin']}>
                        <Analytics />
                      </RoleGuard>
                    } />
                    
                    {/* Shared routes */}
                    <Route path="/bookings" element={
                      isAdmin ? (
                        <RoleGuard roles={['admin']}>
                          <BookingManagement />
                        </RoleGuard>
                      ) : (
                        <MyBookings />
                      )
                    } />
                    <Route path="/payments" element={
                      isAdmin ? (
                        <RoleGuard roles={['admin']}>
                          <PaymentManagement />
                        </RoleGuard>
                      ) : (
                        <MyPayments />
                      )
                    } />
                    <Route path="/settings" element={
                      isAdmin ? (
                        <RoleGuard roles={['admin']}>
                          <Settings />
                        </RoleGuard>
                      ) : (
                        <UserSettings />
                      )
                    } />
                    
                    {/* User only routes */}
                    <Route path="/favorites" element={<Favorites />} />
                    
                    {/* Fallback */}
                    <Route path="*" element={<Navigate to="/dashboard" replace />} />
                  </Routes>
                </motion.div>
              </AnimatePresence>
            </React.Suspense>
          </main>
        </div>
      </div>
    </div>
  )
}

export default Dashboard