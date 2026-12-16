import { apiClient, extractApiError } from './apiClient';

export const adminService = {
  async fetchDashboard() {
    try {
      const response = await apiClient.get('/admin/dashboard');
      return response.data;
    } catch (error) {
      throw new Error(
        extractApiError(error, 'Failed to load Admin dashboard data.')
      );
    }
  },

  async approveRequest(requestId) {
    try {
      const response = await apiClient.post(
        `/admin/requests/${requestId}/approve`
      );
      return response.data;
    } catch (error) {
      throw new Error(
        extractApiError(error, 'Failed to approve manager request.')
      );
    }
  },

  async rejectRequest(requestId, reason = '') {
    try {
      const response = await apiClient.post(
        `/admin/requests/${requestId}/reject`,
        { reason }
      );
      return response.data;
    } catch (error) {
      throw new Error(
        extractApiError(error, 'Failed to reject manager request.')
      );
    }
  },

  async updateManagerAccess(userId, payload) {
    try {
      const response = await apiClient.patch(
        `/admin/managers/${userId}/access`,
        payload
      );
      return response.data;
    } catch (error) {
      throw new Error(
        extractApiError(error, 'Failed to update manager access.')
      );
    }
  },

  async markNotificationRead(notificationId) {
    try {
      const response = await apiClient.patch(
        `/admin/notifications/${notificationId}/read`
      );
      return response.data;
    } catch (error) {
      throw new Error(
        extractApiError(error, 'Failed to mark notification as read.')
      );
    }
  },

  async markAllNotificationsRead() {
    try {
      const response = await apiClient.patch('/admin/notifications/read-all');
      return response.data;
    } catch (error) {
      throw new Error(
        extractApiError(error, 'Failed to mark notifications as read.')
      );
    }
  },
};
