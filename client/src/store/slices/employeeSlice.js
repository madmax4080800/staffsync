import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api, { extractErrorMessage } from '../../services/api';

export const fetchEmployees = createAsyncThunk(
  'employees/fetchAll',
  async (params = {}, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/employees', { params });
      return data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Failed to fetch employees.'));
    }
  }
);

export const fetchManagers = createAsyncThunk(
  'employees/fetchManagers',
  async (params = { page: 1, limit: 50 }, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/managers', { params });
      return data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Failed to fetch managers.'));
    }
  }
);

export const fetchMyTeam = createAsyncThunk(
  'employees/fetchMyTeam',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/managers/team');
      return data.data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Failed to fetch team.'));
    }
  }
);

export const createEmployee = createAsyncThunk(
  'employees/create',
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/employees', payload);
      return data.data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Failed to create employee.'));
    }
  }
);

export const updateEmployee = createAsyncThunk(
  'employees/update',
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      const { data } = await api.put(`/employees/${id}`, payload);
      return data.data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Failed to update employee.'));
    }
  }
);

export const deleteEmployee = createAsyncThunk(
  'employees/delete',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/employees/${id}`);
      return id;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Failed to delete employee.'));
    }
  }
);

export const updatePerformanceScore = createAsyncThunk(
  'employees/updatePerformance',
  async ({ id, performanceScore }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/employees/${id}/performance`, { performanceScore });
      return data.data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Failed to update performance score.'));
    }
  }
);

export const createManager = createAsyncThunk(
  'employees/createManager',
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/managers', payload);
      return data.data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Failed to create manager.'));
    }
  }
);

export const deleteManager = createAsyncThunk(
  'employees/deleteManager',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/managers/${id}`);
      return id;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Failed to delete manager.'));
    }
  }
);

export const fetchAnalytics = createAsyncThunk(
  'employees/fetchAnalytics',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/analytics/overview');
      return data.data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Failed to load analytics.'));
    }
  }
);

const employeeSlice = createSlice({
  name: 'employees',
  initialState: {
    items: [],
    pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
    managers: [],
    managersPagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
    myTeam: null,
    analytics: null,
    loading: false,
    error: null,
  },
  reducers: {
    clearEmployeeError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchEmployees.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchEmployees.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.data;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchEmployees.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchManagers.fulfilled, (state, action) => {
        state.managers = action.payload.data;
        state.managersPagination = action.payload.pagination;
      })
      .addCase(fetchMyTeam.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchMyTeam.fulfilled, (state, action) => {
        state.loading = false;
        state.myTeam = action.payload;
      })
      .addCase(fetchMyTeam.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createEmployee.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
        state.pagination.total += 1;
      })
      .addCase(updateEmployee.fulfilled, (state, action) => {
        const idx = state.items.findIndex((e) => e._id === action.payload._id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(deleteEmployee.fulfilled, (state, action) => {
        state.items = state.items.filter((e) => e._id !== action.payload);
        state.pagination.total = Math.max(0, state.pagination.total - 1);
      })
      .addCase(updatePerformanceScore.fulfilled, (state, action) => {
        const idx = state.items.findIndex((e) => e._id === action.payload._id);
        if (idx !== -1) state.items[idx].performanceScore = action.payload.performanceScore;
        if (state.myTeam?.teamMembers) {
          const mIdx = state.myTeam.teamMembers.findIndex((m) => m._id === action.payload._id);
          if (mIdx !== -1) {
            state.myTeam.teamMembers[mIdx].performanceScore = action.payload.performanceScore;
          }
        }
      })
      .addCase(createManager.fulfilled, (state, action) => {
        state.managers.unshift(action.payload);
      })
      .addCase(deleteManager.fulfilled, (state, action) => {
        state.managers = state.managers.filter((m) => m._id !== action.payload);
      })
      .addCase(fetchAnalytics.fulfilled, (state, action) => {
        state.analytics = action.payload;
      });
  },
});

export const { clearEmployeeError } = employeeSlice.actions;
export default employeeSlice.reducer;
