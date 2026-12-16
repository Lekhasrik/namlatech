const { pool, query } = require('../config/db');

function parsePositiveInt(value) {
  if (!/^\d+$/.test(String(value))) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

async function getAdminDashboard(req, res, next) {
  try {
    const [
      hotelsCountRes,
      requestsRes,
      managersRes,
      usersRes,
      notificationsRes,
      hotelsListRes,
    ] = await Promise.all([
      query('SELECT COUNT(*)::int AS total FROM hotels'),
      query(
        `SELECT
          mr.id,
          mr.user_id,
          mr.requested_hotel_id,
          mr.requested_hotel_name,
          mr.status,
          mr.rejection_reason,
          mr.reviewed_at,
          mr.created_at,
          u.full_name AS manager_name,
          u.email AS manager_email,
          u.phone AS manager_phone,
          u.status AS user_status,
          COALESCE(h.title, mr.requested_hotel_name) AS requested_hotel_title,
          COALESCE(h.location, 'New Hotel Request') AS requested_hotel_location
        FROM manager_requests mr
        JOIN users u ON u.id = mr.user_id
        LEFT JOIN hotels h ON h.id = mr.requested_hotel_id
        ORDER BY
          CASE WHEN mr.status = 'PENDING' THEN 0 ELSE 1 END,
          mr.created_at DESC`
      ),
      query(
        `SELECT
          u.id,
          u.full_name,
          u.email,
          u.phone,
          u.status,
          u.assigned_hotel_id,
          u.created_at,
          h.title AS assigned_hotel_title,
          h.location AS assigned_hotel_location
        FROM users u
        LEFT JOIN hotels h ON h.id = u.assigned_hotel_id
        WHERE u.role = 'MANAGER'
        ORDER BY u.created_at DESC`
      ),
      query(
        `SELECT id, full_name, email, phone, status, created_at
         FROM users
         WHERE role = 'USER'
         ORDER BY created_at DESC`
      ),
      query(
        `SELECT
          n.id,
          n.related_request_id,
          n.type,
          n.title,
          n.message,
          n.is_read,
          n.created_at
        FROM notifications n
        WHERE n.recipient_user_id = $1
        ORDER BY n.created_at DESC
        LIMIT 50`,
        [req.user.id]
      ),
      query(
        'SELECT id, title, location FROM hotels ORDER BY LOWER(title) ASC, id ASC'
      ),
    ]);

    const requests = requestsRes.rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      requestedHotelId: r.requested_hotel_id,
      status: r.status,
      rejectionReason: r.rejection_reason || '',
      reviewedAt: r.reviewed_at,
      createdAt: r.created_at,
      managerName: r.manager_name,
      managerEmail: r.manager_email,
      managerPhone: r.manager_phone,
      userStatus: r.user_status,
      requestedHotelTitle: r.requested_hotel_title,
      requestedHotelLocation: r.requested_hotel_location,
    }));

    const managers = managersRes.rows.map((m) => ({
      id: m.id,
      fullName: m.full_name,
      email: m.email,
      phone: m.phone,
      status: m.status,
      assignedHotelId: m.assigned_hotel_id,
      assignedHotelTitle: m.assigned_hotel_title || null,
      assignedHotelLocation: m.assigned_hotel_location || null,
      createdAt: m.created_at,
    }));

    const users = usersRes.rows.map((u) => ({
      id: u.id,
      fullName: u.full_name,
      email: u.email,
      phone: u.phone,
      status: u.status,
      createdAt: u.created_at,
    }));

    const notifications = notificationsRes.rows.map((n) => ({
      id: n.id,
      relatedRequestId: n.related_request_id,
      type: n.type,
      title: n.title,
      message: n.message,
      isRead: n.is_read,
      createdAt: n.created_at,
    }));

    const pendingRequestsCount = requests.filter(
      (r) => r.status === 'PENDING'
    ).length;
    const unreadNotificationsCount = notifications.filter(
      (n) => !n.isRead
    ).length;

    return res.status(200).json({
      stats: {
        totalHotels: hotelsCountRes.rows[0]?.total || 0,
        totalManagers: managers.length,
        pendingRequestsCount,
        totalUsers: users.length,
        unreadNotificationsCount,
      },
      requests,
      managers,
      users,
      notifications,
      hotelOptions: hotelsListRes.rows,
    });
  } catch (error) {
    return next(error);
  }
}

const DEFAULT_NEW_HOTEL_IMAGE =
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80';

