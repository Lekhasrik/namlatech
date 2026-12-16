import { useDispatch, useSelector } from 'react-redux';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  logoutUser,
  selectCurrentUser,
  selectIsAuthenticated,
} from '../../features/auth/authSlice';
import {
  selectTotalFilteredCount,
  showNotification,
} from '../../features/hotels/hotelsSlice';
import SearchBar from '../SearchBar/SearchBar';

function Header({
  isAuthPage = false,
  bannerTitle = 'Hotels & Stays',
  breadcrumbs = [{ label: 'Home', to: '/' }, { label: 'Hotels' }],
}) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const totalHotels = useSelector(selectTotalFilteredCount);
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const currentUser = useSelector(selectCurrentUser);
  const isAdminSession = isAuthenticated && currentUser?.role === 'ADMIN';

  const handleLogout = () => {
    dispatch(logoutUser());
    dispatch(
      showNotification({
        type: 'info',
        message: 'You have been logged out.',
      })
    );
    navigate('/login', { replace: true });
  };

  return (
    <header className="site-header">
      <div className="header-top">
        <div className="container header-top-inner">
          <Link
            to={isAdminSession ? '/' : '/login'}
            className="brand-logo"
            aria-label="NAMLAtech Hotels Home"
          >
            <span className="brand-mark">NAMLA</span>
            <span className="brand-sub">tech</span>
          </Link>

          {!isAuthPage && isAdminSession && <SearchBar />}

          <nav className="header-nav" aria-label="Primary navigation">
            {isAuthPage || !isAdminSession ? (
              <NavLink
                to="/login"
                className={({ isActive }) =>
                  `header-nav-link header-nav-link--primary ${
                    isActive ? 'is-active' : ''
                  }`
                }
              >
                Admin Login
              </NavLink>
            ) : (
              <>
                <NavLink
                  to="/"
                  end
                  className={({ isActive }) =>
                    `header-nav-link ${isActive ? 'is-active' : ''}`
                  }
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                    <polyline points="9 22 9 12 15 12 15 22" />
                  </svg>
                  <span>Hotels ({totalHotels})</span>
                </NavLink>

                <NavLink
                  to="/hotels/add"
                  className={({ isActive }) =>
                    `header-nav-link header-nav-link--primary ${
                      isActive ? 'is-active' : ''
                    }`
                  }
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                  <span>Add Hotel</span>
                </NavLink>

                <span
                  className="header-nav-link header-profile-chip"
                  title={currentUser?.fullName || 'Admin'}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <span className="header-user-name">
                    {currentUser?.fullName || 'Admin'}
                  </span>
                </span>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="header-nav-link header-logout-btn"
                >
                  Logout
                </button>
              </>
            )}
          </nav>
        </div>
      </div>

      <div className="header-banner">
        <div className="container">
          <h1 className="header-banner-title">{bannerTitle}</h1>
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <ol className="breadcrumb-list">
              {breadcrumbs.map((crumb, index) => {
                const isLast = index === breadcrumbs.length - 1;
                return (
                  <li key={`${crumb.label}-${index}`} className="breadcrumb-item">
                    {crumb.to && !isLast ? (
                      <Link to={crumb.to} className="breadcrumb-link">
                        {crumb.label}
                      </Link>
                    ) : (
                      <span
                        className={isLast ? 'breadcrumb-current' : ''}
                        aria-current={isLast ? 'page' : undefined}
                      >
                        {crumb.label}
                      </span>
                    )}
                    {!isLast && (
                      <span className="breadcrumb-sep" aria-hidden="true">
                        &gt;
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>
      </div>
    </header>
  );
}

export default Header;
