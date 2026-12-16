const { validationResult } = require('express-validator');
const { query } = require('../config/db');

function parsePositiveInt(value) {
  if (!/^\d+$/.test(String(value))) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function mapRecordRow(row) {
  return {
    id: row.id,
    hotelId: row.hotel_id,
    title: row.title,
    recordType: row.record_type,
    description: row.description,
    price: Number(row.price),
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function assertHotelAccess(req, targetHotelId) {
  if (req.user.role === 'MANAGER') {
    if (
      !req.user.assignedHotelId ||
      Number(req.user.assignedHotelId) !== Number(targetHotelId)
    ) {
      return false;
    }
  }
  return true;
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

async function getHotelRecords(req, res, next) {
  try {
    const hotelId = parsePositiveInt(req.params.hotelId);
    if (!hotelId) {
      return res.status(400).json({ message: 'Invalid hotel ID.' });
    }

    if (!assertHotelAccess(req, hotelId)) {
      return res.status(403).json({
        message: 'Access denied. You can only view records for your assigned hotel.',
      });
    }

    const hotelCheck = await query('SELECT id FROM hotels WHERE id = $1', [
      hotelId,
    ]);
    if (hotelCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Hotel not found.' });
    }

    const result = await query(
      `SELECT * FROM hotel_records
       WHERE hotel_id = $1
       ORDER BY created_at DESC, id DESC`,
      [hotelId]
    );

    return res.status(200).json({
      records: result.rows.map(mapRecordRow),
    });
  } catch (error) {
    return next(error);
  }
}

async function createHotelRecord(req, res, next) {
  try {
    const hotelId = parsePositiveInt(req.params.hotelId);
    if (!hotelId) {
      return res.status(400).json({ message: 'Invalid hotel ID.' });
    }

    if (!assertHotelAccess(req, hotelId)) {
      return res.status(403).json({
        message:
          'Access denied. You can only add records under your assigned hotel.',
      });
    }

    const fieldErrors = extractFieldErrors(req);
    if (fieldErrors) {
      return res.status(400).json({
        message: 'Validation failed. Please check the record fields.',
        errors: fieldErrors,
      });
    }

    // For Managers, derive authoritative hotel ID strictly from PostgreSQL user assignment
    const authoritativeHotelId =
      req.user.role === 'MANAGER' ? Number(req.user.assignedHotelId) : hotelId;

    const hotelCheck = await query('SELECT id FROM hotels WHERE id = $1', [
      authoritativeHotelId,
    ]);
    if (hotelCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Hotel not found.' });
    }

    const { title, recordType = 'Room & Suite', description, price } = req.body;

    const insertRes = await query(
      `INSERT INTO hotel_records (
        hotel_id, title, record_type, description, price, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *`,
      [
        authoritativeHotelId,
        title.trim(),
        String(recordType || 'Room & Suite').trim(),
        description.trim(),
        Number(price),
        req.user.id,
      ]
    );

    return res.status(201).json({
      message: 'Hotel record added successfully.',
      record: mapRecordRow(insertRes.rows[0]),
    });
  } catch (error) {
    return next(error);
  }
}

async function updateHotelRecord(req, res, next) {
  try {
    const hotelId = parsePositiveInt(req.params.hotelId);
    const recordId = parsePositiveInt(req.params.recordId);
    if (!hotelId || !recordId) {
      return res.status(400).json({ message: 'Invalid hotel or record ID.' });
    }

    if (!assertHotelAccess(req, hotelId)) {
      return res.status(403).json({
        message:
          'Access denied. You can only edit records belonging to your assigned hotel.',
      });
    }

    const fieldErrors = extractFieldErrors(req);
    if (fieldErrors) {
      return res.status(400).json({
        message: 'Validation failed. Please check the record fields.',
        errors: fieldErrors,
      });
    }

    const authoritativeHotelId =
      req.user.role === 'MANAGER' ? Number(req.user.assignedHotelId) : hotelId;

    const existingRes = await query(
      'SELECT * FROM hotel_records WHERE id = $1 AND hotel_id = $2',
      [recordId, authoritativeHotelId]
    );

    if (existingRes.rows.length === 0) {
      return res.status(404).json({
        message: 'Hotel record not found for this hotel.',
      });
    }

    const { title, recordType = 'Room & Suite', description, price } = req.body;

    const updateRes = await query(
      `UPDATE hotel_records
       SET title = $1,
           record_type = $2,
           description = $3,
           price = $4,
           updated_at = NOW()
       WHERE id = $5 AND hotel_id = $6
       RETURNING *`,
      [
        title.trim(),
        String(recordType || 'Room & Suite').trim(),
        description.trim(),
        Number(price),
        recordId,
        authoritativeHotelId,
      ]
    );

    return res.status(200).json({
      message: 'Hotel record updated successfully.',
      record: mapRecordRow(updateRes.rows[0]),
    });
  } catch (error) {
    return next(error);
  }
}

async function deleteHotelRecord(req, res, next) {
  try {
    const hotelId = parsePositiveInt(req.params.hotelId);
    const recordId = parsePositiveInt(req.params.recordId);
    if (!hotelId || !recordId) {
      return res.status(400).json({ message: 'Invalid hotel or record ID.' });
    }

    if (!assertHotelAccess(req, hotelId)) {
      return res.status(403).json({
        message:
          'Access denied. You can only delete records belonging to your assigned hotel.',
      });
    }

    const authoritativeHotelId =
      req.user.role === 'MANAGER' ? Number(req.user.assignedHotelId) : hotelId;

    const deleteRes = await query(
      'DELETE FROM hotel_records WHERE id = $1 AND hotel_id = $2 RETURNING id',
      [recordId, authoritativeHotelId]
    );

    if (deleteRes.rows.length === 0) {
      return res.status(404).json({
        message: 'Hotel record not found for this hotel.',
      });
    }

    return res.status(200).json({
      message: 'Hotel record deleted successfully.',
      id: deleteRes.rows[0].id,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getHotelRecords,
  createHotelRecord,
  updateHotelRecord,
  deleteHotelRecord,
};
