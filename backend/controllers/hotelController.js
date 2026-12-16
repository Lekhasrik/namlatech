const { validationResult } = require('express-validator');
const { pool, query } = require('../config/db');
const {
  deleteLocalImageIfExists,
  saveBase64ImageToUploads,
} = require('../middleware/upload');

function mapHotelRow(row) {
  return {
    id: row.id,
    image: row.image,
    title: row.title,
    description: row.description,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    price: Number(row.price),
    category: row.category || 'City Boutique',
    propertyType: row.property_type || 'Boutique Hotel',
    rating: Number(row.rating ?? 4.5),
    reviewCount: Number(row.review_count ?? 0),
    location: row.location || 'Featured Destination',
    managerId: row.manager_id || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function parsePositiveInt(value) {
  if (!/^\d+$/.test(String(value))) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

async function cleanupUploadedFile(req) {
  if (req.file?.filename) {
    await deleteLocalImageIfExists(`/uploads/${req.file.filename}`);
  }
}

const SORT_CLAUSE_MAP = {
  best_match: 'ORDER BY id DESC',
  price_asc: 'ORDER BY price ASC, id DESC',
  price_desc: 'ORDER BY price DESC, id DESC',
  rating_desc: 'ORDER BY rating DESC, id DESC',
  name_asc: 'ORDER BY LOWER(title) ASC, id DESC',
};

async function getHotels(req, res, next) {
  try {
    const {
      search = '',
      minPrice = '',
      maxPrice = '',
      category = '',
      propertyTypes = '',
      minRating = '',
      sortBy = 'best_match',
      page = '1',
      limit = '5',
      offset,
    } = req.query;

    const conditions = [];
    const params = [];

    // Strict server-side isolation: Managers may only view their assigned hotel
    if (req.user?.role === 'MANAGER') {
      if (!req.user.assignedHotelId) {
        return res.status(403).json({
          message: 'No hotel is assigned to your manager account.',
        });
      }
      params.push(Number(req.user.assignedHotelId));
      conditions.push(`id = $${params.length}`);
    }

    if (typeof search === 'string' && search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(`title ILIKE $${params.length}`);
    }

    if (minPrice !== '' && minPrice !== undefined) {
      const minVal = Number(minPrice);
      if (Number.isNaN(minVal) || minVal < 0) {
        return res.status(400).json({
          message: 'minPrice must be a valid non-negative number.',
        });
      }
      params.push(minVal);
      conditions.push(`price >= $${params.length}`);
    }

    if (maxPrice !== '' && maxPrice !== undefined) {
      const maxVal = Number(maxPrice);
      if (Number.isNaN(maxVal) || maxVal < 0) {
        return res.status(400).json({
          message: 'maxPrice must be a valid non-negative number.',
        });
      }
      params.push(maxVal);
      conditions.push(`price <= $${params.length}`);
    }

    if (category && category !== 'All Hotels') {
      params.push(String(category).trim());
      conditions.push(`category = $${params.length}`);
    }

    const typeList = Array.isArray(propertyTypes)
      ? propertyTypes.map((t) => String(t).trim()).filter(Boolean)
      : String(propertyTypes || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);

    if (typeList.length > 0) {
      params.push(typeList);
      conditions.push(`property_type = ANY($${params.length})`);
    }

    if (minRating !== '' && minRating !== undefined) {
      const ratingVal = Number(minRating);
      if (Number.isNaN(ratingVal) || ratingVal < 0 || ratingVal > 5) {
        return res.status(400).json({
          message: 'minRating must be between 0 and 5.',
        });
      }
      params.push(ratingVal);
      conditions.push(`rating >= $${params.length}`);
    }

    const parsedLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 5));
    const parsedPage = Math.max(1, Number.parseInt(page, 10) || 1);
    const parsedOffset =
      offset !== undefined && offset !== ''
        ? Math.max(0, Number.parseInt(offset, 10) || 0)
        : (parsedPage - 1) * parsedLimit;

    const whereSql =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderSql = SORT_CLAUSE_MAP[sortBy] || SORT_CLAUSE_MAP.best_match;

    const countResult = await query(
      `SELECT COUNT(*)::int AS total FROM hotels ${whereSql}`,
      params
    );
    const totalRecords = countResult.rows[0]?.total || 0;
    const totalPages = Math.max(1, Math.ceil(totalRecords / parsedLimit));

    const safePage =
      offset !== undefined && offset !== ''
        ? Math.floor(parsedOffset / parsedLimit) + 1
        : Math.min(parsedPage, totalPages);
    const effectiveOffset =
      offset !== undefined && offset !== ''
        ? parsedOffset
        : (safePage - 1) * parsedLimit;

    const dataParams = [...params, parsedLimit, effectiveOffset];
    const limitParamIdx = params.length + 1;
    const offsetParamIdx = params.length + 2;

    const rowsResult = await query(
      `SELECT * FROM hotels ${whereSql} ${orderSql} LIMIT $${limitParamIdx} OFFSET $${offsetParamIdx}`,
      dataParams
    );

    const typeCountsQuery =
      req.user?.role === 'MANAGER' && req.user.assignedHotelId
        ? query(
            'SELECT property_type, COUNT(*)::int AS count FROM hotels WHERE id = $1 GROUP BY property_type',
            [Number(req.user.assignedHotelId)]
          )
        : query(
            'SELECT property_type, COUNT(*)::int AS count FROM hotels GROUP BY property_type'
          );
    const typeCountsResult = await typeCountsQuery;
    const propertyTypeCounts = typeCountsResult.rows.reduce((acc, row) => {
      acc[row.property_type] = row.count;
      return acc;
    }, {});

    return res.status(200).json({
      hotels: rowsResult.rows.map(mapHotelRow),
      totalRecords,
      totalPages,
      page: safePage,
      limit: parsedLimit,
      offset: effectiveOffset,
      propertyTypeCounts,
    });
  } catch (error) {
    return next(error);
  }
}

async function getHotelById(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ message: 'Invalid hotel ID.' });
    }

    if (
      req.user?.role === 'MANAGER' &&
      Number(req.user.assignedHotelId) !== Number(id)
    ) {
      return res.status(403).json({
        message: 'Access denied. You can only access your assigned hotel.',
      });
    }

    const result = await query('SELECT * FROM hotels WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Hotel not found.' });
    }

    return res.status(200).json({ hotel: mapHotelRow(result.rows[0]) });
  } catch (error) {
    return next(error);
  }
}

