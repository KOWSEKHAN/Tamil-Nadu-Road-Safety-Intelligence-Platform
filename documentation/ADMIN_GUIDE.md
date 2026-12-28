# Administrator Guide

## Default Super Admin
On first startup, the backend seeds a Super Admin account using `DEFAULT_ADMIN_EMAIL` and `DEFAULT_ADMIN_PASSWORD` from `backend/.env` (default: `admin@roadsafety.tn.gov.in` / `ChangeMe@2026!`). Change this password immediately in production.

## Onboarding a New City
1. Sign in at `/admin`.
2. Open the **Cities** tab and fill in City Name, State, Center Coordinates, and Reporting Period.
3. Click **Add City**. The city immediately becomes available on the public landing page (`/`) without any frontend code changes.

## Uploading & Publishing Accident Datasets
1. Open the **Datasets** tab.
2. Select the target city and upload a `.csv` file.
3. The ingestion engine validates required fields (`accident_date`, `accident_severity`), coordinates, and duplicates.
4. Click **Publish** to make the validated records visible on the public map, dashboard, and data explorer.
5. Click **Run Hotspot Analysis** on the **Cities** tab to generate candidate spatial hotspots.
