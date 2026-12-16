const fs = require('fs');
const path = require('path');
const multer = require('multer');

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);
const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const rawExt = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(rawExt) ? rawExt : '.jpg';
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `hotel-${uniqueSuffix}${safeExt}`);
  },
});

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const isMimeAllowed = ALLOWED_MIME_TYPES.has(file.mimetype);
  const isExtAllowed = ALLOWED_EXTENSIONS.has(ext);

  if (!isMimeAllowed || !isExtAllowed) {
    const error = new Error(
      'Invalid image file type. Only JPG, JPEG, PNG, and WEBP images are allowed.'
    );
    error.statusCode = 400;
    return cb(error, false);
  }

  return cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
});

async function deleteLocalImageIfExists(imagePath) {
  if (!imagePath || typeof imagePath !== 'string') return;
  if (!imagePath.startsWith('/uploads/') && !imagePath.startsWith('uploads/')) {
    return;
  }

  const filename = path.basename(imagePath);
  if (!filename || filename === '.gitkeep') return;

  const targetPath = path.join(UPLOADS_DIR, filename);
  if (!targetPath.startsWith(UPLOADS_DIR)) return;

  try {
    await fs.promises.unlink(targetPath);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.warn(`Failed to delete image file ${filename}:`, err.message);
    }
  }
}

async function saveBase64ImageToUploads(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
    return dataUrl;
  }

  const match = dataUrl.match(
    /^data:image\/(png|jpe?g|webp);base64,([A-Za-z0-9+/=]+)$/i
  );
  if (!match) {
    throw new Error('Invalid base64 image payload during migration.');
  }

  const format = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > MAX_FILE_SIZE_BYTES) {
    throw new Error('Migrated image exceeds maximum 5MB size limit.');
  }

  const filename = `hotel-${Date.now()}-${Math.round(
    Math.random() * 1e6
  )}.${format}`;
  const fullPath = path.join(UPLOADS_DIR, filename);
  await fs.promises.writeFile(fullPath, buffer);
  return `/uploads/${filename}`;
}

module.exports = {
  UPLOADS_DIR,
  uploadHotelImage: upload.single('image'),
  deleteLocalImageIfExists,
  saveBase64ImageToUploads,
};
