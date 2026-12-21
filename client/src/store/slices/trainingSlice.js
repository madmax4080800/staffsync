import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api, { extractErrorMessage } from '../../services/api';

export const fetchTrainings = createAsyncThunk(
  'trainings/fetchAll',
  async (params = {}, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/trainings', { params });
      return data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Failed to fetch trainings.'));
    }
  }
);

export const createTraining = createAsyncThunk(
  'trainings/create',
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/trainings', payload);
      return data.data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Failed to create training.'));
    }
  }
);

export const updateTraining = createAsyncThunk(
  'trainings/update',
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      const { data } = await api.put(`/trainings/${id}`, payload);
      return data.data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Failed to update training.'));
    }
  }
);

export const deleteTraining = createAsyncThunk(
  'trainings/delete',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/trainings/${id}`);
      return id;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Failed to delete training.'));
    }
  }
);

const trainingSlice = createSlice({
  name: 'trainings',
  initialState: {
    items: [],
    pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
    loading: false,
    error: null,
  },
  reducers: {
    clearTrainingError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTrainings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTrainings.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.data;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchTrainings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createTraining.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
        state.pagination.total += 1;
      })
      .addCase(updateTraining.fulfilled, (state, action) => {
        const idx = state.items.findIndex((i) => i._id === action.payload._id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(deleteTraining.fulfilled, (state, action) => {
        state.items = state.items.filter((i) => i._id !== action.payload);
        state.pagination.total = Math.max(0, state.pagination.total - 1);
      });
  },
});

export const { clearTrainingError } = trainingSlice.actions;
export default trainingSlice.reducer;
