export function validateHotelForm(values) {
  const errors = {};

  if (!values.title || !values.title.trim()) {
    errors.title = 'Hotel title is required.';
  } else if (values.title.trim().length < 3) {
    errors.title = 'Hotel title must be at least 3 characters.';
  }

  if (!values.description || !values.description.trim()) {
    errors.description = 'Hotel description is required.';
  } else if (values.description.trim().length < 15) {
    errors.description = 'Description must be at least 15 characters.';
  }

  if (!values.image || !values.image.trim()) {
    errors.image = 'Please upload a hotel image.';
  }

  if (values.latitude === '' || values.latitude === null || values.latitude === undefined) {
    errors.latitude = 'Latitude is required.';
  } else {
    const lat = Number(values.latitude);
    if (Number.isNaN(lat) || lat < -90 || lat > 90) {
      errors.latitude = 'Latitude must be a valid coordinate between -90 and 90.';
    }
  }

  if (values.longitude === '' || values.longitude === null || values.longitude === undefined) {
    errors.longitude = 'Longitude is required.';
  } else {
    const lng = Number(values.longitude);
    if (Number.isNaN(lng) || lng < -180 || lng > 180) {
      errors.longitude = 'Longitude must be a valid coordinate between -180 and 180.';
    }
  }

  if (values.price === '' || values.price === null || values.price === undefined) {
    errors.price = 'Price per night is required.';
  } else {
    const price = Number(values.price);
    if (Number.isNaN(price) || price <= 0) {
      errors.price = 'Price must be a positive number greater than 0.';
    }
  }

  return errors;
}
