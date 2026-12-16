import { Link, useNavigate } from 'react-router-dom';
import { resolveHotelImageUrl } from '../../services/hotelService';
import { handleHotelImageError } from '../../utils/imageFallback';

function renderStars(rating = 4.5) {
  const rounded = Math.round(rating);
  return Array.from({ length: 5 }, (_, index) => (
    <span
      key={index}
      className={index < rounded ? 'star-filled' : 'star-empty'}
      aria-hidden="true"
    >
      ★
    </span>
  ));
}

function HotelCard({ hotel, viewMode = 'list', onRequestDelete }) {
  const navigate = useNavigate();

  const handleCardClick = () => {
    navigate(`/hotels/${hotel.id}`);
  };

  const handleActionClick = (event) => {
    event.stopPropagation();
  };

  const formattedPrice = Number(hotel.price).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  const ratingValue = Number(hotel.rating || 4.5).toFixed(1);

  return (
    <article
      className={`hotel-card ${
        viewMode === 'grid' ? 'hotel-card--grid' : 'hotel-card--list'
      }`}
      onClick={handleCardClick}
    >
      <div className="hotel-card-image-wrap">
        <img
          src={resolveHotelImageUrl(hotel.image)}
          alt={`${hotel.title} exterior and guest rooms`}
          className="hotel-card-image"
          loading="lazy"
          onError={handleHotelImageError}
        />
      </div>

      <div className="hotel-card-body">
        <h2 className="hotel-card-title">
          <Link
            to={`/hotels/${hotel.id}`}
            onClick={handleActionClick}
            className="hotel-card-title-link"
          >
            {hotel.title}
          </Link>
        </h2>

        <div className="hotel-card-rating-row">
          <span
            className="hotel-stars"
            aria-label={`Rated ${ratingValue} out of 5 stars`}
          >
            {renderStars(hotel.rating)}
          </span>
          <span className="hotel-rating-score">{ratingValue}</span>
          {hotel.reviewCount ? (
            <span className="hotel-review-count">
              {hotel.reviewCount} reviews
            </span>
          ) : null}
          {hotel.location ? (
            <span className="hotel-location-chip">· {hotel.location}</span>
          ) : null}
        </div>

        <p className="hotel-card-description">{hotel.description}</p>

        <div className="hotel-card-meta-tags">
          {hotel.category && (
            <span className="hotel-meta-tag">{hotel.category}</span>
          )}
          <span className="hotel-meta-coords">
            Lat {Number(hotel.latitude).toFixed(2)}, Lng{' '}
            {Number(hotel.longitude).toFixed(2)}
          </span>
        </div>
      </div>

      <div className="hotel-card-aside" onClick={handleActionClick}>
        <div className="hotel-price-block">
          <div className="hotel-price-main">
            <span className="hotel-price-value">${formattedPrice}</span>
            <span className="hotel-price-unit">/ night</span>
          </div>
          <span className="hotel-price-perk">Free cancellation</span>
        </div>

        <div className="hotel-card-actions">
          <Link
            to={`/hotels/${hotel.id}`}
            className="btn-primary-blue hotel-btn-details"
          >
            VIEW DETAILS
          </Link>

          <div className="hotel-crud-actions">
            <Link
              to={`/hotels/edit/${hotel.id}`}
              className="btn-outline-secondary hotel-btn-edit"
              aria-label={`Edit ${hotel.title}`}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
              Edit
            </Link>

            <button
              type="button"
              className="btn-outline-danger hotel-btn-delete"
              onClick={() => onRequestDelete(hotel)}
              aria-label={`Delete ${hotel.title}`}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
              Delete
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export default HotelCard;
