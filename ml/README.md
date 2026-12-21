# EcoQuest ML Pipeline

This directory contains the complete Machine Learning pipeline for EcoQuest. It is **separate** from the running application and does not modify any existing backend or frontend code.

## Purpose

The ML pipeline will eventually power three systems:

| Model | Type | Target Users |
|---|---|---|
| Content-Based Filtering | Similarity on item features | All users (cold start) |
| Collaborative Filtering | User–item interaction patterns | Returning users with history |
| ML Learning Analytics | Predictive/descriptive analytics | Admins / Teachers |

## Completed Phases

| Phase | Description | Status |
|---|---|---|
| Phase 1 | Foundation & Data Contract | ✅ Done |
| Phase 2 | Synthetic Dataset Generation | ✅ Done |
| Phase 3 | Data Preprocessing & Feature Engineering | ✅ Done |
| Phase 4 | Content-Based Filtering (Cosine Similarity) | ✅ Done |
| Phase 5 | Collaborative Filtering (Implicit ALS) | ✅ Done |
| Phase 6 | Hybrid Recommendation (Score Fusion + Tuning) | ✅ Done |

## Directory Layout

```
ml/
├── datasets/           # Raw + processed datasets (CSV/Parquet)
├── generators/         # Synthetic data generation scripts (Python)
├── preprocessing/      # Feature engineering and normalization scripts
├── models/             # Saved model weights and configs
├── training/           # Training scripts for each model type
├── evaluation/         # Evaluation metrics and benchmark results
├── recommendation/     # Recommendation pipeline (content-based + CF)
├── analytics/          # Learning analytics models and dashboards
├── DATA_CONTRACT.md    # Canonical schema between app DB and ML pipeline
├── CONTENT_METADATA.md # Content item feature specifications
├── FEATURE_GAP_ANALYSIS.md # What exists vs. what is still missing
└── README.md           # This file
```

## Integration Principle

> The ML pipeline reads data from MongoDB (via export scripts) and writes predictions back via a dedicated API endpoint — it does **not** replace the existing Gemini recommendation system or rule-based engine.

## Tech Stack (Planned)

- **Python 3.11+** — all ML scripts
- **scikit-learn** — content-based filtering, collaborative filtering baselines
- **pandas / numpy** — data manipulation
- **PyMongo** — MongoDB data extraction
- **FastAPI** (optional) — lightweight model serving endpoint
- **MLflow** (optional) — experiment tracking
