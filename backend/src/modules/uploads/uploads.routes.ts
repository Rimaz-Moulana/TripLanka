import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { authenticate } from '../../middleware/auth.js';
import { env } from '../../config/env.js';
import { generateRandomToken } from '../../common/crypto.js';
import { ValidationError } from '../../common/errors.js';
import { sendSuccess } from '../../common/response.js';
import { prisma } from '../../config/prisma.js';

const uploadDir = path.resolve(process.cwd(), env.UPLOAD_DIR);
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '');
    cb(null, `${Date.now()}-${generateRandomToken(8)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: env.MAX_UPLOAD_SIZE_MB * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      return cb(new ValidationError('Unsupported file type. Allowed: JPEG, PNG, WEBP, PDF.'));
    }
    cb(null, true);
  },
});

const router = Router();

router.post('/', authenticate(), upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      throw new ValidationError('No file uploaded.');
    }
    const url = `/uploads/${req.file.filename}`;
    const attachment = await prisma.attachment.create({
      data: {
        entityType: String(req.body.entityType || 'general'),
        entityId: String(req.body.entityId || 'general'),
        uploadedById: req.user!.id,
        fileName: req.file.originalname,
        storedKey: req.file.filename,
        url,
        mimeType: req.file.mimetype,
        sizeBytes: req.file.size,
      },
    });
    return sendSuccess(res, attachment, 201);
  } catch (err) {
    return next(err);
  }
});

export default router;
