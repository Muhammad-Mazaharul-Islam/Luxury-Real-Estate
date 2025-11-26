import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAppSelector, useAppDispatch } from '@/store'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Bars3Icon, 
  XMarkIcon, 
  UserCircleIcon,
  ArrowRightOnRectangleIcon,
  Cog6ToothIcon,
  HeartIcon,
  CalendarIcon
} from '@heroicons/react/24/outline'
import { RootState } from '@/store'
import { logoutUser } from '@/store/slices/authSlice'
import { eventBus, EVENTS } from '@/utils/events'

const Header: React.FC = () => {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { isAuthenticated, user } = useAppSelector((state: RootState) => state.auth)
  
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [forceUpdate, setForceUpdate] = useState(0)

  const userRole = user?.profile?.role || user?.role || 'user'
  const isAdmin = userRole === 'admin'

  // Listen for auth events to force re-render
  useEffect(() => {
    const handleAuthLogin = () => {
      console.log('🔄 Header - AUTH_LOGIN event received')
      // Force a re-render by updating state
      setForceUpdate(prev => prev + 1)
      // Also trigger a small delay to ensure Redux state is fully updated
      setTimeout(() => {
        setForceUpdate(prev => prev + 1)
      }, 50)
    }

    const handleAuthLogout = () => {
      console.log('🔄 Header - AUTH_LOGOUT event received')
      setForceUpdate(prev => prev + 1)
    }

    eventBus.on(EVENTS.AUTH_LOGIN, handleAuthLogin)
    eventBus.on(EVENTS.AUTH_LOGOUT, handleAuthLogout)

    return () => {
      eventBus.off(EVENTS.AUTH_LOGIN, handleAuthLogin)
      eventBus.off(EVENTS.AUTH_LOGOUT, handleAuthLogout)
    }
  }, [])

  // Debug auth state changes
  useEffect(() => {
    console.log('🔄 Header - Auth state changed:', { isAuthenticated, user: user?.name, role: userRole, forceUpdate })
  }, [isAuthenticated, user, userRole, forceUpdate])

  const handleLogout = async () => {
    try {
      await dispatch(logoutUser()).unwrap()
      navigate('/')
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  const navigation = [
    { name: 'Home', href: '/' },
    { name: 'Properties', href: '/properties' },
    { name: 'Search', href: '/search' },
    { name: 'About', href: '/about' },
    { name: 'Contact', href: '/contact' },
  ]

  const userMenuItems = isAdmin ? [
    { name: 'Admin Dashboard', href: '/dashboard', icon: Cog6ToothIcon },
    { name: 'Profile', href: '/profile', icon: UserCircleIcon },
  ] : [
    { name: 'Dashboard', href: '/dashboard', icon: UserCircleIcon },
    { name: 'My Bookings', href: '/dashboard/bookings', icon: CalendarIcon },
    { name: 'Favorites', href: '/dashboard/favorites', icon: HeartIcon },
    { name: 'Profile', href: '/profile', icon: UserCircleIcon },
  ]

  return (
    <header className="navbar-glass h-16 flex items-center justify-between px-6 relative z-50">
      {/* Logo */}
      <Link to="/" className="text-xl font-bold text-gradient-gold">
        Luxury Estate
      </Link>

      {/* Desktop Navigation */}
      <nav className="hidden lg:flex space-x-8">
        {navigation.map((item) => (
          <Link
            key={item.name}
            to={item.href}
            className="text-white/80 hover:text-luxury-gold transition-colors duration-200 font-medium"
          >
            {item.name}
          </Link>
        ))}
      </nav>

      {/* Desktop Auth Section */}
      <div className="hidden lg:flex items-center space-x-4">
        {isAuthenticated ? (
          <div className="relative">
            <button
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="flex items-center space-x-3 p-2 rounded-lg hover:bg-white/10 transition-colors"
            >
              <div className="w-8 h-8 bg-gradient-to-r from-luxury-gold to-amber-400 rounded-full flex items-center justify-center">
                <span className="text-black font-bold text-sm">
                  {user?.name?.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="text-left">
                <p className="text-sm font-medium text-white">{user?.name}</p>
                <p className="text-xs text-gray-400 capitalize">{userRole}</p>
              </div>
            </button>

            {/* User Dropdown Menu */}
            <AnimatePresence>
              {userMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="absolute right-0 mt-2 w-64 glass-effect rounded-xl border border-white/10 shadow-2xl py-2"
                >
                  <div className="px-4 py-3 border-b border-white/10">
                    <p className="text-sm font-medium text-white">{user?.name}</p>
                    <p className="text-xs text-gray-400">{user?.email}</p>
                    <div className="flex items-center mt-1">
                      <div className="w-2 h-2 bg-green-400 rounded-full mr-2"></div>
                      <span className="text-xs text-green-400 capitalize">{userRole} Account</span>
                    </div>
                  </div>
                  
                  {userMenuItems.map((item) => {
                    const Icon = item.icon
                    return (
                      <Link
                        key={item.name}
                        to={item.href}
                        className="flex items-center px-4 py-3 text-sm text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <Icon className="w-4 h-4 mr-3" />
                        {item.name}
                      </Link>
                    )
                  })}
                  
                  <div className="border-t border-white/10 mt-2">
                    <button
                      onClick={handleLogout}
                      className="flex items-center w-full px-4 py-3 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
                    >
                      <ArrowRightOnRectangleIcon className="w-4 h-4 mr-3" />
                      Sign Out
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <div className="flex items-center space-x-4">
            <Link
              to="/login"
              className="text-white/80 hover:text-white transition-colors font-medium"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="btn-primary px-6 py-2 text-sm"
            >
              Sign Up
            </Link>
          </div>
        )}
      </div>

      {/* Mobile menu button */}
      <button
        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        className="lg:hidden p-2 text-white/80 hover:text-white transition-colors"
      >
        {mobileMenuOpen ? (
          <XMarkIcon className="w-6 h-6" />
        ) : (
          <Bars3Icon className="w-6 h-6" />
        )}
      </button>

      {/* Mobile Navigation */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            {/* Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-40"
              onClick={() => setMobileMenuOpen(false)}
            />
            
            {/* Menu */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-16 bottom-0 w-80 glass-effect border-l border-white/10 z-50"
            >
              <div className="p-6">
                {/* User Info (if authenticated) */}
                {isAuthenticated && (
                  <div className="mb-6 p-4 bg-white/5 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-gradient-to-r from-luxury-gold to-amber-400 rounded-full flex items-center justify-center">
                        <span className="text-black font-bold">
                          {user?.name?.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="text-white font-medium">{user?.name}</p>
                        <p className="text-gray-400 text-sm capitalize">{userRole}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Navigation Links */}
                <nav className="space-y-2 mb-6">
                  {navigation.map((item) => (
                    <Link
                      key={item.name}
                      to={item.href}
                      className="block px-4 py-3 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      {item.name}
                    </Link>
                  ))}
                </nav>

                {/* Auth Section */}
                {isAuthenticated ? (
                  <div className="space-y-2">
                    <div className="border-t border-white/10 pt-4">
                      {userMenuItems.map((item) => {
                        const Icon = item.icon
                        return (
                          <Link
                            key={item.name}
                            to={item.href}
                            className="flex items-center px-4 py-3 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                            onClick={() => setMobileMenuOpen(false)}
                          >
                            <Icon className="w-5 h-5 mr-3" />
                            {item.name}
                          </Link>
                        )
                      })}
                    </div>
                    <button
                      onClick={handleLogout}
                      className="flex items-center w-full px-4 py-3 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                    >
                      <ArrowRightOnRectangleIcon className="w-5 h-5 mr-3" />
                      Sign Out
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 border-t border-white/10 pt-4">
                    <Link
                      to="/login"
                      className="block text-center px-4 py-3 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Sign In
                    </Link>
                    <Link
                      to="/register"
                      className="block text-center btn-primary py-3"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Sign Up
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Click outside handler */}
      {userMenuOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setUserMenuOpen(false)}
        />
      )}
    </header>
  )
}

export default Header