import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api, { extractErrorMessage } from '../../services/api';

export const fetchTodayAttendance = createAsyncThunk(
  'attendance/fetchToday',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/attendance/today');
      return data.data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error));
    }
  }
);

export const checkIn = createAsyncThunk(
  'attendance/checkIn',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/attendance/check-in');
      return data.data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Check-in failed.'));
    }
  }
);

export const checkOut = createAsyncThunk(
  'attendance/checkOut',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/attendance/check-out');
      return data.data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Check-out failed.'));
    }
  }
);

export const fetchAttendance = createAsyncThunk(
  'attendance/fetchList',
  async ({ scope = 'my', params = {} }, { rejectWithValue }) => {
    try {
      const endpoint =
        scope === 'hr'
          ? '/attendance'
          : scope === 'team'
            ? '/attendance/team'
            : '/attendance/my';
      const { data } = await api.get(endpoint, { params });
      return data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Failed to load attendance records.'));
    }
  }
);

const attendanceSlice = createSlice({
  name: 'attendance',
  initialState: {
    today: null,
    items: [],
    pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
    loading: false,
    actionLoading: false,
    error: null,
  },
  reducers: {
    clearAttendanceError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTodayAttendance.fulfilled, (state, action) => {
        state.today = action.payload;
      })
      .addCase(checkIn.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(checkIn.fulfilled, (state, action) => {
        state.actionLoading = false;
        state.today = action.payload;
        state.items.unshift(action.payload);
      })
      .addCase(checkIn.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      })
      .addCase(checkOut.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(checkOut.fulfilled, (state, action) => {
        state.actionLoading = false;
        state.today = action.payload;
        const idx = state.items.findIndex((i) => i._id === action.payload._id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(checkOut.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      })
      .addCase(fetchAttendance.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAttendance.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.data;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchAttendance.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearAttendanceError } = attendanceSlice.actions;
export default attendanceSlice.reducer;
