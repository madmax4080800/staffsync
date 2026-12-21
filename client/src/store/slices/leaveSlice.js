import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api, { extractErrorMessage } from '../../services/api';

export const fetchLeaves = createAsyncThunk(
  'leaves/fetchList',
  async ({ scope = 'my', params = {} }, { rejectWithValue }) => {
    try {
      const endpoint =
        scope === 'hr' ? '/leaves' : scope === 'team' ? '/leaves/team' : '/leaves/my';
      const { data } = await api.get(endpoint, { params });
      return data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Failed to fetch leave requests.'));
    }
  }
);

export const applyLeave = createAsyncThunk(
  'leaves/apply',
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/leaves', payload);
      return data.data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Failed to apply for leave.'));
    }
  }
);

export const reviewLeave = createAsyncThunk(
  'leaves/review',
  async ({ id, status }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/leaves/${id}/review`, { status });
      return data.data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Failed to update leave request.'));
    }
  }
);

export const deleteLeave = createAsyncThunk(
  'leaves/delete',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/leaves/${id}`);
      return id;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Failed to delete leave request.'));
    }
  }
);

const leaveSlice = createSlice({
  name: 'leaves',
  initialState: {
    items: [],
    pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
    loading: false,
    error: null,
  },
  reducers: {
    clearLeaveError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLeaves.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchLeaves.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.data;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchLeaves.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(applyLeave.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
        state.pagination.total += 1;
      })
      .addCase(reviewLeave.fulfilled, (state, action) => {
        const idx = state.items.findIndex((i) => i._id === action.payload._id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(deleteLeave.fulfilled, (state, action) => {
        state.items = state.items.filter((i) => i._id !== action.payload);
        state.pagination.total = Math.max(0, state.pagination.total - 1);
      });
  },
});

export const { clearLeaveError } = leaveSlice.actions;
export default leaveSlice.reducer;
