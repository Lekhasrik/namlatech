import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import Footer from '../../components/Footer/Footer';
import Header from '../../components/Header/Header';
import {
  clearAuthErrors,
  registerUserAccount,
  selectAuthError,
  selectAuthFieldErrors,
  selectAuthLoading,
} from '../../features/auth/authSlice';
import { showNotification } from '../../features/hotels/hotelsSlice';

function RegisterUser() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const authLoading = useSelector(selectAuthLoading);
  const authError = useSelector(selectAuthError);
  const serverFieldErrors = useSelector(selectAuthFieldErrors);

  const [values, setValues] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});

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
  };

  const validate = () => {
    const nextErrors = {};
    if (!values.fullName.trim() || values.fullName.trim().length < 2) {
      nextErrors.fullName = 'Full name must be at least 2 characters.';
    }
    if (!values.email.trim()) {
      nextErrors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!values.phone.trim() || values.phone.trim().length < 7) {
      nextErrors.phone = 'Please enter a valid phone number.';
    }
    if (!values.password || values.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }
    if (!values.confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your password.';
    } else if (values.confirmPassword !== values.password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }
    return nextErrors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    try {
      await dispatch(registerUserAccount(values)).unwrap();
      dispatch(
        showNotification({
          type: 'success',
          message: 'User registration successful! Please log in.',
        })
      );
      navigate('/login?role=USER', {
        state: {
          registrationMessage:
            'Your user account was created. Sign in below to browse hotels.',
        },
      });
    } catch {
      // Errors handled via authSlice
    }
  };

  const mergedErrors = { ...serverFieldErrors, ...errors };

  return (
    <div className="page-shell">
      <Helmet>
        <title>User Registration | NAMLAtech Hotels</title>
        <meta
          name="description"
          content="Register a new User account on NAMLAtech Hotel Management System."
        />
      </Helmet>

      <Header
        isAuthPage
        bannerTitle="User Registration"
        breadcrumbs={[
          { label: 'Login', to: '/login?role=USER' },
          { label: 'User Registration' },
        ]}
      />

      <main className="main-content-area">
        <div className="container form-page-container">
          <form className="hotel-form-card" onSubmit={handleSubmit} noValidate>
            <div className="hotel-form-header">
              <div>
                <h2 className="hotel-form-heading">Create User Account</h2>
                <p className="hotel-form-subheading">
                  Register as a User to browse hotel listings, search, filter, and
                  view full hotel details.
                </p>
              </div>
              <Link to="/login?role=USER" className="btn-outline-secondary">
                &larr; Back to Login
              </Link>
            </div>

            {authError && (
              <div className="form-submit-alert" role="alert">
                {authError}
              </div>
            )}

            <div className="hotel-form-grid">
              <div className="form-group form-group--full">
                <label htmlFor="user-full-name" className="form-label">
                  Full Name <span className="required-mark">*</span>
                </label>
                <input
                  id="user-full-name"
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
                <label htmlFor="user-email" className="form-label">
                  Email Address <span className="required-mark">*</span>
                </label>
                <input
                  id="user-email"
                  name="email"
                  type="email"
                  value={values.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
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
                <label htmlFor="user-phone" className="form-label">
                  Phone Number <span className="required-mark">*</span>
                </label>
                <input
                  id="user-phone"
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

              <div className="form-group">
                <label htmlFor="user-password" className="form-label">
                  Password <span className="required-mark">*</span>
                </label>
                <input
                  id="user-password"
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
                <label htmlFor="user-confirm-password" className="form-label">
                  Confirm Password <span className="required-mark">*</span>
                </label>
                <input
                  id="user-confirm-password"
                  name="confirmPassword"
                  type="password"
                  value={values.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-enter your password"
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
              <Link to="/login?role=USER" className="btn-outline-secondary">
                Already have an account? Login
              </Link>
              <button
                type="submit"
                className="btn-primary-blue hotel-form-submit"
                disabled={authLoading}
              >
                {authLoading ? 'Registering...' : 'Register as User'}
              </button>
            </div>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default RegisterUser;
