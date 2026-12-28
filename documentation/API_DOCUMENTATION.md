# API Documentation (`/api/v1`)

## Public Endpoints
- `GET /api/v1/health` — Service health check
- `GET /api/v1/cities?search=` — List active cities with published record counts
- `GET /api/v1/cities/:citySlug` — City details and summary stats
- `GET /api/v1/cities/:cityId/accidents` — Paginated, filterable, sortable accident records (`page`, `limit`, `search`, `severity`, `date_from`, `date_to`, `year`, `month`)
- `GET /api/v1/cities/:cityId/dashboard` — City KPIs and chart aggregations
- `GET /api/v1/cities/:cityId/hotspots` — Published accident hotspots
- `GET /api/v1/cities/:cityId/route-risk` — Route polyline + proximity corridor hotspot matching

## Authentication
- `POST /api/v1/auth/login` — Returns JWT bearer token and user profile
- `GET /api/v1/auth/me` — Returns current authenticated user

## Protected Admin Endpoints (`Bearer <token>`)
- `GET /api/v1/admin/dashboard` — Platform-wide metrics and audit logs
- `GET /api/v1/admin/cities` — List cities accessible to the user
- `POST /api/v1/admin/cities` — Create city (`super_admin`)
- `PUT /api/v1/admin/cities/:cityId` — Update city (`super_admin` or assigned `city_admin`)
- `POST /api/v1/admin/datasets/upload` — Upload & validate CSV dataset
- `POST /api/v1/admin/datasets/:datasetId/publish` — Publish or withhold dataset
- `POST /api/v1/admin/hotspots/analyze` — Run `spatial-grid-v1` hotspot analysis
- `PUT /api/v1/admin/hotspots/:hotspotId` — Approve/publish/update hotspot
- `GET / POST /api/v1/admin/users` — Manage users and city permissions (`super_admin`)