async function approveManagerRequest(req, res, next) {
  const requestId = parsePositiveInt(req.params.requestId);
  if (!requestId) {
    return res.status(400).json({ message: 'Invalid request ID.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const reqRes = await client.query(
      `SELECT mr.*, u.full_name, u.email, u.phone AS manager_phone,
              COALESCE(h.title, mr.requested_hotel_name) AS hotel_title
       FROM manager_requests mr
       JOIN users u ON u.id = mr.user_id
       LEFT JOIN hotels h ON h.id = mr.requested_hotel_id
       WHERE mr.id = $1`,
      [requestId]
    );

    if (reqRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Manager request not found.' });
    }

    const requestRow = reqRes.rows[0];
    if (requestRow.status === 'APPROVED') {
      await client.query('ROLLBACK');
      return res.status(400).json({
        message: 'This manager request has already been approved.',
      });
    }

    const hotelTitle = String(requestRow.hotel_title || '').trim();
    if (!hotelTitle) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        message: 'Requested hotel name is missing on this request.',
      });
    }

    let assignedHotelId = requestRow.requested_hotel_id;

    if (!assignedHotelId) {
      const dupHotel = await client.query(
        'SELECT id FROM hotels WHERE LOWER(BTRIM(title)) = LOWER(BTRIM($1))',
        [hotelTitle]
      );
      if (dupHotel.rows.length > 0) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          message:
            'A hotel with this name already exists. Cannot create a duplicate hotel.',
        });
      }

      const defaultDescription = `${hotelTitle} managed by ${requestRow.full_name}. Contact ${requestRow.email} or ${requestRow.manager_phone} for bookings and property information.`;

      const createdHotelRes = await client.query(
        `INSERT INTO hotels (
          image, title, description, latitude, longitude, price,
          category, property_type, location, manager_id
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING id, title`,
        [
          DEFAULT_NEW_HOTEL_IMAGE,
          hotelTitle,
          defaultDescription,
          11.6643,
          78.146,
          150,
          'City Boutique',
          'Boutique Hotel',
          'Featured Destination',
          requestRow.user_id,
        ]
      );
      assignedHotelId = createdHotelRes.rows[0].id;
    } else {
      await client.query(
        `UPDATE hotels
         SET manager_id = $1,
             updated_at = NOW()
         WHERE id = $2`,
        [requestRow.user_id, assignedHotelId]
      );
    }

    await client.query(
      `UPDATE manager_requests
       SET status = 'APPROVED',
           requested_hotel_id = $1,
           reviewed_by = $2,
           reviewed_at = NOW(),
           rejection_reason = '',
           updated_at = NOW()
       WHERE id = $3`,
      [assignedHotelId, req.user.id, requestId]
    );

    await client.query(
      `UPDATE users
       SET status = 'APPROVED',
           assigned_hotel_id = $1,
           updated_at = NOW()
       WHERE id = $2`,
      [assignedHotelId, requestRow.user_id]
    );

    await client.query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE related_request_id = $1 AND type = 'MANAGER_REQUEST'`,
      [requestId]
    );

    await client.query(
      `INSERT INTO notifications (
        recipient_user_id, related_request_id, type, title, message
      ) VALUES ($1, $2, 'REQUEST_APPROVED', $3, $4)`,
      [
        requestRow.user_id,
        requestId,
        'Manager Request Approved',
        `Your hotel registration for "${hotelTitle}" has been approved! You can now log in and manage your hotel.`,
      ]
    );

    await client.query('COMMIT');

    return res.status(200).json({
      message: `Approved ${requestRow.full_name} and created hotel "${hotelTitle}".`,
      assignedHotelId,
    });
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code === '23505') {
      return res.status(409).json({
        message: 'A hotel with this name already exists.',
      });
    }
    return next(error);
  } finally {
    client.release();
  }
}

async function rejectManagerRequest(req, res, next) {
  const requestId = parsePositiveInt(req.params.requestId);
  if (!requestId) {
    return res.status(400).json({ message: 'Invalid request ID.' });
  }

  const reason = String(req.body?.reason || '').trim();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const reqRes = await client.query(
      `SELECT mr.*, u.full_name, u.email,
              COALESCE(h.title, mr.requested_hotel_name) AS hotel_title
       FROM manager_requests mr
       JOIN users u ON u.id = mr.user_id
       LEFT JOIN hotels h ON h.id = mr.requested_hotel_id
       WHERE mr.id = $1`,
      [requestId]
    );

    if (reqRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Manager request not found.' });
    }

    const requestRow = reqRes.rows[0];
    if (requestRow.status === 'REJECTED') {
      await client.query('ROLLBACK');
      return res.status(400).json({
        message: 'This manager request has already been rejected.',
      });
    }

    await client.query(
      `UPDATE manager_requests
       SET status = 'REJECTED',
           reviewed_by = $1,
           reviewed_at = NOW(),
           rejection_reason = $2,
           updated_at = NOW()
       WHERE id = $3`,
      [req.user.id, reason, requestId]
    );

    await client.query(
      `UPDATE users
       SET status = 'REJECTED',
           assigned_hotel_id = NULL,
           updated_at = NOW()
       WHERE id = $1`,
      [requestRow.user_id]
    );

    await client.query(
      `UPDATE hotels
       SET manager_id = NULL,
           updated_at = NOW()
       WHERE manager_id = $1`,
      [requestRow.user_id]
    );

    await client.query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE related_request_id = $1 AND type = 'MANAGER_REQUEST'`,
      [requestId]
    );

    await client.query(
      `INSERT INTO notifications (
        recipient_user_id, related_request_id, type, title, message
      ) VALUES ($1, $2, 'REQUEST_REJECTED', $3, $4)`,
      [
        requestRow.user_id,
        requestId,
        'Manager Request Rejected',
        reason
          ? `Your manager registration request for "${requestRow.hotel_title}" was rejected: ${reason}`
          : `Your manager registration request for "${requestRow.hotel_title}" was rejected by the Admin.`,
      ]
    );

    await client.query('COMMIT');

    return res.status(200).json({
      message: `Rejected manager request from ${requestRow.full_name}.`,
    });
  } catch (error) {
    await client.query('ROLLBACK');
    return next(error);
  } finally {
    client.release();
  }
}

