import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import employeeReducer from './slices/employeeSlice';
import attendanceReducer from './slices/attendanceSlice';
import leaveReducer from './slices/leaveSlice';
import announcementReducer from './slices/announcementSlice';
import trainingReducer from './slices/trainingSlice';
import notificationReducer from './slices/notificationSlice';

const store = configureStore({
  reducer: {
    auth: authReducer,
    employees: employeeReducer,
    attendance: attendanceReducer,
    leaves: leaveReducer,
    announcements: announcementReducer,
    trainings: trainingReducer,
    notifications: notificationReducer,
  },
  devTools: import.meta.env.DEV,
});

export default store;