async function createHotel(req, res, next) {
  try {
    const validationErrors = validationResult(req);
    const fieldErrors = {};

    if (!validationErrors.isEmpty()) {
      for (const err of validationErrors.array()) {
        if (!fieldErrors[err.path]) {
          fieldErrors[err.path] = err.msg;
        }
      }
    }

    if (!req.file) {
      fieldErrors.image = 'Hotel image file is required.';
    }

    if (Object.keys(fieldErrors).length > 0) {
      await cleanupUploadedFile(req);
      return res.status(400).json({
        message: 'Validation failed. Please check the submitted fields.',
        errors: fieldErrors,
      });
    }

    const imagePath = `/uploads/${req.file.filename}`;
    const {
      title,
      description,
      latitude,
      longitude,
      price,
      category = 'City Boutique',
      propertyType = 'Boutique Hotel',
      location = 'Featured Destination',
    } = req.body;

    const result = await query(
      `INSERT INTO hotels (
        image, title, description, latitude, longitude, price,
        category, property_type, location, manager_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *`,
      [
        imagePath,
        title.trim(),
        description.trim(),
        Number(latitude),
        Number(longitude),
        Number(price),
        String(category || 'City Boutique').trim(),
        String(propertyType || 'Boutique Hotel').trim(),
        String(location || 'Featured Destination').trim() || 'Featured Destination',
        req.user?.id || null,
      ]
    );

    return res.status(201).json({
      message: 'Hotel created successfully.',
      hotel: mapHotelRow(result.rows[0]),
    });
  } catch (error) {
    await cleanupUploadedFile(req);
    if (error.code === '23505') {
      return res.status(409).json({
        message: 'A hotel with this name already exists.',
        errors: { title: 'A hotel with this name already exists.' },
      });
    }
    return next(error);
  }
}

async function updateHotel(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      await cleanupUploadedFile(req);
      return res.status(400).json({ message: 'Invalid hotel ID.' });
    }

    if (
      req.user?.role === 'MANAGER' &&
      Number(req.user.assignedHotelId) !== Number(id)
    ) {
      await cleanupUploadedFile(req);
      return res.status(403).json({
        message:
          'Access denied. You can only update your assigned hotel.',
      });
    }

    const validationErrors = validationResult(req);
    if (!validationErrors.isEmpty()) {
      await cleanupUploadedFile(req);
      const fieldErrors = {};
      for (const err of validationErrors.array()) {
        if (!fieldErrors[err.path]) {
          fieldErrors[err.path] = err.msg;
        }
      }
      return res.status(400).json({
        message: 'Validation failed. Please check the submitted fields.',
        errors: fieldErrors,
      });
    }

    const existingResult = await query('SELECT * FROM hotels WHERE id = $1', [
      id,
    ]);
    if (existingResult.rows.length === 0) {
      await cleanupUploadedFile(req);
      return res.status(404).json({ message: 'Hotel not found.' });
    }

    const existing = existingResult.rows[0];
    const nextImage = req.file
      ? `/uploads/${req.file.filename}`
      : existing.image;

    const {
      title,
      description,
      latitude,
      longitude,
      price,
      category,
      propertyType,
      location,
    } = req.body;

    const updateResult = await query(
      `UPDATE hotels
       SET image = $1,
           title = $2,
           description = $3,
           latitude = $4,
           longitude = $5,
           price = $6,
           category = $7,
           property_type = $8,
           location = $9,
           updated_at = NOW()
       WHERE id = $10
       RETURNING *`,
      [
        nextImage,
        title.trim(),
        description.trim(),
        Number(latitude),
        Number(longitude),
        Number(price),
        category ? String(category).trim() : existing.category,
        propertyType ? String(propertyType).trim() : existing.property_type,
        location !== undefined ? String(location).trim() : existing.location,
        id,
      ]
    );

    if (req.file && existing.image && existing.image !== nextImage) {
      await deleteLocalImageIfExists(existing.image);
    }

    return res.status(200).json({
      message: 'Hotel updated successfully.',
      hotel: mapHotelRow(updateResult.rows[0]),
    });
  } catch (error) {
    await cleanupUploadedFile(req);
    if (error.code === '23505') {
      return res.status(409).json({
        message: 'A hotel with this name already exists.',
        errors: { title: 'A hotel with this name already exists.' },
      });
    }
    return next(error);
  }
}

