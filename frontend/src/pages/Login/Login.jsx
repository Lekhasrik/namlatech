import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import Footer from '../../components/Footer/Footer';
import Header from '../../components/Header/Header';
import {
  clearAuthErrors,
  loginAccount,
  selectAuthError,
  selectAuthLoading,
} from '../../features/auth/authSlice';
import { showNotification } from '../../features/hotels/hotelsSlice';

function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [clientErrors, setClientErrors] = useState({});

  const authLoading = useSelector(selectAuthLoading);
  const authError = useSelector(selectAuthError);

  useEffect(() => {
    return () => {
      dispatch(clearAuthErrors());
    };
  }, [dispatch]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = {};
    if (!email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    }

    if (Object.keys(errors).length > 0) {
      setClientErrors(errors);
      return;
    }

    setClientErrors({});
    try {
      const result = await dispatch(
        loginAccount({
          email: email.trim(),
          password,
          loginAs: 'ADMIN',
        })
      ).unwrap();

      dispatch(
        showNotification({
          type: 'success',
          message: `Welcome back, ${result.user.fullName}!`,
        })
      );

      navigate('/', { replace: true });
    } catch {
      // Handled by authSlice error state
    }
  };

  return (
    <div className="page-shell">
      <Helmet>
        <title>Admin Login | NAMLAtech Hotels</title>
        <meta
          name="description"
          content="Sign in with Admin credentials to manage hotels in the NAMLAtech Hotel Management System."
        />
      </Helmet>

      <Header
        isAuthPage
        bannerTitle="Admin Control Login"
        breadcrumbs={[
          { label: 'Home', to: '/login' },
          { label: 'Admin Login' },
        ]}
      />

      <main className="main-content-area">
        <div className="container auth-page-container">
          <div className="hotel-form-card auth-card">
            <div className="auth-card-header">
              <h2 className="hotel-form-heading">Admin Login</h2>
              <p className="hotel-form-subheading">
                Sign in with your Admin credentials to view, add, edit, and
                manage all hotel listings.
              </p>
            </div>

            {authError && (
              <div className="form-submit-alert" role="alert">
                {authError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="auth-form">
              <div className="form-group">
                <label htmlFor="login-email" className="form-label">
                  Email Address <span className="required-mark">*</span>
                </label>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setClientErrors((prev) => ({ ...prev, email: '' }));
                  }}
                  placeholder="admin@gmail.com"
                  className={`form-control ${
                    clientErrors.email ? 'is-invalid' : ''
                  }`}
                />
                {clientErrors.email && (
                  <p className="form-error-text" role="alert">
                    {clientErrors.email}
                  </p>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="login-password" className="form-label">
                  Password <span className="required-mark">*</span>
                </label>
                <input
                  id="login-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setClientErrors((prev) => ({ ...prev, password: '' }));
                  }}
                  placeholder="Enter your password"
                  className={`form-control ${
                    clientErrors.password ? 'is-invalid' : ''
                  }`}
                />
                {clientErrors.password && (
                  <p className="form-error-text" role="alert">
                    {clientErrors.password}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="btn-primary-blue auth-submit-btn"
                disabled={authLoading}
              >
                {authLoading ? 'Signing in...' : 'Login as Admin'}
              </button>
            </form>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default Login;
