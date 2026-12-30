import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const config = {
  port: Number(process.env.PORT) || 5000,
  jwtSecret: process.env.JWT_SECRET || 'dev-road-safety-secret-key-change-in-prod',
  databasePath: process.env.DATABASE_PATH
    ? path.resolve(__dirname, '../../', process.env.DATABASE_PATH)
    : path.resolve(__dirname, '../../data/road_safety.db'),
  tursoDatabaseUrl: process.env.TURSO_DATABASE_URL || '',
  tursoAuthToken: process.env.TURSO_AUTH_TOKEN || '',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  routingProvider: process.env.ROUTING_PROVIDER || 'osrm',
  routingApiUrl: process.env.ROUTING_API_URL || 'https://router.project-osrm.org',
  routingApiKey: process.env.ROUTING_API_KEY || '',
  maxUploadSizeMb: Number(process.env.MAX_UPLOAD_SIZE_MB) || 25,
  defaultAdminEmail: process.env.DEFAULT_ADMIN_EMAIL || 'admin@roadsafety.tn.gov.in',
  defaultAdminPassword: process.env.DEFAULT_ADMIN_PASSWORD || 'ChangeMe@2026!',
};
