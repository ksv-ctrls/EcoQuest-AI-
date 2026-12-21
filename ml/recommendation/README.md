# EcoQuest Standalone Offline Recommendation Models

This directory contains the implementations and evaluation pipelines of the offline recommendation models developed for EcoQuest:
1. **Content-Based Filtering** (using user onboarding + training history vs. item metadata)
2. **Collaborative Filtering** (using latent-factor matrix factorization on implicit interaction strengths)
3. **Hybrid Recommendation** (weighted score fusion with dynamic normalization & cold-start fallback)

> **CRITICAL NOTICE**: All datasets are **synthetic**. 
> The `persona` field present in user profiles was used purely for generating realistic behavior and is **not** used as a model feature in either model.
> Evaluation testing is strictly isolated, and test interactions are **never** used during model fitting, training matrix construction, or profile construction (no data leakage).
> The models are currently offline and are **not** connected to the production API.

## Directory Layout

```
ml/recommendation/
├── content_based.py    # Content-based similarity recommendation pipeline
├── collaborative.py    # Latent factor Collaborative Filtering pipeline
├── hybrid.py           # Hybrid score fusion recommender pipeline
├── README.md           # This file
└── evaluation/         # Reserved for evaluation logs/metrics outputs
```

---

## Model 1: Content-Based Filtering

### 1. Shared Feature Space (28 Dimensions)
To compare users and items directly, we map both onto a shared feature space:
- **SDGs (17 dimensions):** mapping `sdg-1` to `sdg-17`.
- **Topics (6 dimensions):** mapping skill/domain areas (`climate`, `water`, `biodiversity`, `waste`, `energy`, `general`).
- **Difficulty (1 dimension):** mapped to `0.0` (easy/beginner), `0.5` (medium/intermediate), `1.0` (hard/advanced).
- **Content Type (4 dimensions):** mapping formats (`reading`, `quiz`, `action`, `game`).

### 2. Profile and Vector Construction
- **Item Vectors:** One-hot encoded for SDG, Topic, and Content Type, with Difficulty scaled to `[0, 1]`.
- **User Preference Profiles:** Combines onboarding preferences (explicit favorite SDGs and learning style weights) with training interaction logs. Active interaction strengths dynamically update the user's difficulty preference and topic affinity.
- **Scoring:** Computed via scratch-implemented Cosine Similarity:
  $$\text{sim}(V_{user}, V_{item}) = \frac{V_{user} \cdot V_{item}}{\|V_{user}\| \|V_{item}\|}$$

---

## Model 2: Collaborative Filtering

### 1. Concept & Appropriateness
Collaborative Filtering (CF) learns latent preferences by observing interaction patterns across the user base. Rather than relying on explicit content tags (like Content-Based Filtering), CF discovers correlations (e.g. "users who played Game X also attempted Quiz Y"). This is highly appropriate for EcoQuest as users expand their interests beyond their initial onboarding tags.

### 2. Implicit Feedback Formulation
EcoQuest does not have explicit user ratings. Instead, we use the `interaction_strength` calculated during preprocessing:
- `0.0` represents no observed interaction (treated as unobserved/missing, rather than negative).
- Larger values ($1.0$ to $4.0$) indicate progressively stronger interaction signals (e.g. completing a mission vs. simply opening a lesson).

### 3. Alternating Least Squares (ALS) Matrix Factorization
The user-item interaction matrix $R$ is factorized into low-rank matrices $U$ (User vectors) and $V$ (Item vectors) such that:
$$R \approx U \times V^T$$
We implement regularized implicit ALS from scratch using NumPy. The objective minimizes:
$$\sum_{u,i} c_{ui} (p_{ui} - x_u^T y_i)^2 + \lambda \left(\sum_u \|x_u\|^2 + \sum_i \|y_i\|^2\right)$$
where $p_{ui}$ is binary preference ($1$ if $R_{ui} > 0$ else $0$), and $c_{ui} = 1 + \alpha R_{ui}$ represents confidence.

- **Latent Dimensions ($K$):** Tested sizes `8`, `16`, and `32`. A rank of `16` latent factors was selected as it stabilizes training error without overfitting.
- **Regularization ($\lambda$):** Set to `0.15` to prevent over-indexing on heavy users.
- **Confidence Scaling ($\alpha$):** Set to `2.0`.

### 4. Seen Filtering & Cold-Start Fallback
- **Seen Items:** All items interacted with by the user in `train_interactions.csv` are filtered out from recommendation lists.
- **Cold Start:** Collaborative Filtering cannot make predictions for users with no interaction history (unknown users). For these users, the system falls back to the **Popularity Baseline** (the most popular items in the training set).

---

## Model 3: Hybrid Recommendation Model

### 1. Score Fusion Strategy
The Hybrid model unifies the content similarity signals from Model 1 and latent collaborative interaction signals from Model 2:
- **Min-Max Score Normalization:** Because Content-Based scores (cosine similarity $\in [0, 1]$) and Collaborative scores (unbounded dot-product latent predictions) have different distributions and scales, raw candidate scores are normalized per recommendation query:
  $$\hat{s}_{cb} = \frac{s_{cb} - \min(S_{cb})}{\max(S_{cb}) - \min(S_{cb})}, \quad \hat{s}_{cf} = \frac{s_{cf} - \min(S_{cf})}{\max(S_{cf}) - \min(S_{cf})}$$
- **Linear Combination:**
  $$\text{Score}_{hybrid} = \alpha \cdot \hat{s}_{cb} + (1 - \alpha) \cdot \hat{s}_{cf}$$
- **Weight Tuning:** Chronological validation split (80% train / 20% validation) tuned across $\alpha \in \{0.25, 0.50, 0.75\}$. The optimal configuration selected is $\alpha = 0.50$.

### 2. Cold-Start Fallback Hierarchy
1. **Returning User with Interaction History:** Full hybrid weighted fusion.
2. **New User with Onboarding Profile (No Interaction History):** Content-Based Recommender (matches onboarding SDGs and learning styles).
3. **Completely Unknown User:** Popularity Baseline (top uncompleted items across all training users).

---

## Offline Evaluation Methodology

- **Split Strategy:** Temporal chronological split (`train_interactions.csv` for training, `test_interactions.csv` for evaluation).
- **Positive Relevance:** A test interaction is considered positive/relevant if its `interaction_strength` $\ge 2.0$.
- **Baseline:** Popularity Baseline which recommends the most popular uncompleted items from the training dataset.