async function deleteHotel(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ message: 'Invalid hotel ID.' });
    }

    const result = await query(
      'DELETE FROM hotels WHERE id = $1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Hotel not found.' });
    }

    const deleted = result.rows[0];
    await deleteLocalImageIfExists(deleted.image);

    return res.status(200).json({
      message: 'Hotel deleted successfully.',
      id: deleted.id,
    });
  } catch (error) {
    return next(error);
  }
}

async function migrateHotels(req, res, next) {
  const { hotels } = req.body || {};
  if (!Array.isArray(hotels)) {
    return res.status(400).json({
      message: 'Request body must include a hotels array.',
    });
  }

  const client = await pool.connect();
  const savedUploadPaths = [];

  try {
    await client.query('BEGIN');

    const existingTitlesRes = await client.query(
      'SELECT LOWER(title) AS lower_title FROM hotels'
    );
    const existingTitles = new Set(
      existingTitlesRes.rows.map((row) => row.lower_title)
    );

    let importedCount = 0;
    let skippedCount = 0;
    const importedHotels = [];

    for (const item of hotels) {
      if (!item || typeof item.title !== 'string' || !item.title.trim()) {
        skippedCount += 1;
        continue;
      }

      const normalizedTitle = item.title.trim().toLowerCase();
      if (existingTitles.has(normalizedTitle)) {
        skippedCount += 1;
        continue;
      }

      const lat = Number(item.latitude);
      const lng = Number(item.longitude);
      const price = Number(item.price);

      if (
        Number.isNaN(lat) ||
        lat < -90 ||
        lat > 90 ||
        Number.isNaN(lng) ||
        lng < -180 ||
        lng > 180 ||
        Number.isNaN(price) ||
        price <= 0 ||
        !item.description ||
        !item.image
      ) {
        skippedCount += 1;
        continue;
      }

      let storedImagePath = item.image;
      if (
        typeof item.image === 'string' &&
        item.image.startsWith('data:image/')
      ) {
        storedImagePath = await saveBase64ImageToUploads(item.image);
        savedUploadPaths.push(storedImagePath);
      } else if (
        typeof item.image === 'string' &&
        item.image.startsWith('blob:')
      ) {
        skippedCount += 1;
        continue;
      }

      const insertRes = await client.query(
        `INSERT INTO hotels (
          image, title, description, latitude, longitude, price,
          category, property_type, rating, review_count, location, manager_id
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING *`,
        [
          storedImagePath,
          item.title.trim(),
          String(item.description).trim(),
          lat,
          lng,
          price,
          item.category || 'City Boutique',
          item.propertyType || 'Boutique Hotel',
          Number(item.rating || 4.5),
          Number(item.reviewCount || 0),
          item.location || 'Featured Destination',
          req.user?.id || null,
        ]
      );

      existingTitles.add(normalizedTitle);
      importedCount += 1;
      importedHotels.push(mapHotelRow(insertRes.rows[0]));
    }

    await client.query('COMMIT');

    return res.status(200).json({
      message:
        importedCount > 0
          ? `Imported ${importedCount} hotel(s) into PostgreSQL.`
          : 'No new hotels needed migration (all existing records already present).',
      importedCount,
      skippedCount,
      hotels: importedHotels,
    });
  } catch (error) {
    await client.query('ROLLBACK');
    for (const filePath of savedUploadPaths) {
      await deleteLocalImageIfExists(filePath);
    }
    return next(error);
  } finally {
    client.release();
  }
}

module.exports = {
  getHotels,
  getHotelById,
  createHotel,
  updateHotel,
  deleteHotel,
  migrateHotels,
};
