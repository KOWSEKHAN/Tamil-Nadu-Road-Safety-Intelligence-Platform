# Implementation Plan

## Phase 1: Project Audit & Architecture
- Inspect repository, environment, and existing documentation.
- Produce `PROJECT_AUDIT.md`, `IMPLEMENTATION_PLAN.md`, and `ARCHITECTURE.md`.

## Phase 2: Backend Foundation & Multi-City Database
- Initialize `backend/package.json` with Express, CORS, Multer, `csv-parse`, `bcryptjs`, `jsonwebtoken`, `dotenv`.
- Implement SQLite schema (`node:sqlite`) with all 14 multi-city entities:
  `cities`, `users`, `roles`, `user_city_permissions`, `data_sources`, `dataset_imports`, `accident_records`, `vehicle_information`, `road_segments`, `traffic_exposure`, `environmental_conditions`, `accident_hotspots`, `safety_interventions`, `administrative_audit_logs`.
- Seed default roles (`super_admin`, `city_admin`, `analyst`, `public_user`) and an initial Super Admin account (configurable via `.env`).
- Do **not** fabricate real accident records; provide an explicit, clearly labelled **Demo Mode** toggle/seed script only if requested, keeping production tables clean.

## Phase 3: Authentication, Roles & City-Level Permissions
- Implement `/api/v1/auth/login`, `/api/v1/auth/me`, `/api/v1/auth/register` (admin-controlled).
- Enforce RBAC and `user_city_permissions` on all `/api/v1/admin/*` and restricted endpoints.

## Phase 4: Frontend Design System & Shared Layout
- Initialize `frontend/` with React, Vite, React Router, Leaflet (`leaflet`, `react-leaflet`), Lucide Icons, and Recharts.
- Implement CSS design tokens (`#1769AA`, `#DCEEFF`, `#F3F8FC`, `#FFFFFF`, `#183247`, `#617587`, `#DCE5ED`, `#27865B`, `#D99A27`, `#C84646`).
- Build reusable UI components: Header, BurgerDrawer, Card, KpiCard, DataTable, Modal, EmptyState, LoadingState, Badge.

## Phase 5–11: Public City & Map Modules
- **Landing Page (`/`)**: Dynamic city search and responsive city card grid from `GET /api/v1/cities`.
- **City Navigation (`/city/:citySlug`)**: Interactive Leaflet map with accident markers, hotspot markers, layer controls, legend, and burger navigation.
- **Route Risk (`/city/:citySlug/route-risk`)**: Origin/destination search, configurable routing provider (OSRM / OpenRouteService via env), proximity corridor matching, and hotspot cards.
- **City Dashboard (`/city/:citySlug/dashboard`)**: KPI cards and interactive charts computed from city database records.
- **Accident Hotspots (`/city/:citySlug/hotspots`)**: Searchable, filterable, sortable hotspot cards with "View on Map".
- **Data View (`/city/:citySlug/data`)**: Backend-paginated, searchable, sortable, filterable accident explorer.
- **Ambulance (`/city/:citySlug/ambulance`)**: Clearly labelled future-upgrade coming-soon page.

## Phase 12: Protected Admin Portal (`/admin`)
- Admin Login, Admin Dashboard, City Management, Dataset Management (CSV upload, column validation, preview, error reporting, publish/withhold), Road Network, Hotspot Management, User & Role Management, Data Sources, and Audit Logs.

## Phase 13: Testing, Documentation & Production Build
- Run backend integration tests (startup, DB, auth, RBAC, city isolation, CSV validation, filtering, dashboard, hotspots).
- Run `npm run build` in `frontend/` and verify zero build errors.
- Complete `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `SETUP_GUIDE.md`, and `ADMIN_GUIDE.md`.
