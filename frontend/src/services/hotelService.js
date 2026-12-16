import {
  API_BASE_URL,
  apiClient,
  extractApiError,
} from './apiClient';

export const STORAGE_KEY = 'namlatech_hotels_v1';
const MIGRATION_FLAG_KEY = 'namlatech_pg_migrated_v1';

export { API_BASE_URL };

export function resolveHotelImageUrl(imagePath) {
  if (!imagePath || typeof imagePath !== 'string') return '';
  if (
    imagePath.startsWith('http://') ||
    imagePath.startsWith('https://') ||
    imagePath.startsWith('data:')
  ) {
    return imagePath;
  }
  if (imagePath.startsWith('/')) {
    return `${API_BASE_URL}${imagePath}`;
  }
  return `${API_BASE_URL}/${imagePath}`;
}

function buildHotelFormData(payload) {
  const formData = new FormData();
  formData.append('title', String(payload.title || '').trim());
  formData.append('description', String(payload.description || '').trim());
  formData.append('latitude', String(payload.latitude));
  formData.append('longitude', String(payload.longitude));
  formData.append('price', String(payload.price));
  formData.append('category', String(payload.category || 'City Boutique'));
  formData.append(
    'propertyType',
    String(payload.propertyType || 'Boutique Hotel')
  );
  formData.append('location', String(payload.location || '').trim());

  if (payload.imageFile instanceof File) {
    formData.append('image', payload.imageFile);
  }

  return formData;
}

export function getMigratableLocalHotels() {
  try {
    if (window.localStorage.getItem(MIGRATION_FLAG_KEY) === 'true') {
      return [];
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return [];
    return parsed.filter(
      (item) => item && typeof item === 'object' && typeof item.title === 'string'
    );
  } catch {
    return [];
  }
}

export function markLocalMigrationCompleted() {
  try {
    window.localStorage.setItem(MIGRATION_FLAG_KEY, 'true');
  } catch {
    // Ignore storage errors
  }
}

export const hotelService = {
  async fetchHotels(params = {}) {
    try {
      const queryParams = {};
      if (params.search && params.search.trim()) {
        queryParams.search = params.search.trim();
      }
      if (params.minPrice !== '' && params.minPrice !== undefined) {
        queryParams.minPrice = params.minPrice;
      }
      if (params.maxPrice !== '' && params.maxPrice !== undefined) {
        queryParams.maxPrice = params.maxPrice;
      }
      if (params.category && params.category !== 'All Hotels') {
        queryParams.category = params.category;
      }
      if (Array.isArray(params.propertyTypes) && params.propertyTypes.length > 0) {
        queryParams.propertyTypes = params.propertyTypes.join(',');
      }
      if (params.minRating !== null && params.minRating !== undefined) {
        queryParams.minRating = params.minRating;
      }
      if (params.sortBy) {
        queryParams.sortBy = params.sortBy;
      }
      queryParams.page = params.page || 1;
      queryParams.limit = params.limit || 5;

      const response = await apiClient.get('/hotels', { params: queryParams });
      return response.data;
    } catch (error) {
      throw new Error(
        extractApiError(error, 'Failed to fetch hotels from server.')
      );
    }
  },

  async fetchHotelById(id) {
    try {
      const response = await apiClient.get(`/hotels/${id}`);
      return response.data.hotel;
    } catch (error) {
      throw new Error(extractApiError(error, 'Hotel not found.'));
    }
  },

  async createHotel(payload) {
    try {
      const formData = buildHotelFormData(payload);
      const response = await apiClient.post('/hotels', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data.hotel;
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to create hotel.'));
    }
  },

  async updateHotel(id, payload) {
    try {
      const formData = buildHotelFormData(payload);
      const response = await apiClient.put(`/hotels/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data.hotel;
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to update hotel.'));
    }
  },

  async deleteHotel(id) {
    try {
      await apiClient.delete(`/hotels/${id}`);
      return id;
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to delete hotel.'));
    }
  },

  async migrateLocalHotels(hotels) {
    try {
      const response = await apiClient.post('/hotels/migrate', { hotels });
      markLocalMigrationCompleted();
      return response.data;
    } catch (error) {
      throw new Error(
        extractApiError(
          error,
          'Failed to import Local Storage hotels to PostgreSQL.'
        )
      );
    }
  },

  async fetchHotelRecords(hotelId) {
    try {
      const response = await apiClient.get(`/hotels/${hotelId}/records`);
      return response.data.records || [];
    } catch (error) {
      throw new Error(
        extractApiError(error, 'Failed to load hotel records.')
      );
    }
  },

  async createHotelRecord(hotelId, payload) {
    try {
      const response = await apiClient.post(`/hotels/${hotelId}/records`, payload);
      return response.data.record;
    } catch (error) {
      throw new Error(
        extractApiError(error, 'Failed to add hotel record.')
      );
    }
  },

  async updateHotelRecord(hotelId, recordId, payload) {
    try {
      const response = await apiClient.put(
        `/hotels/${hotelId}/records/${recordId}`,
        payload
      );
      return response.data.record;
    } catch (error) {
      throw new Error(
        extractApiError(error, 'Failed to update hotel record.')
      );
    }
  },

  async deleteHotelRecord(hotelId, recordId) {
    try {
      await apiClient.delete(`/hotels/${hotelId}/records/${recordId}`);
      return recordId;
    } catch (error) {
      throw new Error(
        extractApiError(error, 'Failed to delete hotel record.')
      );
    }
  },
};
