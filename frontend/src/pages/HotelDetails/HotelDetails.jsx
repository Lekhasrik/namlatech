import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog';
import Footer from '../../components/Footer/Footer';
import Header from '../../components/Header/Header';
import HotelMap from '../../components/HotelMap/HotelMap';
import {
  deleteHotel,
  fetchHotelById,
  selectHotelById,
  selectSelectedHotelStatus,
} from '../../features/hotels/hotelsSlice';
import { resolveHotelImageUrl } from '../../services/hotelService';
import { formatCoordinate } from '../../utils/geo';
import { handleHotelImageError } from '../../utils/imageFallback';

function HotelDetails() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const hotel = useSelector(selectHotelById(id));
  const detailStatus = useSelector(selectSelectedHotelStatus);
  const dashboardPath = '/';

  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (!hotel && id) {
      dispatch(fetchHotelById(id));
    }
  }, [dispatch, hotel, id]);

  const handleConfirmDelete = async () => {
    if (!hotel) return;
    await dispatch(deleteHotel(hotel.id));
    setConfirmOpen(false);
    navigate(dashboardPath);
  };

  if (!hotel && detailStatus === 'loading') {
    return (
      <div className="page-shell">
        <Header
          bannerTitle="Hotel Details"
          breadcrumbs={[
            { label: 'Home', to: dashboardPath },
            { label: 'Hotels', to: dashboardPath },
            { label: 'Details' },
          ]}
        />
        <main className="main-content-area">
          <div className="container">
            <div className="state-card">Loading hotel details...</div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!hotel) {
    return (
      <div className="page-shell">
        <Helmet>
          <title>Hotel Not Found | NAMLAtech</title>
          <meta
            name="description"
            content="The requested hotel listing could not be found."
          />
        </Helmet>
        <Header
          bannerTitle="Hotel Not Found"
          breadcrumbs={[
            { label: 'Home', to: dashboardPath },
            { label: 'Hotels', to: dashboardPath },
            { label: 'Not Found' },
          ]}
        />
        <main className="main-content-area">
          <div className="container">
            <div className="empty-state-card">
              <h2>Hotel Not Found</h2>
              <p>
                The hotel listing &ldquo;{id}&rdquo; does not exist or may have
                been removed.
              </p>
              <div className="empty-state-actions">
                <Link to={dashboardPath} className="btn-primary-blue">
                  Back to Hotel List
                </Link>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const formattedPrice = Number(hotel.price).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  return (
    <div className="page-shell">
      <Helmet>
        <title>{hotel.title} | NAMLAtech Hotels</title>
        <meta
          name="description"
          content={`${hotel.title} — $${formattedPrice} per night. ${hotel.description.slice(
            0,
            135
          )}`}
        />
      </Helmet>

      <Header
        bannerTitle={hotel.title}
        breadcrumbs={[
          { label: 'Home', to: dashboardPath },
          { label: 'Hotels', to: dashboardPath },
          { label: hotel.title },
        ]}
      />

      <main className="main-content-area">
        <div className="container details-page-container">
          <div className="details-top-actions">
            <Link to={dashboardPath} className="btn-outline-secondary">
              &larr; Back to Hotel List
            </Link>

            <div className="details-action-pair">
              <Link
                to={`/hotels/edit/${hotel.id}`}
                className="btn-outline-secondary"
              >
                Edit Hotel
              </Link>
              <button
                type="button"
                className="btn-outline-danger"
                onClick={() => setConfirmOpen(true)}
              >
                Delete Hotel
              </button>
            </div>
          </div>

          <article className="hotel-detail-card">
            <div className="hotel-detail-media">
              <img
                src={resolveHotelImageUrl(hotel.image)}
                alt={`${hotel.title} property view`}
                className="hotel-detail-image"
                onError={handleHotelImageError}
              />
            </div>

            <div className="hotel-detail-info">
              <div className="hotel-detail-badges">
                {hotel.category && (
                  <span className="hotel-meta-tag">{hotel.category}</span>
                )}
                {hotel.propertyType && (
                  <span className="hotel-meta-tag">{hotel.propertyType}</span>
                )}
              </div>

              <h2 className="hotel-detail-title">{hotel.title}</h2>

              <div className="hotel-detail-rating-row">
                <span className="star-filled" aria-hidden="true">
                  ★★★★★
                </span>
                <strong>{Number(hotel.rating || 4.5).toFixed(1)}</strong>
                {hotel.reviewCount ? (
                  <span className="hotel-review-count">
                    ({hotel.reviewCount} reviews)
                  </span>
                ) : null}
                {hotel.location ? (
                  <span className="hotel-location-chip">· {hotel.location}</span>
                ) : null}
              </div>

              <div className="hotel-detail-price-box">
                <div>
                  <span className="hotel-detail-price">${formattedPrice}</span>
                  <span className="hotel-detail-price-unit"> / night</span>
                </div>
                <span className="hotel-price-perk">
                  Instant booking &middot; Free cancellation
                </span>
              </div>

              <div className="hotel-detail-description-block">
                <h3>About This Hotel</h3>
                <p>{hotel.description}</p>
              </div>

              <div className="hotel-detail-coords-grid">
                <div className="coord-box">
                  <span className="coord-label">Latitude</span>
                  <strong className="coord-value">
                    {formatCoordinate(hotel.latitude, 'N', 'S')} (
                    {Number(hotel.latitude).toFixed(4)})
                  </strong>
                </div>
                <div className="coord-box">
                  <span className="coord-label">Longitude</span>
                  <strong className="coord-value">
                    {formatCoordinate(hotel.longitude, 'E', 'W')} (
                    {Number(hotel.longitude).toFixed(4)})
                  </strong>
                </div>
              </div>
            </div>
          </article>

          <HotelMap
            latitude={hotel.latitude}
            longitude={hotel.longitude}
            hotelTitle={hotel.title}
          />
        </div>
      </main>

      <Footer />

      <ConfirmDialog
        isOpen={confirmOpen}
        title="Delete Hotel"
        message={`Are you sure you want to delete "${hotel.title}"? This action cannot be undone.`}
        confirmLabel="Delete Hotel"
        cancelLabel="Cancel"
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

export default HotelDetails;
