# EcoQuest Preprocessing & Feature Engineering

This directory contains the code to transform the raw synthetic EcoQuest student profile and interaction logs into model-ready features.

> **CRITICAL NOTICE**: All inputs and outputs are **synthetic**. 
> The `persona` field present in user datasets was used purely for generating realistic behavior and is **explicitly excluded** from the final model-ready matrices to avoid target leakage.

## Directory Layout

```
ml/preprocessing/
├── preprocess_data.py      # Orchestrator script executing the pipeline
├── feature_engineering.py  # Utilities for encoding, scaling, and strength weighting
└── README.md               # This file
```

---

## Preprocessing Pipeline Details

### 1. Input Datasets
- `ml/datasets/users_synthetic.csv` — Student onboarding profiles and final dynamic states.
- `ml/datasets/interactions_synthetic.csv` — Student activity timeline.
- `ml/datasets/content_catalog.json` — Static ground truth catalog of all EcoQuest lessons, quizzes, missions, and games.

### 2. Cleaning Process
- Handled zero values and potential uninitialized fields in demographic records.
- Filled missing/unrecorded quiz/game attempts with default baseline values where no interactions were recorded.
- Retained clean NaN entries in interaction columns where they are semantically valid (e.g. `score` remains blank for lessons).

### 3. User Feature Engineering
Created an extensive user feature space matching both the onboarding profiles and the aggregated behavioral logs:
- **Demographics:** age, education level.
- **Dynamic Stats:** level, total XP, eco coin balance, streak count.
- **Dynamic Skill Scores:** climate, water, biodiversity, waste, and energy domain metrics.
- **Interactions Aggregations:** total lessons completed, total quizzes attempted, average quiz accuracy, total missions completed, total games played, unique active days count, overall activity completion rate, and a custom weighted `engagement_score`.

### 4. Item Feature Engineering
Transformed the content catalog into feature vectors:
- Extracted IDs, types, SDGs, topics, difficulty levels, content formats, and duration times.
- Resolved games/lessons ID mismatch differences (using the standard catalog keys).

### 5. Categorical Encoding
- **Ordinal Encoding:** Map ordered categories cleanly to integers:
  - `education`: primary=1, secondary=2, university=3, other=0.
  - `difficulty` (items): easy/beginner=1, medium/intermediate=2, hard/advanced=3.
- **One-Hot Encoding:** Map nominal variables:
  - `learning_style` (interactive, reading, kinesthetic, analytic).
  - `personality_type` (explorer, achiever, socializer, creator).
  - `resource_type` (lesson, quiz, mission, game).
  - `topic` (water, climate, biodiversity, waste, energy, general).
- **Multi-Hot Encoding:** For multi-valued collections:
  - `favorite_sdgs`: 17 columns (one for each of `sdg-1` to `sdg-17`), with 1.0 indicating presence.
  - `sustainability_habits`: 10 columns matching the distinct onboarding habits.

### 6. Numeric Normalization
All numeric metrics (learning time, level, XP, coins, skill scores, engagement scores, completions) are scaled to `[0, 1]` using a reproducible custom Min-Max Scaler. Feature scale states are isolated from row indices to prevent target leakage. Identifiers (`user_id`, `resource_id`) are kept intact.

### 7. Interaction Strength Weighting (Implicit Feedback)
Calculates derived interest weights from the interactions log:
- **Baseline Interaction:** `1.0`
- **Lessons:** Completed = `2.0`
- **Quizzes:** Completed = `2.0` + accuracy bonus (up to `+0.5` for 100% score).
- **Missions:** Completed/Approved = `4.0` (indicates high real-world commitment), Submitted = `1.5`, Rejected = `0.5`.
- **Games:** Played = `2.0`, High Performance bonus = `+0.5` if score > 700.

### 8. User-Item Matrix Construction
Aggregated strengths for `(user_id, resource_id)` pairs using a logarithmic-like attempt bonus:
`agg_strength = max(strengths) + 0.2 * (attempts_count - 1)` capped at `5.0`.
This ensures multiple quiz attempts or game replays boost engagement score without dominating the matrix. Pivoted into a dense pivot matrix filled with `0.0` for unvisited slots.

### 9. Temporal Evaluation Split
Instead of random splitting (which causes future data to leak into historical training), the interaction logs are sorted chronologically:
- **Training Set (80%):** The earliest 80% chronological entries saved to `train_interactions.csv`.
- **Evaluation Set (20%):** The subsequent 20% chronological entries saved to `test_interactions.csv`.

---

## Output Files

Saved in `ml/datasets/processed/`:
- `item_features.csv` — Normalized, encoded item representation (for Content-Based models).
- `users_processed.csv` — Processed, scaled user features (Excludes persona).
- `users_debug.csv` — Complete users features including raw persona labels for validation checking.
- `processed_interactions.csv` — Timeline interaction logs with implicit strength column.
- `interaction_matrix.csv` — Dense pivot matrix (for Collaborative Filtering).
- `train_interactions.csv` — Earliest 80% timeline logs for model training.
- `test_interactions.csv` — Latest 20% timeline logs for model evaluation.

---

## Running the Pipeline

Execute the preprocessing orchestrator script:

```bash
py ml/preprocessing/preprocess_data.py
```
