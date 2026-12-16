import { useState } from 'react';
import { calculateDistanceKm, formatCoordinate } from '../../utils/geo';

function buildOsmEmbedUrl(lat, lng, delta) {
  const minLon = Math.max(-180, lng - delta).toFixed(5);
  const minLat = Math.max(-85, lat - delta * 0.7).toFixed(5);
  const maxLon = Math.min(180, lng + delta).toFixed(5);
  const maxLat = Math.min(85, lat + delta * 0.7).toFixed(5);
  return `https://www.openstreetmap.org/export/embed.html?bbox=${minLon}%2C${minLat}%2C${maxLon}%2C${maxLat}&layer=mapnik&marker=${lat}%2C${lng}`;
}

function HotelMap({ latitude, longitude, hotelTitle }) {
  const lat = Number(latitude);
  const lng = Number(longitude);

  const [zoomDelta, setZoomDelta] = useState(0.03);
  const [visitorLocation, setVisitorLocation] = useState(null);
  const [geoState, setGeoState] = useState({
    status: 'idle',
    message: '',
  });

  const handleZoomIn = () => {
    setZoomDelta((prev) => Math.max(0.004, prev / 2));
  };

  const handleZoomOut = () => {
    setZoomDelta((prev) => Math.min(1.5, prev * 2));
  };

  const handleResetCenter = () => {
    setZoomDelta(0.03);
  };

  const handleLocateVisitor = () => {
    if (!navigator.geolocation) {
      setGeoState({
        status: 'error',
        message: 'Browser Geolocation API is not supported on this device.',
      });
      return;
    }

    setGeoState({
      status: 'loading',
      message: 'Requesting your current location...',
    });

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userLat = position.coords.latitude;
        const userLng = position.coords.longitude;
        const distanceKm = calculateDistanceKm(lat, lng, userLat, userLng);
        setVisitorLocation({
          latitude: userLat,
          longitude: userLng,
          distanceKm,
        });
        setGeoState({
          status: 'success',
          message: `Your location detected (${formatCoordinate(
            userLat,
            'N',
            'S'
          )}, ${formatCoordinate(userLng, 'E', 'W')}).`,
        });
      },
      (error) => {
        const reason =
          error.code === 1
            ? 'Location access was denied. Hotel map remains centered on hotel coordinates.'
            : 'Unable to retrieve your current location right now.';
        setGeoState({
          status: 'error',
          message: reason,
        });
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const embedUrl = buildOsmEmbedUrl(lat, lng, zoomDelta);
  const externalMapUrl = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=14/${lat}/${lng}`;

  return (
    <section className="hotel-map-section" aria-labelledby="hotel-location-heading">
      <div className="hotel-map-header">
        <div>
          <h2 id="hotel-location-heading" className="hotel-map-title">
            Hotel Location Map
          </h2>
          <p className="hotel-map-coords">
            Marker Coordinates:{' '}
            <strong>
              {formatCoordinate(lat, 'N', 'S')}, {formatCoordinate(lng, 'E', 'W')}
            </strong>{' '}
            ({lat.toFixed(4)}, {lng.toFixed(4)})
          </p>
        </div>

        <div className="hotel-map-controls">
          <button
            type="button"
            className="btn-outline-secondary btn-sm"
            onClick={handleZoomIn}
            aria-label="Zoom in map"
          >
            + Zoom In
          </button>
          <button
            type="button"
            className="btn-outline-secondary btn-sm"
            onClick={handleZoomOut}
            aria-label="Zoom out map"
          >
            - Zoom Out
          </button>
          <button
            type="button"
            className="btn-outline-secondary btn-sm"
            onClick={handleResetCenter}
          >
            Center Marker
          </button>
          <button
            type="button"
            className="btn-outline-primary-sm"
            onClick={handleLocateVisitor}
          >
            Compare My Location
          </button>
        </div>
      </div>

      {geoState.message && (
        <div
          className={`geo-feedback-banner geo-feedback-banner--${geoState.status}`}
          role="status"
        >
          <span>{geoState.message}</span>
          {visitorLocation && (
            <strong>
              {' '}
              Distance to hotel: {visitorLocation.distanceKm.toFixed(1)} km (
              {(visitorLocation.distanceKm * 0.621371).toFixed(1)} miles)
            </strong>
          )}
        </div>
      )}

      <div className="hotel-map-frame-wrap">
        <iframe
          title={`Interactive location map for ${hotelTitle}`}
          src={embedUrl}
          className="hotel-map-iframe"
          loading="lazy"
        />
      </div>

      <div className="hotel-map-footer">
        <span>Interactive OpenStreetMap centered on hotel marker</span>
        <a
          href={externalMapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="hotel-map-external-link"
        >
          Open Larger Map &rarr;
        </a>
      </div>
    </section>
  );
}

export default HotelMap;
