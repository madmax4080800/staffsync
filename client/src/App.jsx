import React, { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import ProtectedRoute, { getDashboardPathByRole } from './components/ProtectedRoute';
import AppLayout from './components/AppLayout';
import LoadingSpinner from './components/LoadingSpinner';
import { fetchCurrentUser, logout } from './store/slices/authSlice';

// Public pages
const LandingPage = lazy(() => import('./pages/LandingPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));

// Role Dashboards
const EmployeeDashboard = lazy(() => import('./pages/EmployeeDashboard'));
const ManagerDashboard = lazy(() => import('./pages/ManagerDashboard'));
const HrDashboard = lazy(() => import('./pages/HrDashboard'));

// Shared Protected Pages
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const AttendancePage = lazy(() => import('./pages/AttendancePage'));
const LeavesPage = lazy(() => import('./pages/LeavesPage'));
const AnnouncementsPage = lazy(() => import('./pages/AnnouncementsPage'));
const TrainingsPage = lazy(() => import('./pages/TrainingsPage'));

const DashboardRedirect = () => {
  const { user } = useSelector((state) => state.auth);
  return <Navigate to={getDashboardPathByRole(user?.role)} replace />;
};

function App() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { token } = useSelector((state) => state.auth);

  useEffect(() => {
    if (token) {
      dispatch(fetchCurrentUser());
    }
  }, [dispatch, token]);

  useEffect(() => {
    const handleUnauthorized = () => {
      dispatch(logout());
      navigate('/login', { replace: true });
    };
    window.addEventListener('staffsync:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('staffsync:unauthorized', handleUnauthorized);
  }, [dispatch, navigate]);

  return (
    <Suspense fallback={<LoadingSpinner fullScreen label="Loading StaffSync..." />}>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Protected Workspace */}
        <Route element={<ProtectedRoute allowedRoles={['employee', 'manager', 'hr']} />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardRedirect />} />

            {/* Role-specific Dashboards */}
            <Route element={<ProtectedRoute allowedRoles={['employee']} />}>
              <Route path="/employee/dashboard" element={<EmployeeDashboard />} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={['manager']} />}>
              <Route path="/manager/dashboard" element={<ManagerDashboard />} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={['hr']} />}>
              <Route path="/hr/dashboard" element={<HrDashboard />} />
            </Route>

            {/* Shared Feature Pages */}
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/attendance" element={<AttendancePage />} />
            <Route path="/leaves" element={<LeavesPage />} />
            <Route path="/announcements" element={<AnnouncementsPage />} />
            <Route path="/trainings" element={<TrainingsPage />} />
          </Route>
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;
