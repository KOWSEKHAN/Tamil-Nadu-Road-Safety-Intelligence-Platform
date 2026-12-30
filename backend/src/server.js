import express from 'express';
import cors from 'cors';
import { config } from './config/env.js';
import { getDb } from './db/database.js';
import { verifyDatabaseConnection } from './db/libsqlAdapter.js';
import authRoutes from './routes/authRoutes.js';
import publicCityRoutes from './routes/publicCityRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

export function createApp() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    getDb();
  }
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

  app.get('/api/v1/health', async (req, res) => {
    try {
      if (isProd) {
        await verifyDatabaseConnection();
        return res.json({
          status: 'ok',
          service: 'road-safety-intelligence-api',
          database: 'connected',
          provider: 'turso',
        });
      }
      const db = getDb();
      const row = db.prepare('SELECT 1 AS connection_test').get();
      if (row?.connection_test !== 1) throw new Error('DB check failed');
      return res.json({
        status: 'ok',
        service: 'road-safety-intelligence-api',
        database: 'connected',
        provider: 'sqlite',
      });
    } catch {
      return res.status(503).json({
        status: 'error',
        service: 'road-safety-intelligence-api',
        database: 'disconnected',
      });
    }
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/cities', publicCityRoutes);
  app.use('/api/v1/admin', adminRoutes);

  app.use((err, req, res, next) => {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: `File exceeds maximum size of ${config.maxUploadSizeMb}MB` });
    }
    console.error('[API Error]', err.message);
    res.status(err.status || 500).json({
      error: isProd ? 'Internal server error' : err.message || 'Internal server error',
    });
  });

  return app;
}

if (process.argv[1] && process.argv[1].endsWith('server.js')) {
  const start = async () => {
    if (process.env.NODE_ENV === 'production') {
      await verifyDatabaseConnection();
      console.log('Verified remote Turso database connectivity.');
    }
    const app = createApp();
    const server = app.listen(config.port, '0.0.0.0', () => {
      console.log(`Road Safety Intelligence API listening on http://0.0.0.0:${config.port}`);
    });

    const shutdown = (signal) => {
      console.log(`Received ${signal}, shutting down gracefully...`);
      server.close(() => {
        process.exit(0);
      });
    };
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  };

  start().catch((err) => {
    console.error('Startup failed:', err.message);
    process.exit(1);
  });
}
