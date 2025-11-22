import { createSlice, PayloadAction } from '@reduxjs/toolkit'

interface SearchFilters {
  query: string
  location: string
  priceRange: { min: number; max: number }
  propertyType: string
  bedrooms: string
}

interface SearchState {
  filters: SearchFilters
  results: any[]
  isSearching: boolean
  totalResults: number
}

const initialState: SearchState = {
  filters: {
    query: '',
    location: '',
    priceRange: { min: 0, max: 10000000 },
    propertyType: '',
    bedrooms: '',
  },
  results: [],
  isSearching: false,
  totalResults: 0,
}

const searchSlice = createSlice({
  name: 'search',
  initialState,
  reducers: {
    setFilters: (state, action: PayloadAction<Partial<SearchFilters>>) => {
      state.filters = { ...state.filters, ...action.payload }
    },
    setResults: (state, action: PayloadAction<any[]>) => {
      state.results = action.payload
    },
    setSearching: (state, action: PayloadAction<boolean>) => {
      state.isSearching = action.payload
    },
    setTotalResults: (state, action: PayloadAction<number>) => {
      state.totalResults = action.payload
    },
  },
})

export const { setFilters, setResults, setSearching, setTotalResults } = searchSlice.actions
export default searchSlice.reducer