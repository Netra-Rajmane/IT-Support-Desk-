const path = require('path');
const fs = require('fs');
const multer = require('multer');

// Allowed MIME types — validated server-side, not trusting file extension alone
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

// Ensure upload directories exist at startup
const UPLOAD_ROOT = path.join(__dirname, '../../uploads');
const BEFORE_DIR = path.join(UPLOAD_ROOT, 'before');
const AFTER_DIR = path.join(UPLOAD_ROOT, 'after');

[UPLOAD_ROOT, BEFORE_DIR, AFTER_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

/**
 * Build a multer instance for a given sub-folder ('before' | 'after').
 * Validates both MIME type and file extension to prevent spoofing.
 */
const buildUpload = (subfolder) => {
  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, path.join(UPLOAD_ROOT, subfolder));
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
      cb(null, `${unique}${ext}`);
    },
  });

  const fileFilter = (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mimeOk = ALLOWED_MIME_TYPES.includes(file.mimetype);
    const extOk = ALLOWED_EXTENSIONS.includes(ext);

    if (mimeOk && extOk) {
      return cb(null, true);
    }
    return cb(
      Object.assign(
        new Error('Only JPG, JPEG, PNG and WEBP images are allowed.'),
        { code: 'INVALID_FILE_TYPE', status: 400 }
      ),
      false
    );
  };

  return multer({
    storage,
    fileFilter,
    limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  });
};

const uploadBefore = buildUpload('before');
const uploadAfter = buildUpload('after');

/**
 * Express error-handling wrapper for multer errors.
 * Converts multer-specific errors into clean JSON 400 responses.
 */
const handleUploadError = (err, _req, res, next) => {
  if (!err) return next();

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: 'File is too large. Maximum size is 5 MB.' });
  }
  if (err.code === 'INVALID_FILE_TYPE') {
    return res.status(400).json({ message: err.message });
  }
  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    return res.status(400).json({ message: 'Unexpected field name in upload request.' });
  }
  // Generic multer error
  if (err.name === 'MulterError') {
    return res.status(400).json({ message: `Upload error: ${err.message}` });
  }
  return next(err);
};

module.exports = { uploadBefore, uploadAfter, handleUploadError, UPLOAD_ROOT, BEFORE_DIR, AFTER_DIR };
