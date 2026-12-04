import { Router } from 'express';
import multer from 'multer';
import { extractTextFromPdf } from '../services/pdfService.js';

const DEFAULT_MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export function createPdfRouter({ maxFileSizeBytes = DEFAULT_MAX_FILE_SIZE_BYTES } = {}) {
  const router = Router();

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: maxFileSizeBytes,
      files: 1,
    },
    fileFilter: (_req, file, cb) => {
      const isPdfMime = file.mimetype === 'application/pdf';
      const isPdfExt = file.originalname?.toLowerCase().endsWith('.pdf');
      if (isPdfMime || isPdfExt) {
        cb(null, true);
      } else {
        const error = new Error('Solo se permiten archivos PDF (.pdf).');
        error.statusCode = 400;
        cb(error);
      }
    },
  });

  router.post('/extract', upload.single('file'), async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          error: 'Debes adjuntar un archivo PDF en el campo "file".',
        });
      }

      const result = await extractTextFromPdf(req.file.buffer);

      return res.json({
        fileName: req.file.originalname,
        sizeBytes: req.file.size,
        ...result,
      });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
