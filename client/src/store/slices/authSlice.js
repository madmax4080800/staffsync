import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api, { extractErrorMessage } from '../../services/api';

const storedToken = localStorage.getItem('staffsync_token');
let storedUser = null;
try {
  storedUser = JSON.parse(localStorage.getItem('staffsync_user') || 'null');
} catch {
  storedUser = null;
}

export const loginUser = createAsyncThunk(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/auth/login', credentials);
      localStorage.setItem('staffsync_token', data.data.token);
      localStorage.setItem('staffsync_user', JSON.stringify(data.data.user));
      return data.data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Invalid email or password.'));
    }
  }
);

export const registerUser = createAsyncThunk(
  'auth/register',
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/auth/register', payload);
      localStorage.setItem('staffsync_token', data.data.token);
      localStorage.setItem('staffsync_user', JSON.stringify(data.data.user));
      return data.data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Registration failed.'));
    }
  }
);

export const fetchCurrentUser = createAsyncThunk(
  'auth/fetchMe',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/auth/me');
      localStorage.setItem('staffsync_user', JSON.stringify(data.data.user));
      return data.data;
    } catch (error) {
      localStorage.removeItem('staffsync_token');
      localStorage.removeItem('staffsync_user');
      return rejectWithValue(extractErrorMessage(error, 'Session expired.'));
    }
  }
);

export const updateMyProfile = createAsyncThunk(
  'auth/updateMyProfile',
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await api.put('/employees/me', payload);
      localStorage.setItem('staffsync_user', JSON.stringify(data.data.user));
      return data.data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, 'Failed to update profile.'));
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    token: storedToken || null,
    user: storedUser,
    profile: null,
    isAuthenticated: Boolean(storedToken && storedUser),
    loading: false,
    initializing: Boolean(storedToken),
    error: null,
  },
  reducers: {
    logout: (state) => {
      state.token = null;
      state.user = null;
      state.profile = null;
      state.isAuthenticated = false;
      state.error = null;
      localStorage.removeItem('staffsync_token');
      localStorage.removeItem('staffsync_user');
    },
    clearAuthError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
        state.profile = action.payload.profile;
        state.isAuthenticated = true;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
        state.profile = action.payload.profile;
        state.isAuthenticated = true;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchCurrentUser.pending, (state) => {
        state.initializing = true;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.initializing = false;
        state.user = action.payload.user;
        state.profile = action.payload.profile;
        state.isAuthenticated = true;
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.initializing = false;
        state.token = null;
        state.user = null;
        state.profile = null;
        state.isAuthenticated = false;
      })
      .addCase(updateMyProfile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateMyProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.profile = action.payload.profile;
      })
      .addCase(updateMyProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { logout, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
