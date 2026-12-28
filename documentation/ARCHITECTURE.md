# System Architecture

## 1. High-Level Architecture

The Multi-City Road Safety Intelligence Platform follows a decoupled client-server architecture:

```
┌─────────────────────────────────────────────────────────────┐
│                    React + Vite Frontend                    │
│  Design System (TN Gov-inspired White & Gentle Blue)        │
│  Leaflet Maps │ Recharts │ CityContext │ AuthContext         │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTP / JSON (/api/v1/*)
┌──────────────────────────▼──────────────────────────────────┐
│                  Node.js + Express Backend                  │
│  Auth (JWT) │ RBAC + City Isolation │ CSV Ingestion Engine  │
│  Spatial Corridor & Hotspot Analysis │ Audit Logger         │
└──────────────────────────┬──────────────────────────────────┘
                           │ SQL (node:sqlite / PostGIS-ready)
┌──────────────────────────▼──────────────────────────────────┐
│                 Multi-City Relational Database              │
│  cities, users, roles, user_city_permissions,               │
│  accident_records, accident_hotspots, dataset_imports, ...  │
└─────────────────────────────────────────────────────────────┘
```

## 2. Multi-City Isolation & Data Integrity

- Every city-scoped table (`accident_records`, `accident_hotspots`, `dataset_imports`, `road_segments`, `traffic_exposure`, `environmental_conditions`, `safety_interventions`) carries a mandatory `city_id` foreign key.
- Public endpoints only return data for `status = 'active'` cities and `is_published = 1` datasets.
- Administrative endpoints enforce both **Role-Based Access Control (RBAC)** and **City-Level Permissions** (`user_city_permissions`), preventing a `city_admin` or `analyst` from reading or modifying another city's restricted data.
- Synthetic/demo data is strictly separated from verified records (`is_synthetic = 1` flag) and is never presented as official government data.
