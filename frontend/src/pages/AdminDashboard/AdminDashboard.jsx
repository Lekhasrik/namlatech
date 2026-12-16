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
  showNotification,
} from '../../features/hotels/hotelsSlice';
import { adminService } from '../../services/adminService';

function AdminDashboard() {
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

  const [activeTab, setActiveTab] = useState('hotels');
  const [hotelToDelete, setHotelToDelete] = useState(null);

  const [adminData, setAdminData] = useState({
    stats: {
      totalHotels: 0,
      totalManagers: 0,
      pendingRequestsCount: 0,
      totalUsers: 0,
      unreadNotificationsCount: 0,
    },
    requests: [],
    managers: [],
    users: [],
    notifications: [],
    hotelOptions: [],
  });
  const [adminLoading, setAdminLoading] = useState(true);
  const [actionBusyId, setActionBusyId] = useState(null);
  const [managerDrafts, setManagerDrafts] = useState({});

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

  const loadAdminOverview = useCallback(async () => {
    try {
      const data = await adminService.fetchDashboard();
      setAdminData(data);
      const drafts = {};
      for (const mgr of data.managers || []) {
        drafts[mgr.id] = {
          status: mgr.status,
          assignedHotelId: mgr.assignedHotelId ? String(mgr.assignedHotelId) : '',
        };
      }
      setManagerDrafts(drafts);
    } catch (err) {
      dispatch(
        showNotification({
          type: 'error',
          message: err.message || 'Unable to load Admin dashboard data.',
        })
      );
    } finally {
      setAdminLoading(false);
    }
  }, [dispatch]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadListings();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadListings]);

  useEffect(() => {
    loadAdminOverview();
  }, [loadAdminOverview]);

  const handleConfirmDelete = async () => {
    if (!hotelToDelete) return;
    try {
      await dispatch(deleteHotel(hotelToDelete.id)).unwrap();
      setHotelToDelete(null);
      const nextPage =
        hotels.length === 1 && currentPage > 1 ? currentPage - 1 : currentPage;
      loadListings(nextPage);
      loadAdminOverview();
    } catch {
      setHotelToDelete(null);
    }
  };

  const handleApproveRequest = async (requestId) => {
    setActionBusyId(`req-${requestId}`);
    try {
      const res = await adminService.approveRequest(requestId);
      dispatch(showNotification({ type: 'success', message: res.message }));
      await loadAdminOverview();
      loadListings();
    } catch (err) {
      dispatch(showNotification({ type: 'error', message: err.message }));
    } finally {
      setActionBusyId(null);
    }
  };

  const handleRejectRequest = async (requestId) => {
    setActionBusyId(`req-${requestId}`);
    try {
      const res = await adminService.rejectRequest(requestId);
      dispatch(showNotification({ type: 'info', message: res.message }));
      await loadAdminOverview();
    } catch (err) {
      dispatch(showNotification({ type: 'error', message: err.message }));
    } finally {
      setActionBusyId(null);
    }
  };

  const handleUpdateManagerAccess = async (managerId) => {
    const draft = managerDrafts[managerId];
    if (!draft) return;
    setActionBusyId(`mgr-${managerId}`);
    try {
      const res = await adminService.updateManagerAccess(managerId, {
        status: draft.status,
        assignedHotelId: draft.assignedHotelId || null,
      });
      dispatch(showNotification({ type: 'success', message: res.message }));
      await loadAdminOverview();
      loadListings();
    } catch (err) {
      dispatch(showNotification({ type: 'error', message: err.message }));
    } finally {
      setActionBusyId(null);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await adminService.markAllNotificationsRead();
      await loadAdminOverview();
    } catch (err) {
      dispatch(showNotification({ type: 'error', message: err.message }));
    }
  };

  const hasPriceFilter =
    filters.minPrice !== '' || filters.maxPrice !== '';
  const pendingRequests = adminData.requests.filter(
    (r) => r.status === 'PENDING'
  );

  return (
    <div className="page-shell">
      <Helmet>
        <title>Admin Dashboard | NAMLAtech Hotel Management</title>
        <meta
          name="description"
          content="Admin control panel for managing all hotels, hotel manager requests, notifications, and user accounts."
        />
      </Helmet>

      <Header
        bannerTitle="Admin Dashboard — Hotel Management"
        breadcrumbs={[
          { label: 'Home', to: '/admin' },
          { label: 'Admin Dashboard' },
        ]}
      />

      <main className="main-content-area">
        <div className="container">
          {/* Admin Summary Strip */}
          <div className="admin-stats-grid" aria-label="System overview">
            <div className="admin-stat-card">
              <span className="admin-stat-label">Total Hotels</span>
              <strong className="admin-stat-value">
                {adminData.stats.totalHotels}
              </strong>
            </div>
            <div className="admin-stat-card">
              <span className="admin-stat-label">Hotel Managers</span>
              <strong className="admin-stat-value">
                {adminData.stats.totalManagers}
              </strong>
            </div>
            <div className="admin-stat-card admin-stat-card--highlight">
              <span className="admin-stat-label">Pending Requests</span>
              <strong className="admin-stat-value">
                {adminData.stats.pendingRequestsCount}
              </strong>
            </div>
            <div className="admin-stat-card">
              <span className="admin-stat-label">Normal Users</span>
              <strong className="admin-stat-value">
                {adminData.stats.totalUsers}
              </strong>
            </div>
          </div>

          {/* Admin Navigation Tabs */}
          <div className="admin-tabs-bar" role="tablist" aria-label="Admin sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'hotels'}
              className={`admin-tab-btn ${
                activeTab === 'hotels' ? 'is-active' : ''
              }`}
              onClick={() => setActiveTab('hotels')}
            >
              All Hotels ({adminData.stats.totalHotels})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'requests'}
              className={`admin-tab-btn ${
                activeTab === 'requests' ? 'is-active' : ''
              }`}
              onClick={() => setActiveTab('requests')}
            >
              Notifications &amp; Manager Requests
              {pendingRequests.length > 0 && (
                <span className="admin-tab-badge">
                  {pendingRequests.length}
                </span>
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'accounts'}
              className={`admin-tab-btn ${
                activeTab === 'accounts' ? 'is-active' : ''
              }`}
              onClick={() => setActiveTab('accounts')}
            >
              Managers &amp; Users
            </button>
          </div>

          {/* Pending Requests Quick Notification Bar when on Hotels tab */}
          {activeTab === 'hotels' && pendingRequests.length > 0 && (
            <div className="migration-banner" role="region" aria-label="Pending manager notifications">
              <div className="migration-banner-text">
                <strong>
                  {pendingRequests.length} pending Hotel Manager request
                  {pendingRequests.length === 1 ? '' : 's'}
                </strong>{' '}
                waiting for your review.
              </div>
              <button
                type="button"
                className="btn-primary-blue btn-sm"
                onClick={() => setActiveTab('requests')}
              >
                Open Notifications &amp; Requests
              </button>
            </div>
          )}

          {/* TAB 1: ALL HOTELS (Preserves exact existing 2-column listing UI) */}
          {activeTab === 'hotels' && (
            <div className="two-column-layout">
              <Sidebar />

              <section className="listings-column" aria-label="Hotel listings">
                <div className="listings-toolbar">
                  <div className="listings-count">
                    <strong>{totalCount}</strong>{' '}
                    {totalCount === 1 ? 'Hotel found' : 'Hotels found'}
                  </div>

                  <div className="listings-toolbar-controls">
                    <Link to="/hotels/add" className="btn-primary-blue btn-sm">
                      + Add Hotel
                    </Link>

                    <label htmlFor="admin-sort-select" className="visually-hidden">
                      Sort hotels
                    </label>
                    <select
                      id="admin-sort-select"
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
                      >
                        ≡
                      </button>
                      <button
                        type="button"
                        className={`view-toggle-btn ${
                          viewMode === 'grid' ? 'is-active' : ''
                        }`}
                        onClick={() => dispatch(setViewMode('grid'))}
                        aria-label="Grid view"
                      >
                        ⊞
                      </button>
                    </div>
                  </div>
                </div>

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
                      Try resetting filters or adding a new hotel listing.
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
          )}

          {/* TAB 2: CHATBOX-STYLE NOTIFICATIONS & MANAGER REQUESTS */}
          {activeTab === 'requests' && (
            <div className="admin-two-col-panels">
              {/* Left: Manager Registration Requests */}
              <section className="hotel-form-card" aria-label="Manager registration requests">
                <div className="hotel-form-header">
                  <div>
                    <h2 className="hotel-form-heading">
                      Manager Registration Requests
                    </h2>
                    <p className="hotel-form-subheading">
                      Review pending Hotel Manager applications and accept or
                      reject hotel assignments.
                    </p>
                  </div>
                </div>

                {adminLoading ? (
                  <p className="form-helper-text">Loading requests...</p>
                ) : adminData.requests.length === 0 ? (
                  <p className="form-helper-text">
                    No manager registration requests submitted yet.
                  </p>
                ) : (
                  <div className="admin-request-feed">
                    {adminData.requests.map((reqItem) => {
                      const isPending = reqItem.status === 'PENDING';
                      const isBusy = actionBusyId === `req-${reqItem.id}`;
                      return (
                        <article
                          key={reqItem.id}
                          className={`admin-request-bubble ${
                            isPending ? 'is-pending' : ''
                          }`}
                        >
                          <div className="admin-request-top">
                            <div>
                              <strong>{reqItem.managerName}</strong>
                              <span className="admin-request-date">
                                {new Date(reqItem.createdAt).toLocaleString()}
                              </span>
                            </div>
                            <span
                              className={`status-pill status-pill--${reqItem.status.toLowerCase()}`}
                            >
                              {reqItem.status}
                            </span>
                          </div>

                          <div className="admin-request-details">
                            <div>
                              <strong>Email:</strong> {reqItem.managerEmail}
                            </div>
                            <div>
                              <strong>Phone:</strong> {reqItem.managerPhone}
                            </div>
                            <div>
                              <strong>Requested Hotel:</strong>{' '}
                              {reqItem.requestedHotelTitle} (
                              {reqItem.requestedHotelLocation})
                            </div>
                          </div>

                          {isPending && (
                            <div className="admin-request-actions">
                              <button
                                type="button"
                                className="btn-primary-blue btn-sm"
                                disabled={isBusy}
                                onClick={() => handleApproveRequest(reqItem.id)}
                              >
                                {isBusy ? 'Processing...' : 'Accept'}
                              </button>
                              <button
                                type="button"
                                className="btn-outline-danger btn-sm"
                                disabled={isBusy}
                                onClick={() => handleRejectRequest(reqItem.id)}
                              >
                                Reject
                              </button>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Right: Persistent Admin Notifications Chatbox */}
              <aside className="hotel-form-card" aria-label="Admin notification feed">
                <div className="hotel-form-header">
                  <div>
                    <h2 className="hotel-form-heading">Admin Notifications</h2>
                    <p className="hotel-form-subheading">
                      Persistent alerts stored in PostgreSQL.
                    </p>
                  </div>
                  {adminData.stats.unreadNotificationsCount > 0 && (
                    <button
                      type="button"
                      className="btn-outline-secondary btn-sm"
                      onClick={handleMarkAllRead}
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                {adminData.notifications.length === 0 ? (
                  <p className="form-helper-text">No notifications yet.</p>
                ) : (
                  <div className="notification-chat-list">
                    {adminData.notifications.map((note) => (
                      <div
                        key={note.id}
                        className={`notification-chat-item ${
                          !note.isRead ? 'is-unread' : ''
                        }`}
                      >
                        <div className="notification-chat-head">
                          <strong>{note.title}</strong>
                          <span>
                            {new Date(note.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p>{note.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </aside>
            </div>
          )}

          {/* TAB 3: MANAGERS & USERS DIRECTORY */}
          {activeTab === 'accounts' && (
            <div className="admin-accounts-stack">
              <section className="hotel-form-card" aria-label="Registered hotel managers">
                <div className="hotel-form-header">
                  <div>
                    <h2 className="hotel-form-heading">
                      Registered Hotel Managers ({adminData.managers.length})
                    </h2>
                    <p className="hotel-form-subheading">
                      Manage manager approval status and hotel assignments.
                    </p>
                  </div>
                </div>

                {adminData.managers.length === 0 ? (
                  <p className="form-helper-text">No managers registered yet.</p>
                ) : (
                  <div className="admin-list-rows">
                    {adminData.managers.map((mgr) => {
                      const draft = managerDrafts[mgr.id] || {
                        status: mgr.status,
                        assignedHotelId: mgr.assignedHotelId
                          ? String(mgr.assignedHotelId)
                          : '',
                      };
                      const isBusy = actionBusyId === `mgr-${mgr.id}`;
                      return (
                        <div key={mgr.id} className="admin-account-row">
                          <div className="admin-account-info">
                            <div className="admin-account-title">
                              <strong>{mgr.fullName}</strong>
                              <span
                                className={`status-pill status-pill--${mgr.status.toLowerCase()}`}
                              >
                                {mgr.status}
                              </span>
                            </div>
                            <div className="admin-account-meta">
                              {mgr.email} &middot; {mgr.phone}
                            </div>
                            <div className="admin-account-meta">
                              Current Assigned Hotel:{' '}
                              <strong>
                                {mgr.assignedHotelTitle || 'None assigned'}
                              </strong>
                            </div>
                          </div>

                          <div className="admin-account-controls">
                            <select
                              aria-label={`Status for ${mgr.fullName}`}
                              className="sort-select"
                              value={draft.status}
                              onChange={(e) =>
                                setManagerDrafts((prev) => ({
                                  ...prev,
                                  [mgr.id]: {
                                    ...draft,
                                    status: e.target.value,
                                  },
                                }))
                              }
                            >
                              <option value="APPROVED">APPROVED</option>
                              <option value="PENDING">PENDING</option>
                              <option value="REJECTED">REJECTED</option>
                            </select>

                            <select
                              aria-label={`Assigned hotel for ${mgr.fullName}`}
                              className="sort-select"
                              value={draft.assignedHotelId}
                              onChange={(e) =>
                                setManagerDrafts((prev) => ({
                                  ...prev,
                                  [mgr.id]: {
                                    ...draft,
                                    assignedHotelId: e.target.value,
                                  },
                                }))
                              }
                            >
                              <option value="">-- No hotel --</option>
                              {adminData.hotelOptions.map((h) => (
                                <option key={h.id} value={h.id}>
                                  {h.title}
                                </option>
                              ))}
                            </select>

                            <button
                              type="button"
                              className="btn-primary-blue btn-sm"
                              disabled={isBusy}
                              onClick={() => handleUpdateManagerAccess(mgr.id)}
                            >
                              {isBusy ? 'Saving...' : 'Update Access'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="hotel-form-card" aria-label="Registered normal users">
                <div className="hotel-form-header">
                  <div>
                    <h2 className="hotel-form-heading">
                      Registered Users ({adminData.users.length})
                    </h2>
                    <p className="hotel-form-subheading">
                      Normal users have read-only access to view all hotels.
                    </p>
                  </div>
                </div>

                {adminData.users.length === 0 ? (
                  <p className="form-helper-text">No users registered yet.</p>
                ) : (
                  <div className="admin-list-rows">
                    {adminData.users.map((usr) => (
                      <div key={usr.id} className="admin-account-row">
                        <div className="admin-account-info">
                          <div className="admin-account-title">
                            <strong>{usr.fullName}</strong>
                            <span className="status-pill status-pill--approved">
                              USER
                            </span>
                          </div>
                          <div className="admin-account-meta">
                            {usr.email} &middot; {usr.phone}
                          </div>
                        </div>
                        <div className="admin-account-meta">
                          Joined {new Date(usr.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </main>

      <Footer />

      <ConfirmDialog
        isOpen={Boolean(hotelToDelete)}
        title="Delete Hotel"
        message={
          hotelToDelete
            ? `Are you sure you want to delete "${hotelToDelete.title}"? This action cannot be undone.`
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

export default AdminDashboard;
