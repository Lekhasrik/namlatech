import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice';
import hotelsReducer from '../features/hotels/hotelsSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    hotels: hotelsReducer,
  },
});
