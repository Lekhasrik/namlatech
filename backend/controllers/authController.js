const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const { pool, query } = require('../config/db');
const { getJwtSecret } = require('../middleware/authMiddleware');

function mapUserRow(row) {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    status: row.status || 'APPROVED',
    assignedHotelId: row.assigned_hotel_id || null,
    createdAt: row.created_at,
  };
}

function mapHotelSummary(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    location: row.location || 'Featured Destination',
    category: row.category || 'City Boutique',
    price: Number(row.price),
    image: row.image,
  };
}

function extractFieldErrors(req) {
  const result = validationResult(req);
  if (result.isEmpty()) return null;

  const errors = {};
  for (const err of result.array()) {
    if (!errors[err.path]) {
      errors[err.path] = err.msg;
    }
  }
  return errors;
}

const DUPLICATE_HOTEL_MESSAGE =
  'This hotel is already registered. Please contact the hotel administrator or log in if you are already an approved manager.';

async function getHotelOptions(_req, res, next) {
  try {
    const result = await query(
      `SELECT id, title, location, category
       FROM hotels
       ORDER BY LOWER(title) ASC, id ASC`
    );
    return res.status(200).json({ hotels: result.rows });
  } catch (error) {
    return next(error);
  }
}

async function checkHotelAvailability(req, res, next) {
  try {
    const rawName = String(req.query.hotelName || '').trim();
    if (!rawName) {
      return res.status(400).json({
        available: false,
        message: 'Hotel name is required.',
      });
    }

    const existingHotel = await query(
      'SELECT id FROM hotels WHERE LOWER(BTRIM(title)) = LOWER(BTRIM($1))',
      [rawName]
    );

    if (existingHotel.rows.length > 0) {
      return res.status(200).json({
        available: false,
        existsInHotels: true,
        message: DUPLICATE_HOTEL_MESSAGE,
      });
    }

    const pendingRequest = await query(
      `SELECT id FROM manager_requests
       WHERE status = 'PENDING'
         AND LOWER(BTRIM(requested_hotel_name)) = LOWER(BTRIM($1))`,
      [rawName]
    );

    if (pendingRequest.rows.length > 0) {
      return res.status(200).json({
        available: false,
        pendingRequest: true,
        message: DUPLICATE_HOTEL_MESSAGE,
      });
    }

    return res.status(200).json({ available: true });
  } catch (error) {
    return next(error);
  }
}

