# Data Requirements

## 1. Project Study Area

**Study Area:** Coimbatore City, Tamil Nadu, India

**Initial Geographic Scope:** Major roads, junctions, and accident-prone locations within Coimbatore City.

**Preferred Data Period:** 2020–2025, subject to availability and consistency.

## 2. Required Datasets

### 2.1 Road Accident Records

**Priority:** Critical

| Field | Description |
|---|---|
| accident_id | Unique accident identifier |
| accident_date | Date of accident |
| accident_time | Time of accident |
| latitude | Accident latitude |
| longitude | Accident longitude |
| location_name | Road, junction, or locality |
| accident_severity | Fatal, grievous injury, minor injury, or other available categories |
| accident_type | Collision or accident category |
| vehicles_involved | Number of vehicles involved |
| vehicle_categories | Types of vehicles involved |
| road_condition | Road condition, if recorded |
| lighting_condition | Daylight, streetlight, darkness, etc. |
| weather_condition | Weather at the time, if recorded |

**Preferred Sources:**
- Coimbatore City Traffic Police
- Tamil Nadu Police / Road Safety authorities
- Tamil Nadu GIS Accident Dashboard
- Government road accident datasets

**Important:** Accident-level records with coordinates are preferred. Aggregate annual statistics alone are insufficient for detailed road-level hotspot analysis.

### 2.2 Road Network and Infrastructure

**Priority:** Critical

| Field | Description |
|---|---|
| road_id | Unique road-segment identifier |
| road_name | Road name |
| road_type | Highway, arterial, collector, local road, etc. |
| geometry | Geographic road geometry |
| road_width | Road width, if available |
| speed_limit | Permitted speed, if available |
| intersection_type | Junction or intersection classification |
| road_surface | Asphalt, concrete, or other surface |
| street_lighting | Availability of street lighting, if recorded |

**Preferred Sources:**
- OpenStreetMap
- Coimbatore City Municipal Corporation
- Tamil Nadu Highways Department
- Coimbatore Master Plan

### 2.3 Traffic Volume and Exposure

**Priority:** High

| Field | Description |
|---|---|
| survey_location | Traffic survey location |
| latitude | Survey latitude, if available |
| longitude | Survey longitude, if available |
| survey_date | Date of traffic survey |
| vehicle_category | Vehicle category |
| vehicle_count | Number of vehicles recorded |
| survey_duration | Duration of observation |
| average_daily_traffic | Average daily traffic, if available |
| peak_hour_volume | Peak-hour traffic volume, if available |

**Preferred Sources:**
- Coimbatore Comprehensive Mobility Plan
- Coimbatore City Traffic Police
- Tamil Nadu Highways Department
- Municipal traffic surveys

**Important:** Traffic volume is necessary to investigate exposure-adjusted risk. Accident counts alone should not be interpreted as the probability of an accident.

### 2.4 Weather and Environmental Data

**Priority:** Medium

| Field | Description |
|---|---|
| observation_date | Date of observation |
| observation_time | Time of observation |
| rainfall | Rainfall measurement |
| temperature | Temperature |
| humidity | Relative humidity |
| visibility | Visibility, if available |
| weather_condition | Weather category |
| station_location | Weather station location |

**Preferred Sources:**
- India Meteorological Department (IMD)
- Government weather datasets
- Other documented meteorological sources

### 2.5 Administrative and Geographic Boundaries

**Priority:** High

| Field | Description |
|---|---|
| ward_id | Ward identifier |
| ward_name | Ward name |
| boundary_geometry | Ward boundary geometry |
| locality_name | Locality name |
| boundary_type | Ward, zone, or municipal boundary |

**Preferred Sources:**
- Coimbatore City Municipal Corporation
- Government GIS datasets
- Verified geographic boundary datasets

### 2.6 Road Safety Infrastructure and Interventions

**Priority:** Medium

| Field | Description |
|---|---|
| location_id | Location identifier |
| location_name | Road or junction name |
| intervention_type | Signal, speed breaker, road redesign, lighting, etc. |
| installation_date | Date of installation |
| intervention_status | Planned, completed, or operational |
| before_accident_count | Accident count before intervention, if available |
| after_accident_count | Accident count after intervention, if available |

**Preferred Sources:**
- Coimbatore City Municipal Corporation
- Tamil Nadu Highways Department
- Traffic Police
- Official road safety project reports

## 3. Optional Dataset: Accident Narratives

**Priority:** Optional / Research Extension

If authorised and anonymised accident descriptions become available, the project may investigate extracting accident-related factors using Natural Language Processing.

Potential information:
- Collision circumstances
- Road-user behaviour
- Visibility problems
- Road infrastructure issues
- Vehicle-related factors

No private or personally identifiable information should be collected or published.

## 4. Data Quality Requirements

Every collected dataset should be checked for:

1. Missing values
2. Duplicate records
3. Invalid dates and times
4. Incorrect geographic coordinates
5. Inconsistent accident severity categories
6. Inconsistent location and road names
7. Different units of measurement
8. Data coverage and reporting-period differences
9. Source reliability and collection methodology

## 5. Geographic Data Requirements

- Coordinates should preferably use WGS84 (EPSG:4326).
- Accident coordinates should be precise enough to associate incidents with road segments or junctions.
- Road geometry should be available in a GIS-compatible format.
- Administrative boundaries should be consistent with the selected study area.
- Approximate or locality-level locations must not be presented as precise accident points.

## 6. Data Storage Structure

| Dataset | Suggested File |
|---|---|
| Raw accident records | accident_records_raw.csv |
| Road network | road_network.geojson |
| Traffic volume | traffic_volume.csv |
| Weather data | weather_data.csv |
| Ward boundaries | ward_boundaries.geojson |
| Safety interventions | safety_interventions.csv |
| Processed accident data | accident_records_cleaned.csv |

Original source files must remain unchanged in the raw data directory.

## 7. Data Availability Classification

Each dataset will be classified after source investigation:

- **Available:** Publicly downloadable and usable.
- **Request Required:** Requires an official request or permission.
- **Partially Available:** Only aggregate, incomplete, or limited-period information is accessible.
- **Unavailable:** No reliable source has been identified.
- **Optional:** Useful for research extensions but not essential to the initial analysis.

## 8. Data Collection Principle

The project will not generate fictional accident records or substitute synthetic data for real-world accident evidence.

If critical data is unavailable, the research scope and claims will be adjusted accordingly. Predictive modelling will only be attempted when the available data supports meaningful training and independent validation.