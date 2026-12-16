import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { selectIsAdmin } from '../../features/auth/authSlice';
import {
  resetFilters,
  setCategoryFilter,
  setMinRatingFilter,
} from '../../features/hotels/hotelsSlice';

function Footer() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const isAdmin = useSelector(selectIsAdmin);
  const homePath = '/';
  const [email, setEmail] = useState('');
  const [subscribedMessage, setSubscribedMessage] = useState('');

  const handleCategoryJump = (category) => {
    dispatch(setCategoryFilter(category));
    navigate(isAdmin ? homePath : '/login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTopRatedJump = () => {
    dispatch(resetFilters());
    dispatch(setMinRatingFilter(4));
    navigate(isAdmin ? homePath : '/login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetJump = () => {
    dispatch(resetFilters());
    navigate(isAdmin ? homePath : '/login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNewsletterSubmit = (event) => {
    event.preventDefault();
    if (!email.trim()) return;
    setSubscribedMessage(`Subscribed ${email.trim()} to NAMLAtech updates.`);
    setEmail('');
  };

  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="container footer-grid">
          <div className="footer-brand-col">
            <div className="footer-brand-logo">NAMLAtech</div>
            <p className="footer-copyright">
              &copy; {new Date().getFullYear()} Copyright:
              <br />
              NAMLAtech Hotel Management
            </p>
          </div>

          <div className="footer-col">
            <h2 className="footer-heading">HOTEL DIRECTORY</h2>
            <ul className="footer-links">
              <li>
                <Link to={isAdmin ? homePath : '/login'} onClick={() => dispatch(resetFilters())}>
                  All Hotels
                </Link>
              </li>
              {isAdmin && (
                <li>
                  <Link to="/hotels/add">Add New Hotel</Link>
                </li>
              )}
              <li>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={() => handleCategoryJump('Beach Resorts')}
                >
                  Beach Resorts
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={() => handleCategoryJump('Mountain Lodges')}
                >
                  Mountain Lodges
                </button>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h2 className="footer-heading">INFORMATION</h2>
            <ul className="footer-links">
              <li>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={() => handleCategoryJump('City Boutique')}
                >
                  City Boutique
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={() => handleCategoryJump('Business Stays')}
                >
                  Business Stays
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={() => handleCategoryJump('Heritage Hotels')}
                >
                  Heritage Hotels
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={() => handleCategoryJump('Eco Retreats')}
                >
                  Eco Retreats
                </button>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h2 className="footer-heading">SUPPORT</h2>
            <ul className="footer-links">
              <li>
                <Link to={isAdmin ? homePath : '/login'}>Browse Listings</Link>
              </li>
              {isAdmin && (
                <li>
                  <Link to="/hotels/add">Register Property</Link>
                </li>
              )}
              <li>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={handleTopRatedJump}
                >
                  Top Rated Hotels
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={handleResetJump}
                >
                  Clear All Filters
                </button>
              </li>
            </ul>
          </div>

          <div className="footer-col footer-newsletter-col">
            <h2 className="footer-heading">NEWSLETTER</h2>
            <p className="footer-newsletter-text">
              Stay in touch with latest updates about our hotels and offers
            </p>
            <form
              className="footer-newsletter-form"
              onSubmit={handleNewsletterSubmit}
            >
              <input
                type="email"
                className="footer-newsletter-input"
                placeholder="Email"
                aria-label="Newsletter email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <button type="submit" className="footer-newsletter-btn">
                JOIN
              </button>
            </form>
            {subscribedMessage && (
              <p className="footer-newsletter-note" role="status">
                {subscribedMessage}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <div className="footer-badges" aria-label="Supported payment methods">
            <span className="payment-badge">VISA</span>
            <span className="payment-badge">MC</span>
            <span className="payment-badge">AMEX</span>
            <span className="payment-badge">PayPal</span>
          </div>
          <div className="footer-locale">English</div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
