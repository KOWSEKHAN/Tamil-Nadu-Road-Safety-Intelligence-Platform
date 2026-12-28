# Data Source Investigation Register

## 1. Purpose

This document records potential sources for collecting real-world road accident, road infrastructure, traffic, weather, and geographic data for the Coimbatore Road Safety Intelligence project.

No dataset should be considered available until its source, accessibility, geographic coverage, time period, and data format have been verified.

## 2. Source Investigation Register

| ID | Dataset | Potential Source | Expected Information | Investigation Status |
|---|---|---|---|---|
| DS01 | Accident records | Coimbatore City Traffic Police | Accident date, severity, location, accident type | Not investigated |
| DS02 | Accident records | Tamil Nadu GIS Accident Dashboard | Accident locations, hotspots, severity | Not investigated |
| DS03 | Accident records | Ministry of Road Transport and Highways | State and national accident statistics | Not investigated |
| DS04 | Road network | OpenStreetMap | Road geometry, road classification, intersections | Not investigated |
| DS05 | Road infrastructure | Coimbatore City Municipal Corporation | Road conditions, streetlights, infrastructure | Not investigated |
| DS06 | Traffic volume | Coimbatore Comprehensive Mobility Plan | Traffic counts, junction surveys, PCU | Not investigated |
| DS07 | Traffic volume | Coimbatore Traffic Police | Traffic surveys and vehicle counts | Not investigated |
| DS08 | Weather | India Meteorological Department | Rainfall and meteorological observations | Not investigated |
| DS09 | Ward boundaries | Coimbatore City Municipal Corporation | Ward boundaries and administrative geography | Not investigated |
| DS10 | Road safety interventions | CCMC / Tamil Nadu Highways | Black spots, safety improvements, intervention records | Not investigated |

## 3. Source Verification Checklist

For every source, investigate:

1. Is the source official or otherwise trustworthy?
2. Does it contain Coimbatore-specific information?
3. What years does the data cover?
4. Can the data be downloaded?
5. Is an API available?
6. Is registration or permission required?
7. What file formats are supported?
8. Does it provide coordinates or only aggregate statistics?
9. Are its definitions and collection methodology documented?
10. Can the data legally be used for this research?

## 4. Source Status Definitions

- Not investigated: Source has not yet been examined.
- Under investigation: Source is being examined.
- Publicly accessible: Data can be accessed without special permission.
- Request required: Official permission or a data request is necessary.
- Partially accessible: Some relevant information is available, but important fields or coverage are missing.
- Unavailable: No usable dataset has been verified.
- Verified: The dataset has been inspected and its relevance and limitations documented.

## 5. Evidence Recording

For each investigated source, record:

- Official source name
- Source URL
- Dataset or report name
- Publishing organisation
- Geographic coverage
- Time coverage
- Available fields
- Data format
- Access method
- Restrictions or permissions
- Date investigated
- Final assessment

## 6. Research Integrity

- Do not mark a source as verified merely because a webpage exists.
- Do not assume a dashboard provides downloadable raw data.
- Do not treat state-level statistics as Coimbatore City accident records.
- Do not combine city and district statistics without confirming their geographical definitions.
- Preserve original files and document their provenance.
- Record unavailable data honestly and adjust the research scope when necessary.

## 7. Initial Source Investigation – 07 December 2026

### DS02 – Tamil Nadu GIS Accident Dashboard

- Source: Tamil Nadu GIS
- URL: https://www.tngis.tn.gov.in/apps/accident-dashboard/
- Organisation: Tamil Nadu Government GIS platform
- Geographic coverage: Tamil Nadu
- Information observed:
  - Accident locations and hotspots
  - Accident severity categories
  - Collision type
  - Date filters
  - Roadway surface condition
  - Lighting conditions
  - Work-zone and roadway-departure filters
- Data format: Interactive web dashboard
- Raw CSV/API availability: Not yet verified
- Investigation status: Under investigation
- Next action: Inspect whether accident records can be downloaded or accessed through an official data request.

### DS03 – Tamil Nadu Statistical Handbook 2022–23

