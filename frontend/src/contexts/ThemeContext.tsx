import { createContext, useContext, useReducer, useEffect, ReactNode } from 'react'

// Theme types
export type Theme = 'light' | 'dark' | 'auto'

export interface ThemeContextType {
  theme: Theme
  actualTheme: 'light' | 'dark'
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
}

interface ThemeState {
  theme: Theme
  actualTheme: 'light' | 'dark'
}

type ThemeAction = 
  | { type: 'SET_THEME'; payload: Theme }
  | { type: 'SET_ACTUAL_THEME'; payload: 'light' | 'dark' }

// Theme reducer
const themeReducer = (state: ThemeState, action: ThemeAction): ThemeState => {
  switch (action.type) {
    case 'SET_THEME':
      return { ...state, theme: action.payload }
    case 'SET_ACTUAL_THEME':
      return { ...state, actualTheme: action.payload }
    default:
      return state
  }
}

// Create context
const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

// Hook to use theme context
export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}

// Get initial theme from localStorage or system preference
const getInitialTheme = (): Theme => {
  if (typeof window === 'undefined') return 'dark' // Default for SSR
  
  const stored = localStorage.getItem('luxury-estate-theme') as Theme
  if (stored && ['light', 'dark', 'auto'].includes(stored)) {
    return stored
  }
  
  return 'dark' // Default theme for luxury real estate
}

// Get system preference
const getSystemTheme = (): 'light' | 'dark' => {
  if (typeof window === 'undefined') return 'dark'
  
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

// Theme provider component
interface ThemeProviderProps {
  children: ReactNode
}

export const ThemeProvider = ({ children }: ThemeProviderProps) => {
  const [state, dispatch] = useReducer(themeReducer, {
    theme: getInitialTheme(),
    actualTheme: 'dark', // Will be updated by useEffect
  })

  // Set theme function
  const setTheme = (theme: Theme) => {
    dispatch({ type: 'SET_THEME', payload: theme })
    localStorage.setItem('luxury-estate-theme', theme)
  }

  // Toggle between light and dark
  const toggleTheme = () => {
    const newTheme = state.actualTheme === 'dark' ? 'light' : 'dark'
    setTheme(newTheme)
  }

  // Effect to handle theme changes and system preference
  useEffect(() => {
    const updateActualTheme = () => {
      let actualTheme: 'light' | 'dark'
      
      if (state.theme === 'auto') {
        actualTheme = getSystemTheme()
      } else {
        actualTheme = state.theme
      }
      
      dispatch({ type: 'SET_ACTUAL_THEME', payload: actualTheme })
      
      // Update DOM
      document.documentElement.setAttribute('data-theme', actualTheme)
      document.documentElement.className = actualTheme
    }

    updateActualTheme()

    // Listen for system theme changes when in auto mode
    if (state.theme === 'auto') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
      const handleChange = () => updateActualTheme()
      
      mediaQuery.addEventListener('change', handleChange)
      return () => mediaQuery.removeEventListener('change', handleChange)
    }
  }, [state.theme])

  // Performance optimization: detect theme support
  useEffect(() => {
    // Set CSS custom properties for theme
    const root = document.documentElement
    const theme = state.actualTheme
    
    if (theme === 'dark') {
      root.style.setProperty('--background', '#0A0A0A')
      root.style.setProperty('--foreground', '#FFFFFF')
      root.style.setProperty('--muted', '#2A2A2A')
      root.style.setProperty('--muted-foreground', '#CCCCCC')
    } else {
      root.style.setProperty('--background', '#FFFFFF')
      root.style.setProperty('--foreground', '#0A0A0A')
      root.style.setProperty('--muted', '#F5F5F5')
      root.style.setProperty('--muted-foreground', '#666666')
    }
  }, [state.actualTheme])

  const contextValue: ThemeContextType = {
    theme: state.theme,
    actualTheme: state.actualTheme,
    setTheme,
    toggleTheme,
  }

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  )
}

export default ThemeProvider