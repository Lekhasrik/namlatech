import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import Footer from '../../components/Footer/Footer';
import Header from '../../components/Header/Header';
import {
  clearAuthErrors,
  registerManagerAccount,
  selectAuthError,
  selectAuthFieldErrors,
  selectAuthLoading,
} from '../../features/auth/authSlice';
import { showNotification } from '../../features/hotels/hotelsSlice';
import { authService } from '../../services/authService';

const DUPLICATE_HOTEL_MSG =
  'This hotel is already registered. Please contact the hotel administrator or log in if you are already an approved manager.';

function RegisterManager() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const authLoading = useSelector(selectAuthLoading);
  const authError = useSelector(selectAuthError);
  const serverFieldErrors = useSelector(selectAuthFieldErrors);

  const [values, setValues] = useState({
    fullName: '',
    email: '',
    phone: '',
    hotelName: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [checkingHotel, setCheckingHotel] = useState(false);
  const [hotelAlreadyExists, setHotelAlreadyExists] = useState(false);

  useEffect(() => {
    return () => {
      dispatch(clearAuthErrors());
    };
  }, [dispatch]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (name === 'hotelName') {
      setHotelAlreadyExists(false);
    }
  };

  const checkDuplicateHotelName = async (rawName) => {
    const trimmed = String(rawName || '').trim();
    if (trimmed.length < 2) return false;
    setCheckingHotel(true);
    try {
      const check = await authService.checkHotelAvailability(trimmed);
      if (!check.available) {
        setHotelAlreadyExists(true);
        setErrors((prev) => ({
          ...prev,
          hotelName: check.message || DUPLICATE_HOTEL_MSG,
        }));
        return true;
      }
      setHotelAlreadyExists(false);
      return false;
    } catch {
      return false;
    } finally {
      setCheckingHotel(false);
    }
  };

  const validate = () => {
    const next = {};
    if (!values.fullName.trim() || values.fullName.trim().length < 2) {
      next.fullName = 'Full name must be at least 2 characters.';
    }
    if (
      !values.email.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())
    ) {
      next.email = 'Please enter a valid email address.';
    }
    if (!values.phone.trim() || values.phone.trim().length < 7) {
      next.phone = 'Please enter a valid phone number.';
    }
    if (!values.hotelName.trim() || values.hotelName.trim().length < 2) {
      next.hotelName = 'Hotel name must be at least 2 characters.';
    }
    if (!values.password || values.password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
    }
    if (!values.confirmPassword) {
      next.confirmPassword = 'Please confirm your password.';
    } else if (values.confirmPassword !== values.password) {
      next.confirmPassword = 'Passwords do not match.';
    }
    return next;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const exists = await checkDuplicateHotelName(values.hotelName);
    if (exists) {
      return;
    }

    try {
      const result = await dispatch(
        registerManagerAccount({
          ...values,
          hotelName: values.hotelName.trim(),
        })
      ).unwrap();
      dispatch(
        showNotification({
          type: 'success',
          message:
            result.message ||
            'Manager request submitted! Pending Admin approval.',
        })
      );
      navigate('/login?role=MANAGER', {
        state: {
          registrationMessage:
            'Your Manager registration request has been sent to the Admin and is currently PENDING approval.',
        },
      });
    } catch (err) {
      if (
        err?.fieldErrors?.hotelName ||
        err?.message === DUPLICATE_HOTEL_MSG
      ) {
        setHotelAlreadyExists(true);
      }
    }
  };

  const mergedErrors = { ...serverFieldErrors, ...errors };
  const showDuplicateLoginOption =
    hotelAlreadyExists ||
    mergedErrors.hotelName === DUPLICATE_HOTEL_MSG ||
    authError === DUPLICATE_HOTEL_MSG;

  return (
    <div className="page-shell">
      <Helmet>
        <title>Hotel Manager Registration | NAMLAtech Hotels</title>
        <meta
          name="description"
          content="Submit a Hotel Manager registration request for your hotel."
        />
      </Helmet>

      <Header
        isAuthPage
        bannerTitle="Hotel Manager Registration"
        breadcrumbs={[
          { label: 'Login', to: '/login?role=MANAGER' },
          { label: 'Manager Registration' },
        ]}
      />

      <main className="main-content-area">
        <div className="container form-page-container">
          <form className="hotel-form-card" onSubmit={handleSubmit} noValidate>
            <div className="hotel-form-header">
              <div>
                <h2 className="hotel-form-heading">
                  Register as Hotel Manager
                </h2>
                <p className="hotel-form-subheading">
                  Submit your details and enter your hotel name. Admin approval
                  is required before you can log in.
                </p>
              </div>
              <Link to="/login?role=MANAGER" className="btn-outline-secondary">
                &larr; Back to Login
              </Link>
            </div>

            {authError && (
              <div className="form-submit-alert" role="alert">
                <div>{authError}</div>
                {showDuplicateLoginOption && (
                  <div style={{ marginTop: '8px' }}>
                    <Link
                      to="/login?role=MANAGER"
                      className="btn-outline-primary-sm"
                    >
                      Go to Login
                    </Link>
                  </div>
                )}
              </div>
            )}

            <div className="hotel-form-grid">
              <div className="form-group form-group--full">
                <label htmlFor="mgr-full-name" className="form-label">
                  Full Name <span className="required-mark">*</span>
                </label>
                <input
                  id="mgr-full-name"
                  name="fullName"
                  type="text"
                  value={values.fullName}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  className={`form-control ${
                    mergedErrors.fullName ? 'is-invalid' : ''
                  }`}
                />
                {mergedErrors.fullName && (
                  <p className="form-error-text" role="alert">
                    {mergedErrors.fullName}
                  </p>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="mgr-email" className="form-label">
                  Email Address <span className="required-mark">*</span>
                </label>
                <input
                  id="mgr-email"
                  name="email"
                  type="email"
                  value={values.email}
                  onChange={handleChange}
                  placeholder="manager@hotel.com"
                  className={`form-control ${
                    mergedErrors.email ? 'is-invalid' : ''
                  }`}
                />
                {mergedErrors.email && (
                  <p className="form-error-text" role="alert">
                    {mergedErrors.email}
                  </p>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="mgr-phone" className="form-label">
                  Phone Number <span className="required-mark">*</span>
                </label>
                <input
                  id="mgr-phone"
                  name="phone"
                  type="tel"
                  value={values.phone}
                  onChange={handleChange}
                  placeholder="+91 98765 43210"
                  className={`form-control ${
                    mergedErrors.phone ? 'is-invalid' : ''
                  }`}
                />
                {mergedErrors.phone && (
                  <p className="form-error-text" role="alert">
                    {mergedErrors.phone}
                  </p>
                )}
              </div>

              <div className="form-group form-group--full">
                <label htmlFor="mgr-hotel-name" className="form-label">
                  Hotel Name <span className="required-mark">*</span>
                </label>
                <input
                  id="mgr-hotel-name"
                  name="hotelName"
                  type="text"
                  value={values.hotelName}
                  onChange={handleChange}
                  onBlur={() => checkDuplicateHotelName(values.hotelName)}
                  placeholder="Enter your hotel name"
                  className={`form-control ${
                    mergedErrors.hotelName ? 'is-invalid' : ''
                  }`}
                />
                {mergedErrors.hotelName && (
                  <div className="form-error-text" role="alert">
                    <span>{mergedErrors.hotelName}</span>
                    {showDuplicateLoginOption && (
                      <div style={{ marginTop: '6px' }}>
                        <Link
                          to="/login?role=MANAGER"
                          className="auth-inline-link"
                        >
                          Login as Approved Manager &rarr;
                        </Link>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="mgr-password" className="form-label">
                  Password <span className="required-mark">*</span>
                </label>
                <input
                  id="mgr-password"
                  name="password"
                  type="password"
                  value={values.password}
                  onChange={handleChange}
                  placeholder="Minimum 6 characters"
                  className={`form-control ${
                    mergedErrors.password ? 'is-invalid' : ''
                  }`}
                />
                {mergedErrors.password && (
                  <p className="form-error-text" role="alert">
                    {mergedErrors.password}
                  </p>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="mgr-confirm-password" className="form-label">
                  Confirm Password <span className="required-mark">*</span>
                </label>
                <input
                  id="mgr-confirm-password"
                  name="confirmPassword"
                  type="password"
                  value={values.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-enter password"
                  className={`form-control ${
                    mergedErrors.confirmPassword ? 'is-invalid' : ''
                  }`}
                />
                {mergedErrors.confirmPassword && (
                  <p className="form-error-text" role="alert">
                    {mergedErrors.confirmPassword}
                  </p>
                )}
              </div>
            </div>

            <div className="hotel-form-footer">
              <Link to="/login?role=MANAGER" className="btn-outline-secondary">
                Already approved? Login
              </Link>
              <button
                type="submit"
                className="btn-primary-blue hotel-form-submit"
                disabled={authLoading}
              >
                {authLoading
                  ? 'Submitting...'
                  : 'Submit Manager Request'}
              </button>
            </div>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default RegisterManager;
