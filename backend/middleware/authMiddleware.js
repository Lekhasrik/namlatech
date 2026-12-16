const jwt = require('jsonwebtoken');
const { query } = require('../config/db');

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured.');
  }
  return secret;
}

async function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Authentication required. Please log in.',
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({
        message: 'Authentication token is missing.',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, getJwtSecret());
    } catch {
      return res.status(401).json({
        message: 'Invalid or expired session. Please log in again.',
      });
    }

    const userId = Number(decoded?.sub);
    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return res.status(401).json({
        message: 'Invalid authentication token.',
      });
    }

    // Always verify user, role, approval status, and assigned hotel from PostgreSQL
    const result = await query(
      `SELECT id, full_name, email, phone, role, status, assigned_hotel_id
       FROM users
       WHERE id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        message: 'Account no longer exists. Please register or log in again.',
      });
    }

    const dbUser = result.rows[0];

    if (dbUser.role === 'MANAGER' && dbUser.status !== 'APPROVED') {
      return res.status(403).json({
        message:
          dbUser.status === 'PENDING'
            ? 'Your manager account is pending Admin approval.'
            : 'Your manager account has been rejected or revoked by the Admin.',
      });
    }

    req.user = {
      id: dbUser.id,
      fullName: dbUser.full_name,
      email: dbUser.email,
      phone: dbUser.phone,
      role: dbUser.role,
      status: dbUser.status,
      assignedHotelId: dbUser.assigned_hotel_id || null,
    };

    return next();
  } catch (error) {
    return next(error);
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: 'Authentication required.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'Access denied. You do not have permission for this action.',
      });
    }

    return next();
  };
}

module.exports = {
  getJwtSecret,
  authenticateToken,
  authorizeRoles,
};
