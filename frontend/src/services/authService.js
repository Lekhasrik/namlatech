import {
  apiClient,
  clearStoredAuth,
  extractApiError,
  extractApiFieldErrors,
  saveStoredAuth,
} from './apiClient';

function buildAuthError(error, fallbackMessage) {
  const err = new Error(extractApiError(error, fallbackMessage));
  err.fieldErrors = extractApiFieldErrors(error);
  err.status = error?.response?.status;
  return err;
}

export const authService = {
  async fetchHotelOptions() {
    try {
      const response = await apiClient.get('/auth/hotels-options');
      return response.data.hotels || [];
    } catch (error) {
      throw buildAuthError(error, 'Failed to load hotels list.');
    }
  },

  async checkHotelAvailability(hotelName) {
    try {
      const response = await apiClient.get('/auth/check-hotel', {
        params: { hotelName: String(hotelName || '').trim() },
      });
      return response.data;
    } catch (error) {
      throw buildAuthError(error, 'Failed to check hotel name.');
    }
  },

  async login(credentials) {
    try {
      const response = await apiClient.post('/auth/login', credentials);
      const { token, user, assignedHotel, notifications, message } =
        response.data;
      saveStoredAuth({
        token,
        user,
        assignedHotel: assignedHotel || null,
        notifications: notifications || [],
      });
      return {
        token,
        user,
        assignedHotel: assignedHotel || null,
        notifications: notifications || [],
        message,
      };
    } catch (error) {
      throw buildAuthError(error, 'Invalid email or password.');
    }
  },

  async registerUser(payload) {
    try {
      const response = await apiClient.post('/auth/register/user', payload);
      return response.data;
    } catch (error) {
      throw buildAuthError(error, 'User registration failed.');
    }
  },

  async registerManager(payload) {
    try {
      const response = await apiClient.post('/auth/register/manager', payload);
      return response.data;
    } catch (error) {
      throw buildAuthError(error, 'Manager registration failed.');
    }
  },

  async fetchMe() {
    try {
      const response = await apiClient.get('/auth/me');
      return response.data;
    } catch (error) {
      if (error?.response?.status === 401 || error?.response?.status === 403) {
        clearStoredAuth();
      }
      throw buildAuthError(error, 'Session expired.');
    }
  },

  async markNotificationRead(notificationId) {
    try {
      const response = await apiClient.patch(
        `/auth/notifications/${notificationId}/read`
      );
      return response.data;
    } catch (error) {
      throw buildAuthError(error, 'Failed to update notification.');
    }
  },

  logout() {
    clearStoredAuth();
  },
};
