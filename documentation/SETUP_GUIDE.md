# Local Setup Guide (Windows)

## Prerequisites
- **Node.js** v24+ and **npm** v11+

## 1. Backend Setup
```powershell
cd backend
copy .env.example .env
npm install
npm start
```
The API server starts on `http://localhost:5000`.

## 2. Frontend Setup
```powershell
cd frontend
npm install
npm run dev
```
The frontend opens on `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.

## 3. Running Tests & Production Build
```powershell
# Backend integration tests
cd backend
npm test

# Frontend production build
cd frontend
npm run build
```
