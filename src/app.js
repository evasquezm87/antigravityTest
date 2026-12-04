import express from 'express';
import multer from 'multer';
import { createPdfRouter } from './routes/pdfRoutes.js';

export function createApp(options = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'pdf-text-extractor-api',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/pdf', createPdfRouter(options));

  // Manejo centralizado de errores
  app.use((err, _req, res, _next) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
          error: 'El archivo excede el tamaño máximo permitido.',
        });
      }
      return res.status(400).json({
        error: `Error al subir el archivo: ${err.message}`,
      });
    }

    const status = err.statusCode || 500;
    return res.status(status).json({
      error: status >= 500 ? 'Error interno del servidor.' : err.message,
    });
  });

  return app;
}
