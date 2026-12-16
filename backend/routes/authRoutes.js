const express = require('express');
const { body } = require('express-validator');
const {
  checkHotelAvailability,
  getHotelOptions,
  getMe,
  login,
  markMyNotificationRead,
  registerManager,
  registerUser,
} = require('../controllers/authController');
const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

const personalDetailsValidation = [
  body('fullName')
    .trim()
    .notEmpty()
    .withMessage('Full name is required.')
    .isLength({ min: 2, max: 255 })
    .withMessage('Full name must be at least 2 characters.'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required.')
    .isEmail()
    .withMessage('Please enter a valid email address.'),
  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Phone number is required.')
    .isLength({ min: 7, max: 30 })
    .withMessage('Please enter a valid phone number.'),
  body('password')
    .notEmpty()
    .withMessage('Password is required.')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters.'),
  body('confirmPassword')
    .notEmpty()
    .withMessage('Please confirm your password.')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match.'),
];

const managerRegistrationValidation = [
  ...personalDetailsValidation,
  body('hotelName')
    .trim()
    .notEmpty()
    .withMessage('Hotel name is required.')
    .isLength({ min: 2, max: 255 })
    .withMessage('Hotel name must be between 2 and 255 characters.'),
];

const loginValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required.')
    .isEmail()
    .withMessage('Please enter a valid email address.'),
  body('password').notEmpty().withMessage('Password is required.'),
];

router.get('/hotels-options', getHotelOptions);
router.get('/check-hotel', checkHotelAvailability);
router.post('/register/user', personalDetailsValidation, registerUser);
router.post('/register/manager', managerRegistrationValidation, registerManager);
router.post('/login', loginValidation, login);
router.get('/me', authenticateToken, getMe);
router.patch('/notifications/:id/read', authenticateToken, markMyNotificationRead);

module.exports = router;
