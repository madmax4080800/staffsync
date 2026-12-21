import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import LoadingSpinner from './LoadingSpinner';

export const getDashboardPathByRole = (role) => {
  switch (role) {
    case 'hr':
      return '/hr/dashboard';
    case 'manager':
      return '/manager/dashboard';
    case 'employee':
    default:
      return '/employee/dashboard';
  }
};

const ProtectedRoute = ({ allowedRoles = [] }) => {
  const { isAuthenticated, user, initializing } = useSelector((state) => state.auth);
  const location = useLocation();

  if (initializing) {
    return <LoadingSpinner fullScreen label="Restoring your StaffSync session..." />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDashboardPathByRole(user.role)} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
