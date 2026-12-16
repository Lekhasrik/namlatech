const express = require('express');
const { body } = require('express-validator');
const {
  createHotel,
  deleteHotel,
  getHotelById,
  getHotels,
  migrateHotels,
  updateHotel,
} = require('../controllers/hotelController');
const {
  createHotelRecord,
  deleteHotelRecord,
  getHotelRecords,
  updateHotelRecord,
} = require('../controllers/hotelRecordController');
const {
  authenticateToken,
  authorizeRoles,
} = require('../middleware/authMiddleware');
const { uploadHotelImage } = require('../middleware/upload');

const router = express.Router();

const hotelValidationRules = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Hotel title is required.')
    .isLength({ min: 3, max: 255 })
    .withMessage('Hotel title must be between 3 and 255 characters.'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Hotel description is required.')
    .isLength({ min: 15 })
    .withMessage('Description must be at least 15 characters.'),
  body('latitude')
    .notEmpty()
    .withMessage('Latitude is required.')
    .isFloat({ min: -90, max: 90 })
    .withMessage('Latitude must be a valid coordinate between -90 and 90.'),
  body('longitude')
    .notEmpty()
    .withMessage('Longitude is required.')
    .isFloat({ min: -180, max: 180 })
    .withMessage('Longitude must be a valid coordinate between -180 and 180.'),
  body('price')
    .notEmpty()
    .withMessage('Price per night is required.')
    .isFloat({ gt: 0 })
    .withMessage('Price must be a positive number greater than 0.'),
];

const recordValidationRules = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Record title is required.')
    .isLength({ min: 2, max: 255 })
    .withMessage('Record title must be between 2 and 255 characters.'),
  body('recordType')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Record type must be under 100 characters.'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Record description is required.')
    .isLength({ min: 5 })
    .withMessage('Record description must be at least 5 characters.'),
  body('price')
    .notEmpty()
    .withMessage('Price is required.')
    .isFloat({ gt: 0 })
    .withMessage('Price must be a positive number greater than 0.'),
];

router.get(
  '/',
  authenticateToken,
  authorizeRoles('ADMIN', 'MANAGER', 'USER'),
  getHotels
);
router.post(
  '/migrate',
  authenticateToken,
  authorizeRoles('ADMIN'),
  migrateHotels
);
router.get(
  '/:id',
  authenticateToken,
  authorizeRoles('ADMIN', 'MANAGER', 'USER'),
  getHotelById
);
router.post(
  '/',
  authenticateToken,
  authorizeRoles('ADMIN'),
  uploadHotelImage,
  hotelValidationRules,
  createHotel
);
router.put(
  '/:id',
  authenticateToken,
  authorizeRoles('ADMIN', 'MANAGER'),
  uploadHotelImage,
  hotelValidationRules,
  updateHotel
);
router.delete(
  '/:id',
  authenticateToken,
  authorizeRoles('ADMIN'),
  deleteHotel
);

// Hotel records (rooms, packages, amenities under a specific hotel)
router.get(
  '/:hotelId/records',
  authenticateToken,
  authorizeRoles('ADMIN', 'MANAGER', 'USER'),
  getHotelRecords
);
router.post(
  '/:hotelId/records',
  authenticateToken,
  authorizeRoles('ADMIN', 'MANAGER'),
  recordValidationRules,
  createHotelRecord
);
router.put(
  '/:hotelId/records/:recordId',
  authenticateToken,
  authorizeRoles('ADMIN', 'MANAGER'),
  recordValidationRules,
  updateHotelRecord
);
router.delete(
  '/:hotelId/records/:recordId',
  authenticateToken,
  authorizeRoles('ADMIN', 'MANAGER'),
  deleteHotelRecord
);

module.exports = router;
