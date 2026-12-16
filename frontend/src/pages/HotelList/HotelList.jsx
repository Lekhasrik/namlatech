import { useCallback, useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog';
import Footer from '../../components/Footer/Footer';
import Header from '../../components/Header/Header';
import HotelCard from '../../components/HotelCard/HotelCard';
import Pagination from '../../components/Pagination/Pagination';
import Sidebar from '../../components/Sidebar/Sidebar';
import {
  clearSearchQuery,
  deleteHotel,
  fetchHotels,
  migrateLocalHotels,
  resetFilters,
  selectFilters,
  selectHotelsError,
  selectHotelsStatus,
  selectPaginatedHotels,
  selectPagination,
  selectSafeCurrentPage,
  selectSearchQuery,
  selectSortBy,
  selectTotalFilteredCount,
  selectTotalPages,
  selectViewMode,
  setCurrentPage,
  setSortBy,
  setViewMode,
} from '../../features/hotels/hotelsSlice';
import {
  getMigratableLocalHotels,
  markLocalMigrationCompleted,
} from '../../services/hotelService';

function HotelList() {
  const dispatch = useDispatch();
  const hotels = useSelector(selectPaginatedHotels);
  const totalCount = useSelector(selectTotalFilteredCount);
  const currentPage = useSelector(selectSafeCurrentPage);
  const totalPages = useSelector(selectTotalPages);
  const pagination = useSelector(selectPagination);
  const status = useSelector(selectHotelsStatus);
  const error = useSelector(selectHotelsError);
  const sortBy = useSelector(selectSortBy);
  const viewMode = useSelector(selectViewMode);
  const searchQuery = useSelector(selectSearchQuery);
  const filters = useSelector(selectFilters);
  const dashboardPath = '/';

  const [hotelToDelete, setHotelToDelete] = useState(null);
  const [localHotelsToMigrate, setLocalHotelsToMigrate] = useState(() =>
    getMigratableLocalHotels()
  );
  const [isMigrating, setIsMigrating] = useState(false);

  const loadListings = useCallback(
    (overridePage) => {
      dispatch(
        fetchHotels({
          search: searchQuery,
          minPrice: filters.minPrice,
          maxPrice: filters.maxPrice,
          category: filters.category,
          propertyTypes: filters.propertyTypes,
          minRating: filters.minRating,
          sortBy,
          page: overridePage ?? pagination.currentPage,
          limit: pagination.itemsPerPage,
        })
      );
    },
    [
      dispatch,
      searchQuery,
      filters.minPrice,
      filters.maxPrice,
      filters.category,
      filters.propertyTypes,
      filters.minRating,
      sortBy,
      pagination.currentPage,
      pagination.itemsPerPage,
    ]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadListings();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [loadListings]);

  const handleConfirmDelete = async () => {
    if (!hotelToDelete) return;
    try {
      await dispatch(deleteHotel(hotelToDelete.id)).unwrap();
      setHotelToDelete(null);
      const nextPage =
        hotels.length === 1 && currentPage > 1 ? currentPage - 1 : currentPage;
      loadListings(nextPage);
    } catch {
      setHotelToDelete(null);
    }
  };

  const handleMigrateLocalStorage = async () => {
    if (localHotelsToMigrate.length === 0) return;
    setIsMigrating(true);
    try {
      await dispatch(migrateLocalHotels(localHotelsToMigrate)).unwrap();
      setLocalHotelsToMigrate([]);
      loadListings(1);
    } finally {
      setIsMigrating(false);
    }
  };

  const handleDismissMigration = () => {
    markLocalMigrationCompleted();
    setLocalHotelsToMigrate([]);
  };

  const hasPriceFilter =
    filters.minPrice !== '' || filters.maxPrice !== '';

  return (
    <div className="page-shell">
      <Helmet>
        <title>Hotels &amp; Stays | NAMLAtech Hotel Listing Application</title>
        <meta
          name="description"
          content="Browse, search, filter by price range, and manage curated hotel listings with NAMLAtech."
        />
      </Helmet>

      <Header
        bannerTitle="Hotels & Stays"
        breadcrumbs={[
          { label: 'Home', to: dashboardPath },
          { label: 'Hotels', to: dashboardPath },
          { label: filters.category || 'All Hotels' },
        ]}
      />

      <main className="main-content-area">
        <div className="container two-column-layout">
          <Sidebar />

          <section className="listings-column" aria-label="Hotel listings">
            {localHotelsToMigrate.length > 0 && (
              <div className="migration-banner" role="region" aria-label="Local Storage migration">
                <div className="migration-banner-text">
                  <strong>Existing Local Storage hotels detected</strong> (
                  {localHotelsToMigrate.length} record
                  {localHotelsToMigrate.length === 1 ? '' : 's'}). Import them
                  safely into PostgreSQL without creating duplicates.
                </div>
                <div className="migration-banner-actions">
                  <button
                    type="button"
                    className="btn-primary-blue btn-sm"
                    onClick={handleMigrateLocalStorage}
                    disabled={isMigrating}
                  >
                    {isMigrating ? 'Importing...' : 'Import to PostgreSQL'}
                  </button>
                  <button
                    type="button"
                    className="btn-outline-secondary btn-sm"
                    onClick={handleDismissMigration}
                    disabled={isMigrating}
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            {/* Results Toolbar */}
            <div className="listings-toolbar">
              <div className="listings-count">
                <strong>{totalCount}</strong>{' '}
                {totalCount === 1 ? 'Hotel found' : 'Hotels found'}
              </div>

              <div className="listings-toolbar-controls">
                <label htmlFor="sort-select" className="visually-hidden">
                  Sort hotels
                </label>
                <select
                  id="sort-select"
                  className="sort-select"
                  value={sortBy}
                  onChange={(e) => dispatch(setSortBy(e.target.value))}
                >
                  <option value="best_match">Best match</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="rating_desc">Top Rated</option>
                  <option value="name_asc">Name: A to Z</option>
                </select>

                <div
                  className="view-toggle-group"
                  role="group"
                  aria-label="Layout view toggle"
                >
                  <button
                    type="button"
                    className={`view-toggle-btn ${
                      viewMode === 'list' ? 'is-active' : ''
                    }`}
                    onClick={() => dispatch(setViewMode('list'))}
                    aria-label="List view"
                    aria-pressed={viewMode === 'list'}
                    title="List view"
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
                      <line x1="8" y1="6" x2="21" y2="6" />
                      <line x1="8" y1="12" x2="21" y2="12" />
                      <line x1="8" y1="18" x2="21" y2="18" />
                      <line x1="3" y1="6" x2="3.01" y2="6" />
                      <line x1="3" y1="12" x2="3.01" y2="12" />
                      <line x1="3" y1="18" x2="3.01" y2="18" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className={`view-toggle-btn ${
                      viewMode === 'grid' ? 'is-active' : ''
                    }`}
                    onClick={() => dispatch(setViewMode('grid'))}
                    aria-label="Grid view"
                    aria-pressed={viewMode === 'grid'}
                    title="Grid view"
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
                      <rect x="3" y="3" width="7" height="7" />
                      <rect x="14" y="3" width="7" height="7" />
                      <rect x="14" y="14" width="7" height="7" />
                      <rect x="3" y="14" width="7" height="7" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            {/* Active filter pills */}
            {(searchQuery.trim() ||
              filters.category !== 'All Hotels' ||
              hasPriceFilter ||
              filters.propertyTypes.length > 0 ||
              filters.minRating !== null) && (
              <div className="active-filters-bar">
                {searchQuery.trim() && (
                  <span className="active-filter-chip">
                    Search: &ldquo;{searchQuery.trim()}&rdquo;
                    <button
                      type="button"
                      onClick={() => dispatch(clearSearchQuery())}
                      aria-label="Remove search filter"
                    >
                      &times;
                    </button>
                  </span>
                )}
                {filters.category !== 'All Hotels' && (
                  <span className="active-filter-chip">
                    Category: {filters.category}
                  </span>
                )}
                {hasPriceFilter && (
                  <span className="active-filter-chip">
                    Price:{' '}
                    {filters.minPrice !== '' ? `$${filters.minPrice}` : '$0'} –{' '}
                    {filters.maxPrice !== '' ? `$${filters.maxPrice}` : 'Any'}
                  </span>
                )}
                {filters.minRating !== null && (
                  <span className="active-filter-chip">
                    Rating: {filters.minRating}+ Stars
                  </span>
                )}
                <button
                  type="button"
                  className="active-filters-clear-btn"
                  onClick={() => dispatch(resetFilters())}
                >
                  Clear all
                </button>
              </div>
            )}

            {/* Status States */}
            {status === 'loading' && (
              <div className="state-card">Loading hotel listings...</div>
            )}

            {status === 'failed' && (
              <div className="state-card state-card--error" role="alert">
                {error || 'Failed to load hotels.'}
              </div>
            )}

            {status !== 'loading' && totalCount === 0 && (
              <div className="empty-state-card">
                <h2>No hotels match your current filters</h2>
                <p>
                  Try clearing your search query or adjusting the price range and
                  category filters.
                </p>
                <div className="empty-state-actions">
                  <button
                    type="button"
                    className="btn-primary-blue"
                    onClick={() => dispatch(resetFilters())}
                  >
                    Reset Filters
                  </button>
                  <Link to="/hotels/add" className="btn-outline-secondary">
                    + Add New Hotel
                  </Link>
                </div>
              </div>
            )}

            {totalCount > 0 && (
              <>
                <div
                  className={
                    viewMode === 'grid'
                      ? 'hotel-cards-grid'
                      : 'hotel-cards-list'
                  }
                >
                  {hotels.map((hotel) => (
                    <HotelCard
                      key={hotel.id}
                      hotel={hotel}
                      viewMode={viewMode}
                      onRequestDelete={setHotelToDelete}
                    />
                  ))}
                </div>

                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={(page) => {
                    dispatch(setCurrentPage(page));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              </>
            )}
          </section>
        </div>
      </main>

      <Footer />

      <ConfirmDialog
        isOpen={Boolean(hotelToDelete)}
        title="Delete Hotel"
        message={
          hotelToDelete
            ? `Are you sure you want to delete "${hotelToDelete.title}"? This action removes the hotel from your saved listings.`
            : ''
        }
        confirmLabel="Delete Hotel"
        cancelLabel="Keep Hotel"
        onConfirm={handleConfirmDelete}
        onCancel={() => setHotelToDelete(null)}
      />
    </div>
  );
}

export default HotelList;
