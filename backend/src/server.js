import express from 'express';
import cors from 'cors';
import { config } from './config/env.js';
import { getDb } from './db/database.js';
import authRoutes from './routes/authRoutes.js';
import publicCityRoutes from './routes/publicCityRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

export function createApp() {
  getDb();
  const app = express();

  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(cors({ origin: config.corsOrigin, credentials: true }));
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/v1/health', (req, res) => {
    res.json({ status: 'ok', service: 'road-safety-intelligence-api' });
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/cities', publicCityRoutes);
  app.use('/api/v1/admin', adminRoutes);

  app.use((err, req, res, next) => {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: `File exceeds maximum size of ${config.maxUploadSizeMb}MB` });
    }
    const isProd = process.env.NODE_ENV === 'production';
    console.error('[API Error]', err.message);
    res.status(err.status || 500).json({
      error: isProd ? 'Internal server error' : err.message || 'Internal server error',
    });
  });

  return app;
}

if (process.argv[1] && process.argv[1].endsWith('server.js')) {
  const app = createApp();
  const server = app.listen(config.port, () => {
    console.log(`Road Safety Intelligence API listening on http://localhost:${config.port}`);
  });

  const shutdown = (signal) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    server.close(() => {
      process.exit(0);
    });
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}
