import {
  createAsyncThunk,
  createSelector,
  createSlice,
} from '@reduxjs/toolkit';
import { hotelService } from '../../services/hotelService';

export const fetchHotels = createAsyncThunk(
  'hotels/fetchHotels',
  async (params = {}, { rejectWithValue }) => {
    try {
      return await hotelService.fetchHotels(params);
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to load hotels.');
    }
  }
);

export const fetchHotelById = createAsyncThunk(
  'hotels/fetchHotelById',
  async (id, { rejectWithValue }) => {
    try {
      return await hotelService.fetchHotelById(id);
    } catch (error) {
      return rejectWithValue(error.message || 'Hotel not found.');
    }
  }
);

export const addHotel = createAsyncThunk(
  'hotels/addHotel',
  async (hotelPayload, { rejectWithValue }) => {
    try {
      return await hotelService.createHotel(hotelPayload);
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to add hotel.');
    }
  }
);

export const editHotel = createAsyncThunk(
  'hotels/editHotel',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      return await hotelService.updateHotel(id, data);
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to update hotel.');
    }
  }
);

export const deleteHotel = createAsyncThunk(
  'hotels/deleteHotel',
  async (id, { rejectWithValue }) => {
    try {
      return await hotelService.deleteHotel(id);
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to delete hotel.');
    }
  }
);

export const migrateLocalHotels = createAsyncThunk(
  'hotels/migrateLocalHotels',
  async (localHotels, { rejectWithValue }) => {
    try {
      return await hotelService.migrateLocalHotels(localHotels);
    } catch (error) {
      return rejectWithValue(
        error.message || 'Failed to migrate Local Storage hotels.'
      );
    }
  }
);

const initialState = {
  items: [],
  totalRecords: 0,
  totalPages: 1,
  propertyTypeCounts: {},
  selectedHotel: null,
  selectedHotelStatus: 'idle',
  selectedHotelError: null,
  status: 'idle',
  error: null,
  searchQuery: '',
  filters: {
    minPrice: '',
    maxPrice: '',
    category: 'All Hotels',
    propertyTypes: [],
    minRating: null,
  },
  sortBy: 'best_match',
  viewMode: 'list',
  pagination: {
    currentPage: 1,
    itemsPerPage: 5,
  },
  notification: null,
};

const hotelsSlice = createSlice({
  name: 'hotels',
  initialState,
  reducers: {
    setSearchQuery(state, action) {
      state.searchQuery = action.payload;
      state.pagination.currentPage = 1;
    },
    clearSearchQuery(state) {
      state.searchQuery = '';
      state.pagination.currentPage = 1;
    },
    setPriceFilters(state, action) {
      const { minPrice, maxPrice } = action.payload;
      state.filters.minPrice = minPrice;
      state.filters.maxPrice = maxPrice;
      state.pagination.currentPage = 1;
    },
    setCategoryFilter(state, action) {
      state.filters.category = action.payload;
      state.pagination.currentPage = 1;
    },
    togglePropertyTypeFilter(state, action) {
      const type = action.payload;
      const exists = state.filters.propertyTypes.includes(type);
      state.filters.propertyTypes = exists
        ? state.filters.propertyTypes.filter((t) => t !== type)
        : [...state.filters.propertyTypes, type];
      state.pagination.currentPage = 1;
    },
    setMinRatingFilter(state, action) {
      const rating = action.payload;
      state.filters.minRating =
        state.filters.minRating === rating ? null : rating;
      state.pagination.currentPage = 1;
    },
    resetFilters(state) {
      state.filters = {
        minPrice: '',
        maxPrice: '',
        category: 'All Hotels',
        propertyTypes: [],
        minRating: null,
      };
      state.searchQuery = '';
      state.pagination.currentPage = 1;
    },
    resetPriceFilters(state) {
      state.filters.minPrice = '';
      state.filters.maxPrice = '';
      state.pagination.currentPage = 1;
    },
    setSortBy(state, action) {
      state.sortBy = action.payload;
      state.pagination.currentPage = 1;
    },
    setViewMode(state, action) {
      state.viewMode = action.payload;
    },
    setCurrentPage(state, action) {
      const nextPage = Number(action.payload);
      if (!Number.isNaN(nextPage) && nextPage >= 1) {
        state.pagination.currentPage = nextPage;
      }
    },
    showNotification(state, action) {
      state.notification = {
        id: Date.now(),
        type: action.payload.type || 'success',
        message: action.payload.message,
      };
    },
    clearNotification(state) {
      state.notification = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchHotels.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchHotels.fulfilled, (state, action) => {
        state.status = 'succeeded';
        const payload = action.payload || {};
        state.items = Array.isArray(payload.hotels) ? payload.hotels : [];
        state.totalRecords = Number(payload.totalRecords ?? state.items.length);
        state.totalPages = Math.max(1, Number(payload.totalPages ?? 1));
        state.pagination.currentPage = Math.max(
          1,
          Number(payload.page ?? state.pagination.currentPage)
        );
        if (payload.propertyTypeCounts) {
          state.propertyTypeCounts = payload.propertyTypeCounts;
        }
      })
      .addCase(fetchHotels.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload || 'Unable to load hotel listings.';
      })
      .addCase(fetchHotelById.pending, (state) => {
        state.selectedHotelStatus = 'loading';
        state.selectedHotelError = null;
      })
      .addCase(fetchHotelById.fulfilled, (state, action) => {
        state.selectedHotelStatus = 'succeeded';
        state.selectedHotel = action.payload;
      })
      .addCase(fetchHotelById.rejected, (state, action) => {
        state.selectedHotelStatus = 'failed';
        state.selectedHotel = null;
        state.selectedHotelError = action.payload || 'Hotel not found.';
      })
      .addCase(addHotel.fulfilled, (state, action) => {
        state.items = [action.payload, ...state.items];
        state.totalRecords += 1;
        state.pagination.currentPage = 1;
        state.notification = {
          id: Date.now(),
          type: 'success',
          message: `"${action.payload.title}" was added successfully.`,
        };
      })
      .addCase(addHotel.rejected, (state, action) => {
        state.notification = {
          id: Date.now(),
          type: 'error',
          message: action.payload || 'Could not add hotel.',
        };
      })
      .addCase(editHotel.fulfilled, (state, action) => {
        const index = state.items.findIndex(
          (item) => String(item.id) === String(action.payload.id)
        );
        if (index !== -1) {
          state.items[index] = action.payload;
        }
        if (
          state.selectedHotel &&
          String(state.selectedHotel.id) === String(action.payload.id)
        ) {
          state.selectedHotel = action.payload;
        }
        state.notification = {
          id: Date.now(),
          type: 'success',
          message: `"${action.payload.title}" was updated successfully.`,
        };
      })
      .addCase(editHotel.rejected, (state, action) => {
        state.notification = {
          id: Date.now(),
          type: 'error',
          message: action.payload || 'Could not update hotel.',
        };
      })
      .addCase(deleteHotel.fulfilled, (state, action) => {
        const deletedId = String(action.payload);
        const deletedHotel =
          state.items.find((item) => String(item.id) === deletedId) ||
          (state.selectedHotel && String(state.selectedHotel.id) === deletedId
            ? state.selectedHotel
            : null);
        state.items = state.items.filter(
          (item) => String(item.id) !== deletedId
        );
        if (
          state.selectedHotel &&
          String(state.selectedHotel.id) === deletedId
        ) {
          state.selectedHotel = null;
        }
        state.totalRecords = Math.max(0, state.totalRecords - 1);
        state.totalPages = Math.max(
          1,
          Math.ceil(state.totalRecords / state.pagination.itemsPerPage)
        );
        if (state.pagination.currentPage > state.totalPages) {
          state.pagination.currentPage = state.totalPages;
        }
        state.notification = {
          id: Date.now(),
          type: 'success',
          message: deletedHotel
            ? `"${deletedHotel.title}" was deleted successfully.`
            : 'Hotel deleted successfully.',
        };
      })
      .addCase(deleteHotel.rejected, (state, action) => {
        state.notification = {
          id: Date.now(),
          type: 'error',
          message: action.payload || 'Could not delete hotel.',
        };
      })
      .addCase(migrateLocalHotels.fulfilled, (state, action) => {
        state.notification = {
          id: Date.now(),
          type: 'success',
          message:
            action.payload?.message ||
            'Local Storage hotels imported into PostgreSQL.',
        };
      })
      .addCase(migrateLocalHotels.rejected, (state, action) => {
        state.notification = {
          id: Date.now(),
          type: 'error',
          message:
            action.payload || 'Could not import Local Storage hotels.',
        };
      })
      .addMatcher(
        (action) => action.type === 'auth/logoutUser',
        () => initialState
      );
  },
});

