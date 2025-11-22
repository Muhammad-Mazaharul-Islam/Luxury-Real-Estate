import { createSlice, PayloadAction } from '@reduxjs/toolkit'

interface ThemeState {
  theme: 'light' | 'dark'
  sidebarOpen: boolean
}

const initialState: ThemeState = {
  theme: 'dark',
  sidebarOpen: false,
}

const themeSlice = createSlice({
  name: 'theme',
  initialState,
  reducers: {
    setTheme: (state, action: PayloadAction<'light' | 'dark'>) => {
      state.theme = action.payload
    },
    toggleTheme: (state) => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark'
    },
    setSidebarOpen: (state, action: PayloadAction<boolean>) => {
      state.sidebarOpen = action.payload
    },
  },
})

export const { setTheme, toggleTheme, setSidebarOpen } = themeSlice.actions
export default themeSlice.reducer