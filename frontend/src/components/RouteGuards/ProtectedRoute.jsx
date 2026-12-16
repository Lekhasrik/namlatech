import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, useLocation } from 'react-router-dom';
import {
  logoutUser,
  selectIsAuthenticated,
  selectUserRole,
} from '../../features/auth/authSlice';

export function getDashboardPathByRole() {
  return '/';
}

export function ProtectedRoute({ children }) {
  const dispatch = useDispatch();
  const location = useLocation();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const role = useSelector(selectUserRole);

  const isNonAdmin = isAuthenticated && role !== 'ADMIN';

  useEffect(() => {
    if (isNonAdmin) {
      dispatch(logoutUser());
    }
  }, [isNonAdmin, dispatch]);

  if (!isAuthenticated || isNonAdmin) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

export function PublicOnlyRoute({ children }) {
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const role = useSelector(selectUserRole);

  if (isAuthenticated && role === 'ADMIN') {
    return <Navigate to="/" replace />;
  }

  return children;
}