export const {
  setSearchQuery,
  clearSearchQuery,
  setPriceFilters,
  setCategoryFilter,
  togglePropertyTypeFilter,
  setMinRatingFilter,
  resetFilters,
  resetPriceFilters,
  setSortBy,
  setViewMode,
  setCurrentPage,
  showNotification,
  clearNotification,
} = hotelsSlice.actions;

// Base selectors
export const selectHotelsState = (state) => state.hotels;
export const selectAllHotels = (state) => state.hotels.items;
export const selectHotelsStatus = (state) => state.hotels.status;
export const selectHotelsError = (state) => state.hotels.error;
export const selectSelectedHotel = (state) => state.hotels.selectedHotel;
export const selectSelectedHotelStatus = (state) =>
  state.hotels.selectedHotelStatus;
export const selectSelectedHotelError = (state) =>
  state.hotels.selectedHotelError;
export const selectSearchQuery = (state) => state.hotels.searchQuery;
export const selectFilters = (state) => state.hotels.filters;
export const selectSortBy = (state) => state.hotels.sortBy;
export const selectViewMode = (state) => state.hotels.viewMode;
export const selectPagination = (state) => state.hotels.pagination;
export const selectNotification = (state) => state.hotels.notification;

export const selectHotelById = (hotelId) =>
  createSelector(
    [selectAllHotels, selectSelectedHotel],
    (items, selectedHotel) => {
      const fromList = items.find(
        (hotel) => String(hotel.id) === String(hotelId)
      );
      if (fromList) return fromList;
      if (selectedHotel && String(selectedHotel.id) === String(hotelId)) {
        return selectedHotel;
      }
      return null;
    }
  );

export const selectPropertyTypeCounts = (state) =>
  state.hotels.propertyTypeCounts || {};

export const selectFilteredHotels = (state) => state.hotels.items;

export const selectTotalFilteredCount = (state) => state.hotels.totalRecords;

export const selectTotalPages = (state) => state.hotels.totalPages;

export const selectSafeCurrentPage = createSelector(
  [selectPagination, selectTotalPages],
  (pagination, totalPages) =>
    Math.min(Math.max(1, pagination.currentPage), totalPages)
);

export const selectPaginatedHotels = (state) => state.hotels.items;

export default hotelsSlice.reducer;
