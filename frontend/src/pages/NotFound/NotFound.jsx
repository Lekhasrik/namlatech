import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import Footer from '../../components/Footer/Footer';
import Header from '../../components/Header/Header';

function NotFound() {
  return (
    <div className="page-shell">
      <Helmet>
        <title>Page Not Found | NAMLAtech Hotels</title>
        <meta
          name="description"
          content="The page you requested could not be found in the NAMLAtech Hotel Listing application."
        />
      </Helmet>

      <Header
        bannerTitle="Page Not Found"
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: '404 Not Found' },
        ]}
      />

      <main className="main-content-area">
        <div className="container">
          <div className="empty-state-card">
            <h2>404 — Page Not Found</h2>
            <p>
              The requested route does not exist. Use the buttons below to return
              to the hotel listings or add a new hotel.
            </p>
            <div className="empty-state-actions">
              <Link to="/" className="btn-primary-blue">
                Back to Hotel Listings
              </Link>
              <Link to="/hotels/add" className="btn-outline-secondary">
                + Add Hotel
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default NotFound;
