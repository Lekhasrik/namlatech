const multer = require('multer');

function notFoundHandler(req, res) {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        message: 'Image file is too large. Maximum allowed size is 5MB.',
      });
    }
    return res.status(400).json({
      message: err.message || 'Image upload failed.',
    });
  }

  if (err.statusCode) {
    return res.status(err.statusCode).json({
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
  }

  // PostgreSQL error codes
  if (err.code === '22P02' || err.code === '23514' || err.code === '23502') {
    return res.status(400).json({
      message: 'Invalid data provided for database operation.',
    });
  }

  if (
    err.code === 'ECONNREFUSED' ||
    err.code === 'ENOTFOUND' ||
    err.code === '28P01' ||
    err.code === '3D000'
  ) {
    console.error('Database connection error:', err.code, err.message);
    return res.status(503).json({
      message:
        'Database connection unavailable. Please verify PostgreSQL is running and configured.',
    });
  }

  console.error('Unhandled server error:', err);
  return res.status(500).json({
    message: 'An unexpected server error occurred.',
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