async function registerUser(req, res, next) {
  try {
    const fieldErrors = extractFieldErrors(req);
    if (fieldErrors) {
      return res.status(400).json({
        message: 'Validation failed. Please check your details.',
        errors: fieldErrors,
      });
    }

    const { fullName, email, phone, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await query(
      'SELECT id FROM users WHERE LOWER(email) = LOWER($1)',
      [normalizedEmail]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({
        message: 'An account with this email address already exists.',
        errors: { email: 'Email address is already registered.' },
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // Role is hardcoded server-side as USER
    const insertResult = await query(
      `INSERT INTO users (full_name, email, phone, password_hash, role, status)
       VALUES ($1, $2, $3, $4, 'USER', 'APPROVED')
       RETURNING id, full_name, email, phone, role, status, assigned_hotel_id, created_at`,
      [fullName.trim(), normalizedEmail, phone.trim(), passwordHash]
    );

    return res.status(201).json({
      message: 'User registered successfully. Please log in.',
      user: mapUserRow(insertResult.rows[0]),
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        message: 'An account with this email address already exists.',
        errors: { email: 'Email address is already registered.' },
      });
    }
    return next(error);
  }
}

async function registerManager(req, res, next) {
  const fieldErrors = extractFieldErrors(req);
  if (fieldErrors) {
    return res.status(400).json({
      message: 'Validation failed. Please check all required fields.',
      errors: fieldErrors,
    });
  }

  const { fullName, email, phone, password, hotelName } = req.body;
  const normalizedEmail = email.trim().toLowerCase();
  const cleanHotelName = String(hotelName || '').trim();

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const existing = await client.query(
      'SELECT id FROM users WHERE LOWER(email) = LOWER($1)',
      [normalizedEmail]
    );

    if (existing.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        message: 'An account with this email address already exists.',
        errors: { email: 'Email address is already registered.' },
      });
    }

    const duplicateHotelRes = await client.query(
      'SELECT id FROM hotels WHERE LOWER(BTRIM(title)) = LOWER(BTRIM($1))',
      [cleanHotelName]
    );

    if (duplicateHotelRes.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        message: DUPLICATE_HOTEL_MESSAGE,
        alreadyRegistered: true,
        errors: { hotelName: DUPLICATE_HOTEL_MESSAGE },
      });
    }

    const pendingHotelRes = await client.query(
      `SELECT id FROM manager_requests
       WHERE status = 'PENDING'
         AND LOWER(BTRIM(requested_hotel_name)) = LOWER(BTRIM($1))`,
      [cleanHotelName]
    );

    if (pendingHotelRes.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        message: DUPLICATE_HOTEL_MESSAGE,
        alreadyRegistered: true,
        errors: { hotelName: DUPLICATE_HOTEL_MESSAGE },
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // Role is hardcoded server-side as MANAGER with PENDING status
    const userInsert = await client.query(
      `INSERT INTO users (
        full_name, email, phone, password_hash, role, status, assigned_hotel_id
      ) VALUES ($1, $2, $3, $4, 'MANAGER', 'PENDING', NULL)
      RETURNING id, full_name, email, phone, role, status, assigned_hotel_id, created_at`,
      [fullName.trim(), normalizedEmail, phone.trim(), passwordHash]
    );

    const createdManager = userInsert.rows[0];

    const requestInsert = await client.query(
      `INSERT INTO manager_requests (
        user_id, requested_hotel_id, requested_hotel_name, status
      ) VALUES ($1, NULL, $2, 'PENDING')
      RETURNING id, created_at`,
      [createdManager.id, cleanHotelName]
    );

    const requestRow = requestInsert.rows[0];

    const adminsResult = await client.query(
      "SELECT id FROM users WHERE role = 'ADMIN'"
    );

    for (const adminRow of adminsResult.rows) {
      await client.query(
        `INSERT INTO notifications (
          recipient_user_id, related_request_id, type, title, message
        ) VALUES ($1, $2, 'MANAGER_REQUEST', $3, $4)`,
        [
          adminRow.id,
          requestRow.id,
          'New Hotel Manager Request',
          `${createdManager.full_name} (${createdManager.email}) requested registration for new hotel "${cleanHotelName}".`,
        ]
      );
    }

    await client.query('COMMIT');

    return res.status(201).json({
      message:
        'Registration submitted! Your hotel and manager account are PENDING Admin approval. You can log in once approved.',
      user: mapUserRow(createdManager),
      request: {
        id: requestRow.id,
        requestedHotelId: null,
        requestedHotelName: cleanHotelName,
        status: 'PENDING',
        createdAt: requestRow.created_at,
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code === '23505') {
      if (
        error.constraint === 'idx_manager_requests_pending_hotel_norm' ||
        error.constraint === 'idx_hotels_title_unique_norm'
      ) {
        return res.status(409).json({
          message: DUPLICATE_HOTEL_MESSAGE,
          alreadyRegistered: true,
          errors: { hotelName: DUPLICATE_HOTEL_MESSAGE },
        });
      }
      return res.status(409).json({
        message: 'An account with this email address already exists.',
        errors: { email: 'Email address is already registered.' },
      });
    }
    return next(error);
  } finally {
    client.release();
  }
}

async function login(req, res, next) {
  try {
    const fieldErrors = extractFieldErrors(req);
    if (fieldErrors) {
      return res.status(400).json({
        message: 'Please provide a valid email and password.',
        errors: fieldErrors,
      });
    }

    const { email, password, loginAs } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const userResult = await query(
      'SELECT * FROM users WHERE LOWER(email) = LOWER($1)',
      [normalizedEmail]
    );

    if (userResult.rows.length === 0) {
      return res.status(401).json({
        message: 'Invalid email address or password.',
      });
    }

    const userRow = userResult.rows[0];
    const passwordMatches = await bcrypt.compare(
      password,
      userRow.password_hash
    );
    if (!passwordMatches) {
      return res.status(401).json({
        message: 'Invalid email address or password.',
      });
    }

    if (
      loginAs &&
      ['ADMIN', 'MANAGER', 'USER'].includes(loginAs) &&
      userRow.role !== loginAs
    ) {
      const roleLabelMap = {
        ADMIN: 'Login as Admin',
        MANAGER: 'Login as Manager',
        USER: 'Login as User',
      };
      return res.status(403).json({
        message: `This account is registered as ${userRow.role}. Please select "${
          roleLabelMap[userRow.role] || 'the matching role'
        }".`,
      });
    }

    if (userRow.role === 'MANAGER') {
      if (userRow.status === 'PENDING') {
        return res.status(403).json({
          message:
            'Your manager registration is currently PENDING Admin approval. Please wait for the Admin to approve your account.',
        });
      }
      if (userRow.status === 'REJECTED') {
        return res.status(403).json({
          message:
            'Your manager registration request was REJECTED by the Admin. Access is not permitted.',
        });
      }
      if (!userRow.assigned_hotel_id) {
        return res.status(403).json({
          message:
            'No hotel is currently assigned to your manager account. Please contact the Admin.',
        });
      }
    }

    let assignedHotel = null;
    if (userRow.role === 'MANAGER' && userRow.assigned_hotel_id) {
      const hotelRes = await query(
        'SELECT id, title, location, category, price, image FROM hotels WHERE id = $1',
        [userRow.assigned_hotel_id]
      );
      assignedHotel = mapHotelSummary(hotelRes.rows[0]);
    }

    const notificationsRes = await query(
      `SELECT id, type, title, message, is_read, created_at
       FROM notifications
       WHERE recipient_user_id = $1
       ORDER BY created_at DESC
       LIMIT 20`,
      [userRow.id]
    );

    const token = jwt.sign(
      {
        sub: userRow.id,
        role: userRow.role,
        email: userRow.email,
      },
      getJwtSecret(),
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    return res.status(200).json({
      message: 'Login successful.',
      token,
      user: mapUserRow(userRow),
      assignedHotel,
      notifications: notificationsRes.rows.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        message: n.message,
        isRead: n.is_read,
        createdAt: n.created_at,
      })),
    });
  } catch (error) {
    return next(error);
  }
}

