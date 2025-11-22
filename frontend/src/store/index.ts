import { configureStore } from '@reduxjs/toolkit'
import { setupListeners } from '@reduxjs/toolkit/query'

// Slice imports
import authSlice from './slices/authSlice'
import themeSlice from './slices/themeSlice'
import propertiesSlice from './slices/propertiesSlice'
import searchSlice from './slices/searchSlice'
import userSlice from './slices/userSlice'
import notificationsSlice from './slices/notificationsSlice'
import bookingsSlice from './slices/bookingsSlice'
import analyticsSlice from './slices/analyticsSlice'

// API slice
import { apiSlice } from './api/apiSlice'

// Configure the store
export const store = configureStore({
  reducer: {
    // API slice
    api: apiSlice.reducer,
    
    // App slices
    auth: authSlice,
    theme: themeSlice,
    properties: propertiesSlice,
    search: searchSlice,
    user: userSlice,
    notifications: notificationsSlice,
    bookings: bookingsSlice,
    analytics: analyticsSlice,
  },
  middleware: (getDefaultMiddleware: any) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [
          'persist/PERSIST',
          'persist/REHYDRATE',
          'persist/REGISTER',
        ],
      },
    }).concat(apiSlice.middleware),
  devTools: import.meta.env.DEV,
})

// Setup listeners for automatic refetching
setupListeners(store.dispatch)

// Infer types from store
export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch

// Export store as default
export default store