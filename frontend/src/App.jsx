import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, Route, Routes } from 'react-router-dom';
import Notification from './components/Notification/Notification';
import {
  ProtectedRoute,
  PublicOnlyRoute,
} from './components/RouteGuards/ProtectedRoute';
import {
  logoutUser,
  selectAuthToken,
  verifySession,
} from './features/auth/authSlice';
import AddHotel from './pages/AddHotel/AddHotel';
import EditHotel from './pages/EditHotel/EditHotel';
import HotelDetails from './pages/HotelDetails/HotelDetails';
import HotelList from './pages/HotelList/HotelList';
import Login from './pages/Login/Login';
import NotFound from './pages/NotFound/NotFound';
import { registerUnauthorizedHandler } from './services/apiClient';

function App() {
  const dispatch = useDispatch();
  const token = useSelector(selectAuthToken);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      dispatch(logoutUser());
    });
  }, [dispatch]);

  useEffect(() => {
    if (token) {
      dispatch(verifySession());
    }
  }, [dispatch, token]);

  return (
    <>
      <Notification />
      <Routes>
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <Login />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <HotelList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={<Navigate to="/" replace />}
        />
        <Route
          path="/hotels/add"
          element={
            <ProtectedRoute>
              <AddHotel />
            </ProtectedRoute>
          }
        />
        <Route
          path="/hotels/edit/:id"
          element={
            <ProtectedRoute>
              <EditHotel />
            </ProtectedRoute>
          }
        />
        <Route
          path="/hotels/:id"
          element={
            <ProtectedRoute>
              <HotelDetails />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

export default App;