async function getMe(req, res, next) {
  try {
    let assignedHotel = null;
    if (req.user.role === 'MANAGER' && req.user.assignedHotelId) {
      const hotelRes = await query(
        'SELECT id, title, location, category, price, image FROM hotels WHERE id = $1',
        [req.user.assignedHotelId]
      );
      assignedHotel = mapHotelSummary(hotelRes.rows[0]);
    }

    const notificationsRes = await query(
      `SELECT id, type, title, message, is_read, created_at
       FROM notifications
       WHERE recipient_user_id = $1
       ORDER BY created_at DESC
       LIMIT 20`,
      [req.user.id]
    );

    return res.status(200).json({
      user: req.user,
      assignedHotel,
      notifications: notificationsRes.rows.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        message: n.message,
        isRead: n.is_read,
        createdAt: n.created_at,
      })),
    });
  } catch (error) {
    return next(error);
  }
}

async function markMyNotificationRead(req, res, next) {
  try {
    const notificationId = Number(req.params.id);
    if (!Number.isSafeInteger(notificationId) || notificationId <= 0) {
      return res.status(400).json({ message: 'Invalid notification ID.' });
    }

    await query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE id = $1 AND recipient_user_id = $2`,
      [notificationId, req.user.id]
    );

    return res.status(200).json({ message: 'Notification marked as read.' });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getHotelOptions,
  checkHotelAvailability,
  registerUser,
  registerManager,
  login,
  getMe,
  markMyNotificationRead,
};
