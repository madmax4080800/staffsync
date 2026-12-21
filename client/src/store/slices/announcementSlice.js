import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api, { extractErrorMessage } from '../../services/api';

export const fetchAnnouncements = createAsyncThunk(
  'announcements/fetchAll',
  async (params = {}, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/announcements', { params });
      return data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Failed to fetch announcements.'));
    }
  }
);

export const createAnnouncement = createAsyncThunk(
  'announcements/create',
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/announcements', payload);
      return data.data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Failed to create announcement.'));
    }
  }
);

export const updateAnnouncement = createAsyncThunk(
  'announcements/update',
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      const { data } = await api.put(`/announcements/${id}`, payload);
      return data.data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Failed to update announcement.'));
    }
  }
);

export const deleteAnnouncement = createAsyncThunk(
  'announcements/delete',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/announcements/${id}`);
      return id;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Failed to delete announcement.'));
    }
  }
);

const announcementSlice = createSlice({
  name: 'announcements',
  initialState: {
    items: [],
    pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
    loading: false,
    error: null,
  },
  reducers: {
    clearAnnouncementError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAnnouncements.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAnnouncements.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.data;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchAnnouncements.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createAnnouncement.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
        state.pagination.total += 1;
      })
      .addCase(updateAnnouncement.fulfilled, (state, action) => {
        const idx = state.items.findIndex((i) => i._id === action.payload._id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(deleteAnnouncement.fulfilled, (state, action) => {
        state.items = state.items.filter((i) => i._id !== action.payload);
        state.pagination.total = Math.max(0, state.pagination.total - 1);
      });
  },
});

export const { clearAnnouncementError } = announcementSlice.actions;
export default announcementSlice.reducer;
