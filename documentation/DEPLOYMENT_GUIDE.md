# Production Deployment Guide

## 1. Prerequisites
- **Node.js** `v24+` (required for built-in `node:sqlite`)
- **npm** `v11+`
- Persistent filesystem/disk volume for `backend/data/road_safety.db`

## 2. Environment Variables (`backend/.env`)
Copy `backend/.env.example` to `backend/.env` and set production values:
```env
NODE_ENV=production
PORT=5000
JWT_SECRET=<strong-random-secret>
DATABASE_PATH=./data/road_safety.db
CORS_ORIGIN=https://your-frontend-domain.example
ROUTING_PROVIDER=osrm
ROUTING_API_URL=https://router.project-osrm.org
MAX_UPLOAD_SIZE_MB=25
DEFAULT_ADMIN_EMAIL=admin@roadsafety.tn.gov.in
DEFAULT_ADMIN_PASSWORD=<strong-password>
```
> **Security Note:** Never commit `backend/.env` or `data/exports/admin_city_credentials.csv` to Git (both are listed in `.gitignore`).

## 3. Build & Startup Commands
```powershell
# Install & build frontend
cd frontend
npm install
npm run build

# Install & start backend
cd ..\backend
npm install
npm start
```

## 4. Health Check
- `GET /api/v1/health` → `{ "status": "ok", "service": "road-safety-intelligence-api" }`

## 5. Persistent Storage & Backups
- SQLite database: `backend/data/road_safety.db`
- **Important:** Do **not** deploy SQLite on an ephemeral filesystem or with multiple concurrent writer instances. Mount a persistent disk volume and back up `road_safety.db` regularly to an external backup location.
- To restore from a backup, stop the backend process, copy the verified backup `.db` file to `backend/data/road_safety.db`, and restart the backend.

## 6. Verification Commands
```powershell
cd backend
npm test

cd ..\frontend
npm run build
```
