import { createSlice } from '@reduxjs/toolkit'

const bookingsSlice = createSlice({
  name: 'bookings',
  initialState: { bookings: [] },
  reducers: {},
})

export default bookingsSlice.reducer