import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { resolveHotelImageUrl } from '../../services/hotelService';
import {
  HOTEL_CATEGORIES,
  HOTEL_PROPERTY_TYPES,
} from '../../services/sampleHotels';
import { handleHotelImageError } from '../../utils/imageFallback';
import { validateHotelForm } from '../../utils/validation';

const FORM_CATEGORIES = HOTEL_CATEGORIES.filter((cat) => cat !== 'All Hotels');
const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function readFilePreview(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read selected image.'));
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Invalid image preview.'));
        return;
      }
      resolve(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function HotelForm({
  mode = 'add',
  initialValues = null,
  onSubmit,
  isSubmitting = false,
  submitError = '',
}) {
  const isEdit = mode === 'edit';
  const backPath = '/';

  const [values, setValues] = useState({
    title: '',
    description: '',
    image: '',
    latitude: '',
    longitude: '',
    price: '',
    category: 'City Boutique',
    propertyType: 'Boutique Hotel',
    location: '',
  });

  const [imageFile, setImageFile] = useState(null);
  const [imageFileName, setImageFileName] = useState('');
  const [errors, setErrors] = useState({});
  const [geoStatus, setGeoStatus] = useState('');

  useEffect(() => {
    if (initialValues) {
      setValues({
        title: initialValues.title || '',
        description: initialValues.description || '',
        image: resolveHotelImageUrl(initialValues.image) || '',
        latitude:
          initialValues.latitude !== undefined
            ? String(initialValues.latitude)
            : '',
        longitude:
          initialValues.longitude !== undefined
            ? String(initialValues.longitude)
            : '',
        price:
          initialValues.price !== undefined ? String(initialValues.price) : '',
        category: initialValues.category || 'City Boutique',
        propertyType: initialValues.propertyType || 'Boutique Hotel',
        location: initialValues.location || '',
      });
      setImageFile(null);
      setImageFileName(initialValues.image ? 'Current hotel image retained' : '');
      setErrors({});
    }
  }, [initialValues]);

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleImageChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setErrors((prev) => ({
        ...prev,
        image: 'Please choose a valid image file (JPG, JPEG, PNG, or WEBP).',
      }));
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        image: 'Image file size must be 5MB or smaller.',
      }));
      return;
    }

    try {
      const previewUrl = await readFilePreview(file);
      setImageFile(file);
      setValues((prev) => ({ ...prev, image: previewUrl }));
      setImageFileName(file.name);
      setErrors((prev) => {
        const next = { ...prev };
        delete next.image;
        return next;
      });
    } catch {
      setErrors((prev) => ({
        ...prev,
        image: 'Could not load the selected image. Please try another file.',
      }));
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus('Geolocation is not supported by your browser.');
      return;
    }
    setGeoStatus('Detecting current coordinates...');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setValues((prev) => ({
          ...prev,
          latitude: position.coords.latitude.toFixed(6),
          longitude: position.coords.longitude.toFixed(6),
        }));
        setErrors((prev) => {
          const next = { ...prev };
          delete next.latitude;
          delete next.longitude;
          return next;
        });
        setGeoStatus('Coordinates filled from your device location.');
      },
      () => {
        setGeoStatus('Location permission denied or unavailable.');
      },
      { timeout: 8000 }
    );
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const validationErrors = validateHotelForm(values);
    if (!isEdit && !imageFile) {
      validationErrors.image = 'Please upload a hotel image.';
    }
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    onSubmit({ ...values, imageFile });
  };

  return (
    <form className="hotel-form-card" onSubmit={handleSubmit} noValidate>
      <div className="hotel-form-header">
        <div>
          <h2 className="hotel-form-heading">
            {isEdit ? 'Edit Hotel Details' : 'Add New Hotel'}
          </h2>
          <p className="hotel-form-subheading">
            {isEdit
              ? 'Update hotel information, pricing, coordinates, or upload a replacement photo.'
              : 'Complete all required fields below to publish a new hotel listing.'}
          </p>
        </div>
        <Link to={backPath} className="btn-outline-secondary">
          &larr; Back to Listings
        </Link>
      </div>

      <div className="hotel-form-grid">
        {/* Image Upload & Preview */}
        <div className="form-group form-group--full">
          <label htmlFor="hotel-image" className="form-label">
            Hotel Image <span className="required-mark">*</span>
          </label>
          <div className="image-upload-layout">
            <div className="image-preview-box">
              {values.image ? (
                <img
                  src={values.image}
                  alt={values.title ? `${values.title} preview` : 'Hotel preview'}
                  className="image-preview-img"
                  onError={handleHotelImageError}
                />
              ) : (
                <div className="image-preview-placeholder">
                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <polyline points="21 15 16 10 5 21" />
                  </svg>
                  <span>No image selected</span>
                </div>
              )}
            </div>

            <div className="image-upload-controls">
              <label htmlFor="hotel-image" className="btn-upload-label">
                {values.image ? 'Change / Upload Image' : 'Upload Hotel Image'}
              </label>
              <input
                id="hotel-image"
                name="image"
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="visually-hidden-file-input"
                aria-invalid={Boolean(errors.image)}
                aria-describedby={errors.image ? 'error-image' : undefined}
              />
              <p className="form-helper-text">
                {imageFileName
                  ? `Selected: ${imageFileName}`
                  : 'Accepted formats: JPG, PNG, WEBP. Preview updates immediately.'}
              </p>
              {isEdit && values.image && (
                <p className="form-helper-text form-helper-text--muted">
                  Leave unchanged to keep the existing hotel image.
                </p>
              )}
              {errors.image && (
                <p id="error-image" className="form-error-text" role="alert">
                  {errors.image}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Title */}
        <div className="form-group form-group--full">
          <label htmlFor="hotel-title" className="form-label">
            Hotel Title <span className="required-mark">*</span>
          </label>
          <input
            id="hotel-title"
            name="title"
            type="text"
            value={values.title}
            onChange={handleInputChange}
            placeholder="e.g., Azure Horizon Grand Resort"
            className={`form-control ${errors.title ? 'is-invalid' : ''}`}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'error-title' : undefined}
          />
          {errors.title && (
            <p id="error-title" className="form-error-text" role="alert">
              {errors.title}
            </p>
          )}
        </div>

        {/* Price */}
        <div className="form-group">
          <label htmlFor="hotel-price" className="form-label">
            Price per Night (USD) <span className="required-mark">*</span>
          </label>
          <input
            id="hotel-price"
            name="price"
            type="number"
            min="1"
            step="0.01"
            value={values.price}
            onChange={handleInputChange}
            placeholder="e.g., 240"
            className={`form-control ${errors.price ? 'is-invalid' : ''}`}
            aria-invalid={Boolean(errors.price)}
            aria-describedby={errors.price ? 'error-price' : undefined}
          />
          {errors.price && (
            <p id="error-price" className="form-error-text" role="alert">
              {errors.price}
            </p>
          )}
        </div>

        {/* Location Label (Optional Metadata) */}
        <div className="form-group">
          <label htmlFor="hotel-location" className="form-label">
            City / Destination
          </label>
          <input
            id="hotel-location"
            name="location"
            type="text"
            value={values.location}
            onChange={handleInputChange}
            placeholder="e.g., Santorini, Greece"
            className="form-control"
          />
        </div>

        {/* Category */}
        <div className="form-group">
          <label htmlFor="hotel-category" className="form-label">
            Category
          </label>
          <select
            id="hotel-category"
            name="category"
            value={values.category}
            onChange={handleInputChange}
            className="form-control"
          >
            {FORM_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        {/* Property Type */}
        <div className="form-group">
          <label htmlFor="hotel-property-type" className="form-label">
            Property Type
          </label>
          <select
            id="hotel-property-type"
            name="propertyType"
            value={values.propertyType}
            onChange={handleInputChange}
            className="form-control"
          >
            {HOTEL_PROPERTY_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        {/* Latitude */}
        <div className="form-group">
          <label htmlFor="hotel-latitude" className="form-label">
            Latitude (-90 to 90) <span className="required-mark">*</span>
          </label>
          <input
            id="hotel-latitude"
            name="latitude"
            type="number"
            step="any"
            min="-90"
            max="90"
            value={values.latitude}
            onChange={handleInputChange}
            placeholder="e.g., 36.4618"
            className={`form-control ${errors.latitude ? 'is-invalid' : ''}`}
            aria-invalid={Boolean(errors.latitude)}
            aria-describedby={errors.latitude ? 'error-latitude' : undefined}
          />
          {errors.latitude && (
            <p id="error-latitude" className="form-error-text" role="alert">
              {errors.latitude}
            </p>
          )}
        </div>

        {/* Longitude */}
        <div className="form-group">
          <label htmlFor="hotel-longitude" className="form-label">
            Longitude (-180 to 180) <span className="required-mark">*</span>
          </label>
          <input
            id="hotel-longitude"
            name="longitude"
            type="number"
            step="any"
            min="-180"
            max="180"
            value={values.longitude}
            onChange={handleInputChange}
            placeholder="e.g., 25.3753"
            className={`form-control ${errors.longitude ? 'is-invalid' : ''}`}
            aria-invalid={Boolean(errors.longitude)}
            aria-describedby={errors.longitude ? 'error-longitude' : undefined}
          />
          {errors.longitude && (
            <p id="error-longitude" className="form-error-text" role="alert">
              {errors.longitude}
            </p>
          )}
        </div>

        <div className="form-group form-group--full geo-autofill-row">
          <button
            type="button"
            className="btn-outline-primary-sm"
            onClick={handleUseCurrentLocation}
          >
            Fill Coordinates from My Location
          </button>
          {geoStatus && <span className="geo-status-inline">{geoStatus}</span>}
        </div>

        {/* Description */}
        <div className="form-group form-group--full">
          <label htmlFor="hotel-description" className="form-label">
            Hotel Description <span className="required-mark">*</span>
          </label>
          <textarea
            id="hotel-description"
            name="description"
            rows="4"
            value={values.description}
            onChange={handleInputChange}
            placeholder="Describe the hotel's rooms, amenities, surroundings, and guest experience..."
            className={`form-control form-textarea ${
              errors.description ? 'is-invalid' : ''
            }`}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={
              errors.description ? 'error-description' : undefined
            }
          />
          {errors.description && (
            <p id="error-description" className="form-error-text" role="alert">
              {errors.description}
            </p>
          )}
        </div>
      </div>

      {submitError && (
        <div className="form-submit-alert" role="alert">
          {submitError}
        </div>
      )}

      <div className="hotel-form-footer">
        <Link to={backPath} className="btn-outline-secondary">
          Cancel
        </Link>
        <button
          type="submit"
          className="btn-primary-blue hotel-form-submit"
          disabled={isSubmitting}
        >
          {isSubmitting
            ? 'Saving...'
            : isEdit
            ? 'Save Changes'
            : 'Add Hotel'}
        </button>
      </div>
    </form>
  );
}

export default HotelForm;
