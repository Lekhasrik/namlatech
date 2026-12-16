import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { getStoredAuth, saveStoredAuth } from '../../services/apiClient';
import { authService } from '../../services/authService';

export const loginAccount = createAsyncThunk(
  'auth/loginAccount',
  async (credentials, { rejectWithValue }) => {
    try {
      return await authService.login(credentials);
    } catch (error) {
      return rejectWithValue({
        message: error.message || 'Login failed.',
        fieldErrors: error.fieldErrors || {},
      });
    }
  }
);

export const registerUserAccount = createAsyncThunk(
  'auth/registerUserAccount',
  async (payload, { rejectWithValue }) => {
    try {
      return await authService.registerUser(payload);
    } catch (error) {
      return rejectWithValue({
        message: error.message || 'User registration failed.',
        fieldErrors: error.fieldErrors || {},
      });
    }
  }
);

export const registerManagerAccount = createAsyncThunk(
  'auth/registerManagerAccount',
  async (payload, { rejectWithValue }) => {
    try {
      return await authService.registerManager(payload);
    } catch (error) {
      return rejectWithValue({
        message: error.message || 'Manager registration failed.',
        fieldErrors: error.fieldErrors || {},
      });
    }
  }
);

export const verifySession = createAsyncThunk(
  'auth/verifySession',
  async (_, { rejectWithValue }) => {
    try {
      return await authService.fetchMe();
    } catch (error) {
      return rejectWithValue(error.message || 'Session expired.');
    }
  }
);

export const markAuthNotificationRead = createAsyncThunk(
  'auth/markNotificationRead',
  async (notificationId, { rejectWithValue }) => {
    try {
      await authService.markNotificationRead(notificationId);
      return notificationId;
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to update notification.');
    }
  }
);

const stored = getStoredAuth();

const initialState = {
  token: stored?.token || null,
  user: stored?.user || null,
  assignedHotel: stored?.assignedHotel || null,
  notifications: stored?.notifications || [],
  loading: false,
  error: null,
  fieldErrors: {},
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logoutUser(state) {
      authService.logout();
      state.token = null;
      state.user = null;
      state.assignedHotel = null;
      state.notifications = [];
      state.loading = false;
      state.error = null;
      state.fieldErrors = {};
    },
    clearAuthErrors(state) {
      state.error = null;
      state.fieldErrors = {};
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginAccount.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(loginAccount.fulfilled, (state, action) => {
        state.loading = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
        state.assignedHotel = action.payload.assignedHotel || null;
        state.notifications = action.payload.notifications || [];
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(loginAccount.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Invalid credentials.';
        state.fieldErrors = action.payload?.fieldErrors || {};
      })
      .addCase(registerUserAccount.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(registerUserAccount.fulfilled, (state) => {
        state.loading = false;
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(registerUserAccount.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Registration failed.';
        state.fieldErrors = action.payload?.fieldErrors || {};
      })
      .addCase(registerManagerAccount.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(registerManagerAccount.fulfilled, (state) => {
        state.loading = false;
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(registerManagerAccount.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Manager registration failed.';
        state.fieldErrors = action.payload?.fieldErrors || {};
      })
      .addCase(verifySession.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.assignedHotel = action.payload.assignedHotel || null;
        state.notifications = action.payload.notifications || [];
        if (state.token) {
          saveStoredAuth({
            token: state.token,
            user: action.payload.user,
            assignedHotel: action.payload.assignedHotel || null,
            notifications: action.payload.notifications || [],
          });
        }
      })
      .addCase(verifySession.rejected, (state) => {
        authService.logout();
        state.token = null;
        state.user = null;
        state.assignedHotel = null;
        state.notifications = [];
      })
      .addCase(markAuthNotificationRead.fulfilled, (state, action) => {
        const id = Number(action.payload);
        state.notifications = state.notifications.map((item) =>
          Number(item.id) === id ? { ...item, isRead: true } : item
        );
      });
  },
});

export const { logoutUser, clearAuthErrors } = authSlice.actions;

export const selectAuthState = (state) => state.auth;
export const selectAuthToken = (state) => state.auth.token;
export const selectCurrentUser = (state) => state.auth.user;
export const selectUserRole = (state) => state.auth.user?.role || null;
export const selectIsAuthenticated = (state) =>
  Boolean(state.auth.token && state.auth.user);
export const selectIsAdmin = (state) => state.auth.user?.role === 'ADMIN';
export const selectIsManager = (state) => state.auth.user?.role === 'MANAGER';
export const selectAssignedHotel = (state) => state.auth.assignedHotel;
export const selectAssignedHotelId = (state) =>
  state.auth.user?.assignedHotelId || state.auth.assignedHotel?.id || null;
export const selectAuthNotifications = (state) => state.auth.notifications || [];
export const selectAuthLoading = (state) => state.auth.loading;
export const selectAuthError = (state) => state.auth.error;
export const selectAuthFieldErrors = (state) => state.auth.fieldErrors;

export default authSlice.reducer;
