import { createSlice, PayloadAction } from '@reduxjs/toolkit'

interface Property {
  id: string
  title: string
  price: number
  location: string
}

interface PropertiesState {
  properties: Property[]
  selectedProperty: Property | null
  isLoading: boolean
  error: string | null
}

const initialState: PropertiesState = {
  properties: [],
  selectedProperty: null,
  isLoading: false,
  error: null,
}

const propertiesSlice = createSlice({
  name: 'properties',
  initialState,
  reducers: {
    setProperties: (state, action: PayloadAction<Property[]>) => {
      state.properties = action.payload
    },
    setSelectedProperty: (state, action: PayloadAction<Property | null>) => {
      state.selectedProperty = action.payload
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload
    },
  },
})

export const { setProperties, setSelectedProperty, setLoading, setError } = propertiesSlice.actions
export default propertiesSlice.reducer