- Source: Statistical Handbook of Tamil Nadu
- URL: https://www.csaf.des.tn.gov.in/sites/default/files/2025-07/23.%20ROAD%20AND%20TRANSPORT.pdf
- Publishing organisation: Department of Economics and Statistics, Tamil Nadu
- Table: 23.3 – Road Accidents by Districts 2023
- Information available: Total accidents, persons injured and persons killed.
- Coimbatore City, 2023:
  - Accidents: 1,161
  - Injured: 993
  - Killed: 305
- Coimbatore District, 2023:
  - Accidents: 2,496
  - Injured: 2,466
  - Killed: 739
- Data format: PDF
- Investigation status: Publicly accessible
- Limitation: Aggregate statistics only; no individual accident coordinates or accident-level records in this table.

### DS11 – Tamil Nadu Road Accident Analysis, June 2025

- Source: Commissionerate of Transport and Road Safety
- URL: https://tnsta.gov.in/pdfpage/pdfpage_tn_3zDPDGG_2025_08_06.pdf
- Reporting period: June 2025, provisional data
- Information available: Monthly and district-level accident and fatality statistics.
- Coimbatore District:
  - Accidents: 1,810
  - Deaths: 485
- Data format: PDF
- Investigation status: Publicly accessible
- Limitation: Provisional district-level statistics, not accident-level city data.

### Important Research Observation

The sources currently verified provide aggregate statistics and an interactive dashboard. We have not yet established access to a downloadable accident-level dataset containing precise locations, dates, times and severity.

Obtaining reliable accident-level records remains a critical research requirement.

Do not use aggregate statistics to create artificial accident coordinates or claim that road-level predictive modelling is already possible.

## 8. Data Access Investigation – 07 December 2026

### DS02 – Tamil Nadu GIS Accident Dashboard: Access Investigation

- Official FAQ: https://tngis.tn.gov.in/faq.html
- API page: https://tngis.tn.gov.in/api.html
- Support email listed in FAQ: support.tngis@tn.gov.in
- Phone: 044-40164907

**Verified capabilities:**
- TNGIS supports spatial-data downloads.
- The platform documents WMS, WFS and API-based integration.
- Registration is required to browse certain portal data.
- Some downloads and API integrations require approval.
- Data-sharing restrictions and ownership conditions apply.

**Not yet verified:**
- Whether the accident dashboard's underlying accident records are downloadable.
- Whether accident-level coordinates are available.
- Whether an accident-specific public API or WFS layer exists.
- Whether Coimbatore-specific accident records can be obtained.
- Whether research and public website use will be permitted.

**Investigation status:** Access mechanism identified; accident dataset access pending.

**Next action:** Contact TNGIS support and request information about the accident dashboard's underlying dataset, its metadata, download availability, API/WFS access and research-use permissions.

### DS01 – Coimbatore City Police: RTI Access Investigation

- Official source: Coimbatore City Police RTI handbook.
- URL: https://eservices.tnpolice.gov.in/CCTNSNICSDC/pdfs/rti/rticities/cbecity.pdf

**Identified authorities:**
- Public Information Officer: Deputy Commissioner of Police, Headquarters, Coimbatore City.
- Appellate Authority: Commissioner of Police, Coimbatore City.
- Application fee specified in the handbook: ₹10.

**Potential information request:**
- Anonymised road accident records for Coimbatore City.
- Available reporting period.
- Accident date and time.
- Accident location or coordinates, if maintained.
- Accident severity and accident category.
- Vehicle categories involved.
- Road, lighting and weather conditions, if recorded.
- Available data dictionary and field definitions.
- Existing electronic formats such as CSV, Excel or GIS files.

**Privacy requirements:**
- Do not request names, phone numbers, addresses, registration numbers or other personally identifiable information.
- Request only existing records in anonymised form.
- Do not assume every requested field is maintained or electronically available.

**Investigation status:** RTI authority identified; no application submitted yet.

### 9. Current Critical Data Gap

The project still requires verified access to accident-level records with sufficiently precise geographic locations.

TNGIS access and a Police RTI request are two separate investigation paths. Neither should be marked as successful until actual usable data is received and inspected.

Predictive modelling remains conditional on the data obtained.