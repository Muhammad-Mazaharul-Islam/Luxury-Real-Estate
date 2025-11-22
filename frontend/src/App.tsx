import { Suspense, useEffect, lazy } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useSelector } from 'react-redux'

// Layout components
import Header from '@components/layout/Header'
import Footer from '@components/layout/Footer'
import LoadingSpinner from '@components/ui/LoadingSpinner'
import ScrollToTop from '@components/ui/ScrollToTop'

// Page components (lazy loaded for better performance)
const Home = lazy(() => import('@pages/Home'))
const Properties = lazy(() => import('@pages/Properties'))
const PropertyDetails = lazy(() => import('@pages/PropertyDetails'))
const Search = lazy(() => import('@pages/Search'))
const Dashboard = lazy(() => import('@pages/Dashboard'))
const Profile = lazy(() => import('@pages/Profile'))
const Login = lazy(() => import('@pages/Auth/Login'))
const Register = lazy(() => import('@pages/Auth/Register'))
const ForgotPassword = lazy(() => import('@pages/Auth/ForgotPassword'))
const About = lazy(() => import('@pages/About'))
const Contact = lazy(() => import('@pages/Contact'))
const NotFound = lazy(() => import('@pages/NotFound'))

// Protected route wrapper
const ProtectedRoute = lazy(() => import('@components/common/ProtectedRoute'))

// Types
import type { RootState } from '@store/index'

// Page transition variants
const pageVariants = {
  initial: {
    opacity: 0,
    y: 20,
  },
  in: {
    opacity: 1,
    y: 0,
  },
  out: {
    opacity: 0,
    y: -20,
  },
}

const pageTransition = {
  type: 'tween' as const,
  ease: 'anticipate' as const,
  duration: 0.4,
}

// Loading fallback component
const PageLoadingFallback = () => (
  <div className="min-h-screen bg-luxury-black flex items-center justify-center">
    <LoadingSpinner size="large" />
  </div>
)

function App() {
  const location = useLocation()
  const { theme } = useSelector((state: RootState) => state.theme)
  const { isAuthenticated } = useSelector((state: RootState) => state.auth)

  // Update theme class on document element
  useEffect(() => {
    try {
      if (document.documentElement) {
        document.documentElement.setAttribute('data-theme', theme)
      }
    } catch (error) {
      console.warn('Failed to set theme:', error)
    }
  }, [theme])

  // Add noise texture to body for visual enhancement
  useEffect(() => {
    try {
      if (document.body) {
        document.body.classList.add('bg-noise')
      }
    } catch (error) {
      console.warn('Failed to add body class:', error)
    }
    
    return () => {
      try {
        if (document.body) {
          document.body.classList.remove('bg-noise')
        }
      } catch (error) {
        console.warn('Failed to remove body class:', error)
      }
    }
  }, [])

  // Performance optimization: preload critical routes
  useEffect(() => {
    // Preload commonly accessed pages
    import('@pages/Properties')
    import('@pages/Search')
    if (isAuthenticated) {
      import('@pages/Dashboard')
    }
  }, [isAuthenticated])

  return (
    <div className="App min-h-screen bg-luxury-black text-white overflow-x-hidden">
      {/* Background gradient overlay */}
      <div className="fixed inset-0 bg-gradient-to-br from-luxury-black via-luxury-gray-dark to-luxury-black -z-10" />
      
      {/* Header */}
      <Header />
      
      {/* Main content area */}
      <main className="relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial="initial"
            animate="in"
            exit="out"
            variants={pageVariants}
            transition={pageTransition}
          >
            <Suspense fallback={<PageLoadingFallback />}>
              <Routes location={location}>
                {/* Public routes */}
                <Route path="/" element={<Home />} />
                <Route path="/properties" element={<Properties />} />
                <Route path="/properties/:id" element={<PropertyDetails />} />
                <Route path="/search" element={<Search />} />
                <Route path="/about" element={<About />} />
                <Route path="/contact" element={<Contact />} />
                
                {/* Authentication routes */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                
                {/* Protected routes */}
                <Route
                  path="/dashboard/*"
                  element={
                    <ProtectedRoute>
                      <Dashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile/*"
                  element={
                    <ProtectedRoute>
                      <Profile />
                    </ProtectedRoute>
                  }
                />
                
                {/* 404 fallback */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </main>
      
      {/* Footer */}
      <Footer />
      
      {/* Scroll to top button */}
      <ScrollToTop />
      
      {/* Development tools (only in development) */}
      {import.meta.env.DEV && (
        <div className="fixed bottom-4 left-4 z-50">
          <div className="glass-effect rounded-lg p-2 text-xs text-white/70">
            <div>Route: {location.pathname}</div>
            <div>Theme: {theme}</div>
            <div>Auth: {isAuthenticated ? 'Yes' : 'No'}</div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App