import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  clearSearchQuery,
  selectSearchQuery,
  setSearchQuery,
} from '../../features/hotels/hotelsSlice';

function SearchBar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const searchQuery = useSelector(selectSearchQuery);

  const handleChange = (event) => {
    dispatch(setSearchQuery(event.target.value));
    if (location.pathname !== '/') {
      navigate('/');
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (location.pathname !== '/') {
      navigate('/');
    }
  };

  const handleClear = () => {
    dispatch(clearSearchQuery());
  };

  return (
    <form
      className="header-search-form"
      onSubmit={handleSubmit}
      role="search"
      aria-label="Search hotels"
    >
      <div className="header-search-input-wrap">
        <input
          type="text"
          className="header-search-input"
          placeholder="Search hotels by title..."
          aria-label="Search hotels by title"
          value={searchQuery}
          onChange={handleChange}
        />
        {searchQuery && (
          <button
            type="button"
            className="header-search-clear"
            onClick={handleClear}
            aria-label="Clear search query"
            title="Clear search"
          >
            &times;
          </button>
        )}
      </div>
      <button
        type="submit"
        className="header-search-btn"
        aria-label="Search hotels"
        title="Search"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      </button>
    </form>
  );
}

export default SearchBar;
