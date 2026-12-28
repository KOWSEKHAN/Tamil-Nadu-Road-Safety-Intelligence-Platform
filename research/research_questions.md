# Research Questions

## Project

Predictive Geospatial Intelligence for Road Accident Risk Assessment and Preventive Infrastructure Planning

**Study Area:** Coimbatore City, Tamil Nadu, India

---

## 1. Primary Research Question

Can the integration of historical road accident records, geographical road-network characteristics, traffic exposure and environmental conditions improve the identification and assessment of high-risk road segments in Coimbatore City, supporting evidence-based preventive road-safety planning?

---

## 2. Supporting Research Questions

### RQ1 – Accident Distribution

How are road accidents geographically distributed across Coimbatore City?

Investigation:
- Which roads and junctions have the highest accident concentration?
- Which areas experience more severe accidents?
- How do accident patterns vary across different periods?

### RQ2 – Spatial Hotspot Identification

Can geospatial analysis identify statistically meaningful accident hotspots?

Investigation:
- Where are accidents spatially concentrated?
- Can clustering methods identify recurring accident locations?
- How do identified hotspots compare with officially recognised critical intersections?

### RQ3 – Road and Environmental Risk Factors

What relationships exist between road characteristics, traffic conditions, environmental conditions and accident patterns?

Investigation:
- Are accidents associated with particular road types or junction configurations?
- How do rainfall and visibility conditions relate to accident occurrence?
- What patterns exist between traffic conditions and accident severity?
- What role might road lighting and road surface conditions play?

Note: Observed relationships will not automatically be interpreted as causal effects.

### RQ4 – Traffic Exposure

How does accounting for traffic exposure change the assessment of road accident risk?

Investigation:
- Do roads with more accidents also have higher traffic volumes?
- Which road segments have relatively high accident rates after accounting for traffic exposure?
- Does exposure-adjusted analysis identify different priorities from raw accident counts?

### RQ5 – Risk Assessment and Prediction

Can statistical or machine learning methods estimate future road-segment accident risk more effectively than simple historical accident-count rankings?

Investigation:
- Which baseline and ML approaches are suitable?
- Does integrating road, traffic and environmental information improve performance?
- Can the model identify elevated-risk segments in future time periods?
- Are the estimated risks sufficiently calibrated and reliable?

This question will be investigated only if the available data supports valid temporal modelling.

### RQ6 – NLP-Based Accident Factor Extraction (Optional)

Can Natural Language Processing extract useful road-safety information from authorised and anonymised accident narratives?

Investigation:
- Can accident descriptions be classified into relevant categories?
- Can road conditions, weather, vehicle types and reported contributing factors be extracted?
- Does the extracted information improve accident-pattern analysis?

This research question is conditional on obtaining suitable narrative records.

### RQ7 – Preventive Infrastructure Planning

How can geospatial risk assessment support the prioritisation of road-safety investigations and infrastructure improvements?

Investigation:
- Which locations should receive priority for field inspection?
- What infrastructure conditions should authorities investigate?
- How can proposed interventions be documented and monitored?
- Can before-and-after data help evaluate intervention effectiveness?

---

## 3. Research Hypotheses

The following hypotheses will be tested where sufficient data is available.

**H1:** Accident occurrences are spatially concentrated rather than uniformly distributed across all road segments.

**H2:** Road characteristics and environmental conditions are associated with differences in observed accident patterns.

**H3:** Accounting for traffic exposure changes the relative ranking of road-segment accident risk.

**H4:** A model integrating relevant road, traffic and environmental features can improve future risk estimation compared with a historical accident-count baseline.

**H5:** NLP-extracted information from accident narratives can provide additional useful information for accident-factor analysis.

Hypotheses will be retained, rejected or considered inconclusive based on actual analysis. They are not assumed to be true.

---

## 4. Evaluation Criteria

| Research component | Evaluation approach |
|---|---|
| Accident distribution | Descriptive statistics and geographical coverage |
| Hotspot identification | Spatial clustering and hotspot validation |
| Risk-factor analysis | Statistical association and uncertainty analysis |
| Traffic exposure | Accident rates using appropriate exposure denominators |
| Risk prediction | Temporal holdout, calibration and baseline comparison |
| NLP | Precision, recall, F1-score and manual validation |
| Preventive planning | Location prioritisation and intervention monitoring |

---

## 5. Research Boundaries

This project will:

- Focus initially on Coimbatore City.
- Use verified public or authorised research datasets.
- Preserve source data and document preprocessing.
- Distinguish historical hotspot identification from future risk prediction.
- Avoid presenting correlation as causation.
- Avoid claiming accident prevention without intervention evaluation.
- Exclude personally identifiable accident and victim information.
- Treat NLP as an optional extension.

---

## 6. Expected Research Contribution

The intended contribution is an evaluated, reproducible geospatial framework that combines accident history with relevant road and traffic information to support road-segment risk assessment and preventive infrastructure planning.

The research will also document data limitations, model uncertainty and the practical requirements for applying the framework in other geographical regions.