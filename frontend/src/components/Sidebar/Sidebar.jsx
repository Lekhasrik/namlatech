import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  resetFilters,
  resetPriceFilters,
  selectFilters,
  selectPropertyTypeCounts,
  selectSearchQuery,
  setCategoryFilter,
  setMinRatingFilter,
  setPriceFilters,
  togglePropertyTypeFilter,
} from '../../features/hotels/hotelsSlice';
import {
  HOTEL_CATEGORIES,
  HOTEL_PROPERTY_TYPES,
} from '../../services/sampleHotels';

const RATING_OPTIONS = [5, 4, 3];

function renderStarIcons(filledCount) {
  return Array.from({ length: 5 }, (_, index) => {
    const filled = index < filledCount;
    return (
      <span
        key={index}
        className={filled ? 'star-filled' : 'star-empty'}
        aria-hidden="true"
      >
        ★
      </span>
    );
  });
}

function Sidebar() {
  const dispatch = useDispatch();
  const filters = useSelector(selectFilters);
  const searchQuery = useSelector(selectSearchQuery);
  const typeCounts = useSelector(selectPropertyTypeCounts);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [openSections, setOpenSections] = useState({
    categories: true,
    propertyTypes: true,
    price: true,
    ratings: true,
  });

  const [minDraft, setMinDraft] = useState(filters.minPrice);
  const [maxDraft, setMaxDraft] = useState(filters.maxPrice);
  const [priceError, setPriceError] = useState('');

  useEffect(() => {
    setMinDraft(filters.minPrice);
    setMaxDraft(filters.maxPrice);
    setPriceError('');
  }, [filters.minPrice, filters.maxPrice]);

  const toggleSection = (key) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleApplyPrice = (event) => {
    event.preventDefault();
    const trimmedMin = String(minDraft).trim();
    const trimmedMax = String(maxDraft).trim();

    if (trimmedMin !== '' && Number(trimmedMin) < 0) {
      setPriceError('Minimum price cannot be negative.');
      return;
    }
    if (trimmedMax !== '' && Number(trimmedMax) < 0) {
      setPriceError('Maximum price cannot be negative.');
      return;
    }
    if (
      trimmedMin !== '' &&
      trimmedMax !== '' &&
      Number(trimmedMin) > Number(trimmedMax)
    ) {
      setPriceError('Minimum price cannot exceed maximum price.');
      return;
    }

    setPriceError('');
    dispatch(
      setPriceFilters({
        minPrice: trimmedMin,
        maxPrice: trimmedMax,
      })
    );
  };

  const handleResetPrice = () => {
    setMinDraft('');
    setMaxDraft('');
    setPriceError('');
    dispatch(resetPriceFilters());
  };

  const handleSliderChange = (event) => {
    const value = event.target.value;
    setMaxDraft(value);
    setPriceError('');
  };

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    filters.category !== 'All Hotels' ||
    filters.propertyTypes.length > 0 ||
    filters.minRating !== null ||
    filters.minPrice !== '' ||
    filters.maxPrice !== '';

  const activeFilterCount =
    (filters.category !== 'All Hotels' ? 1 : 0) +
    filters.propertyTypes.length +
    (filters.minRating !== null ? 1 : 0) +
    (filters.minPrice !== '' || filters.maxPrice !== '' ? 1 : 0);

  return (
    <aside className="sidebar-column" aria-label="Hotel filters">
      <button
        type="button"
        className="mobile-filter-toggle"
        onClick={() => setMobileOpen((prev) => !prev)}
        aria-expanded={mobileOpen}
        aria-controls="hotel-filter-panel"
      >
        <span className="mobile-filter-toggle-label">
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
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
          </svg>
          Filter Hotels
          {activeFilterCount > 0 && (
            <span className="filter-count-pill">{activeFilterCount}</span>
          )}
        </span>
        <span>{mobileOpen ? 'Hide' : 'Show'}</span>
      </button>

      <div
        id="hotel-filter-panel"
        className={`sidebar-panel ${mobileOpen ? 'is-open' : ''}`}
      >
        <div className="sidebar-card">
          {/* Categories */}
          <div className="filter-section">
            <button
              type="button"
              className="filter-section-header"
              onClick={() => toggleSection('categories')}
              aria-expanded={openSections.categories}
            >
              <span>Related categories</span>
              <span
                className={`chevron-icon ${
                  openSections.categories ? 'is-open' : ''
                }`}
                aria-hidden="true"
              >
                ^
              </span>
            </button>
            {openSections.categories && (
              <ul className="category-list">
                {HOTEL_CATEGORIES.map((category) => {
                  const isActive = filters.category === category;
                  return (
                    <li key={category}>
                      <button
                        type="button"
                        className={`category-btn ${isActive ? 'is-active' : ''}`}
                        onClick={() => dispatch(setCategoryFilter(category))}
                      >
                        {category}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Hotel Types */}
          <div className="filter-section">
            <button
              type="button"
              className="filter-section-header"
              onClick={() => toggleSection('propertyTypes')}
              aria-expanded={openSections.propertyTypes}
            >
              <span>Hotel types</span>
              <span
                className={`chevron-icon ${
                  openSections.propertyTypes ? 'is-open' : ''
                }`}
                aria-hidden="true"
              >
                ^
              </span>
            </button>
            {openSections.propertyTypes && (
              <div className="checkbox-filter-list">
                {HOTEL_PROPERTY_TYPES.map((type) => {
                  const checked = filters.propertyTypes.includes(type);
                  const count = typeCounts[type] || 0;
                  const inputId = `type-${type.replace(/\s+/g, '-').toLowerCase()}`;
                  return (
                    <label
                      key={type}
                      htmlFor={inputId}
                      className="checkbox-filter-row"
                    >
                      <span className="checkbox-left">
                        <input
                          id={inputId}
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            dispatch(togglePropertyTypeFilter(type))
                          }
                        />
                        <span>{type}</span>
                      </span>
                      <span className="count-badge">{count}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Price Range */}
          <div className="filter-section">
            <button
              type="button"
              className="filter-section-header"
              onClick={() => toggleSection('price')}
              aria-expanded={openSections.price}
            >
              <span>Price</span>
              <span
                className={`chevron-icon ${openSections.price ? 'is-open' : ''}`}
                aria-hidden="true"
              >
                ^
              </span>
            </button>
            {openSections.price && (
              <form className="price-filter-body" onSubmit={handleApplyPrice}>
                <div className="price-range-slider-wrap">
                  <input
                    type="range"
                    min="0"
                    max="1000"
                    step="10"
                    value={maxDraft === '' ? 500 : Math.min(1000, Number(maxDraft) || 0)}
                    onChange={handleSliderChange}
                    className="price-range-slider"
                    aria-label="Maximum nightly price slider"
                  />
                </div>

                <div className="price-inputs-grid">
                  <div className="price-input-group">
                    <label htmlFor="filter-min-price" className="price-input-label">
                      Min
                    </label>
                    <input
                      id="filter-min-price"
                      type="number"
                      min="0"
                      placeholder="$0"
                      value={minDraft}
                      onChange={(e) => setMinDraft(e.target.value)}
                      className="price-number-input"
                    />
                  </div>
                  <div className="price-input-group">
                    <label htmlFor="filter-max-price" className="price-input-label">
                      Max
                    </label>
                    <input
                      id="filter-max-price"
                      type="number"
                      min="0"
                      placeholder="$1,000"
                      value={maxDraft}
                      onChange={(e) => setMaxDraft(e.target.value)}
                      className="price-number-input"
                    />
                  </div>
                </div>

                {priceError && (
                  <p className="filter-error-msg" role="alert">
                    {priceError}
                  </p>
                )}

                <div className="price-actions">
                  <button type="submit" className="btn-apply-filter">
                    APPLY
                  </button>
                  <button
                    type="button"
                    className="btn-reset-filter"
                    onClick={handleResetPrice}
                  >
                    RESET
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Ratings */}
          <div className="filter-section">
            <button
              type="button"
              className="filter-section-header"
              onClick={() => toggleSection('ratings')}
              aria-expanded={openSections.ratings}
            >
              <span>Ratings</span>
              <span
                className={`chevron-icon ${
                  openSections.ratings ? 'is-open' : ''
                }`}
                aria-hidden="true"
              >
                ^
              </span>
            </button>
            {openSections.ratings && (
              <div className="rating-filter-list">
                {RATING_OPTIONS.map((stars) => {
                  const checked = filters.minRating === stars;
                  const ratingId = `rating-${stars}`;
                  return (
                    <label
                      key={stars}
                      htmlFor={ratingId}
                      className="rating-filter-row"
                    >
                      <input
                        id={ratingId}
                        type="checkbox"
                        checked={checked}
                        onChange={() => dispatch(setMinRatingFilter(stars))}
                      />
                      <span className="rating-stars-inline">
                        {renderStarIcons(stars)}
                      </span>
                      <span className="rating-label-text">
                        {stars === 5 ? '5.0' : `${stars}.0 & up`}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {hasActiveFilters && (
            <div className="filter-section filter-reset-all-wrap">
              <button
                type="button"
                className="btn-reset-all"
                onClick={() => dispatch(resetFilters())}
              >
                Reset All Filters
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
