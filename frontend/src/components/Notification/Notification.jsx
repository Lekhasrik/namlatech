import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  clearNotification,
  selectNotification,
} from '../../features/hotels/hotelsSlice';

function Notification() {
  const dispatch = useDispatch();
  const notification = useSelector(selectNotification);

  useEffect(() => {
    if (!notification) return undefined;
    const timer = window.setTimeout(() => {
      dispatch(clearNotification());
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [notification, dispatch]);

  if (!notification) return null;

  return (
    <div
      className={`toast-notification toast-notification--${notification.type}`}
      role="status"
      aria-live="polite"
    >
      <div className="toast-content">
        <span className="toast-icon" aria-hidden="true">
          {notification.type === 'error' ? '!' : '✓'}
        </span>
        <span className="toast-message">{notification.message}</span>
      </div>
      <button
        type="button"
        className="toast-close"
        onClick={() => dispatch(clearNotification())}
        aria-label="Dismiss notification"
      >
        &times;
      </button>
    </div>
  );
}

export default Notification;