async function updateManagerAccess(req, res, next) {
  const userId = parsePositiveInt(req.params.userId);
  if (!userId) {
    return res.status(400).json({ message: 'Invalid manager user ID.' });
  }

  const { status, assignedHotelId } = req.body || {};
  if (!['PENDING', 'APPROVED', 'REJECTED'].includes(status)) {
    return res.status(400).json({
      message: 'Status must be PENDING, APPROVED, or REJECTED.',
    });
  }

  const hotelIdVal =
    assignedHotelId !== null &&
    assignedHotelId !== undefined &&
    assignedHotelId !== ''
      ? parsePositiveInt(assignedHotelId)
      : null;

  if (status === 'APPROVED' && !hotelIdVal) {
    return res.status(400).json({
      message: 'An assigned hotel must be selected when approving a manager.',
    });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const mgrRes = await client.query(
      "SELECT id, full_name FROM users WHERE id = $1 AND role = 'MANAGER'",
      [userId]
    );
    if (mgrRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Manager account not found.' });
    }

    let hotelTitle = null;
    if (hotelIdVal) {
      const hotelRes = await client.query(
        'SELECT id, title FROM hotels WHERE id = $1',
        [hotelIdVal]
      );
      if (hotelRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({ message: 'Selected hotel does not exist.' });
      }
      hotelTitle = hotelRes.rows[0].title;
    }

    const nextHotelId = status === 'APPROVED' ? hotelIdVal : null;

    await client.query(
      `UPDATE users
       SET status = $1,
           assigned_hotel_id = $2,
           updated_at = NOW()
       WHERE id = $3`,
      [status, nextHotelId, userId]
    );

    await client.query(
      `UPDATE hotels
       SET manager_id = NULL,
           updated_at = NOW()
       WHERE manager_id = $1`,
      [userId]
    );

    if (nextHotelId) {
      await client.query(
        `UPDATE hotels
         SET manager_id = $1,
             updated_at = NOW()
         WHERE id = $2`,
        [userId, nextHotelId]
      );
    }

    await client.query(
      `UPDATE manager_requests
       SET status = $1,
           reviewed_by = $2,
           reviewed_at = NOW(),
           updated_at = NOW()
       WHERE user_id = $3`,
      [status, req.user.id, userId]
    );

    await client.query(
      `INSERT INTO notifications (
        recipient_user_id, type, title, message
      ) VALUES ($1, $2, $3, $4)`,
      [
        userId,
        status === 'APPROVED' ? 'REQUEST_APPROVED' : 'ACCESS_UPDATED',
        status === 'APPROVED'
          ? 'Manager Access Approved'
          : 'Manager Access Updated',
        status === 'APPROVED'
          ? `Admin updated your access: you are assigned to "${hotelTitle}".`
          : `Your manager access status was updated to ${status} by the Admin.`,
      ]
    );

    await client.query('COMMIT');

    return res.status(200).json({
      message: `Updated access for ${mgrRes.rows[0].full_name}.`,
    });
  } catch (error) {
    await client.query('ROLLBACK');
    return next(error);
  } finally {
    client.release();
  }
}

async function markNotificationRead(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ message: 'Invalid notification ID.' });
    }
    await query(
      'UPDATE notifications SET is_read = TRUE WHERE id = $1 AND recipient_user_id = $2',
      [id, req.user.id]
    );
    return res.status(200).json({ message: 'Notification marked as read.' });
  } catch (error) {
    return next(error);
  }
}

async function markAllNotificationsRead(req, res, next) {
  try {
    await query(
      'UPDATE notifications SET is_read = TRUE WHERE recipient_user_id = $1',
      [req.user.id]
    );
    return res.status(200).json({ message: 'All notifications marked as read.' });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getAdminDashboard,
  approveManagerRequest,
  rejectManagerRequest,
  updateManagerAccess,
  markNotificationRead,
  markAllNotificationsRead,
};
