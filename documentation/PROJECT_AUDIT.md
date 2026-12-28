# Project Audit

## 1. Executive Summary

An initial audit of `c:\Users\ELCOT\Desktop\Road-Safety-Intelligence` was conducted prior to implementation. The repository is currently in an early documentation-only state with no source code in `backend/`, `frontend/`, `src/`, or `tests/`.

## 2. Existing Folder Structure

| Directory / File | Status | Notes |
|---|---|---|
| `.git` | Initialized | `master` branch, no commits yet. |
| `backend/` | Empty | Ready for backend implementation. |
| `frontend/` | Empty | Ready for React + Vite frontend. |
| `data/` (`raw/`, `processed/`, `external/`) | Empty | Ready for dataset storage. |
| `documentation/project_charter.md` | Present | Defines project scope, objectives, and research limitations. |
| `documentation/data_requirements.md` | Present | Defines canonical fields for accidents, roads, traffic, and weather. |
| `research/data_source_inventory.md` | Present | Research notes on potential data sources. |
| `research/research_questions.md` | Present | Research questions for geospatial risk assessment. |
| `notebooks/` | Empty | Reserved for future data science notebooks. |
| `src/` (`analysis/`, `data_collection/`, `geospatial/`, `models/`, `preprocessing/`) | Empty | Reserved for offline analytical pipelines. |
| `tests/` | Empty | Ready for automated tests. |

## 3. Environment & Runtime Audit

- **Operating System:** Windows
- **Node.js:** `v24.16.0` (includes built-in `node:sqlite` and `node:test`)
- **npm:** `11.13.0`
- **Python:** Not installed on host
- **PostgreSQL / Docker:** Not installed on host

### Architectural Decision
Because Python, PostgreSQL, and Docker are not installed on the local machine, implementing the backend in **Node.js (Express) + SQLite (`node:sqlite`)** ensures the entire platform, database, and test suite run natively out-of-the-box without requiring external runtime installations. The database schema uses UUID primary keys, foreign key constraints, and GeoJSON/bounding-box spatial representations that map cleanly to PostgreSQL + PostGIS for production deployment.

## 4. What Can Be Reused vs. Created

- **Reused:** Existing `documentation/` and `research/` files, folder layout (`backend/`, `frontend/`, `tests/`, `data/`), and canonical field definitions from `documentation/data_requirements.md`.
- **To Be Created:**
  - `backend/`: Express API (`/api/v1/...`), SQLite database layer, JWT/HMAC auth, RBAC + city-level permissions, CSV dataset ingestion & validation, spatial hotspot analysis, route-risk corridor matching, and audit logging.
  - `frontend/`: React + Vite application with Tamil Nadu Government-inspired white & gentle blue design system, Leaflet maps, Recharts/SVG analytics, all 5 city modules, and protected Admin Portal.
  - `tests/`: Automated backend API, RBAC, city-isolation, and dataset validation tests.
