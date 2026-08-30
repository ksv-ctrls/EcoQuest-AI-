# EcoQuest ML Feature Gap Analysis

**Version:** 1.0.0  
**Phase:** Foundation  
**Status:** Draft  
**Last Updated:** 2026-08-30

---

> This document is the result of inspecting every MongoDB model in `server/src/models/` and comparing available fields against the ML feature requirements defined in `DATA_CONTRACT.md`.

---

## Summary

| Feature Category | Status | Available Fields | Missing Fields |
|---|---|---|---|
| Student / Profile | ✅ Mostly available | 18/19 | 1 (account age) |
| Lesson Interactions | ⚠️ Partially available | 5/6 | 1 (time_spent_seconds per lesson) |
| Quiz Interactions | ✅ Available | 6/7 | 1 (attempt_number) |
| Mission Interactions | ✅ Available | 5/6 | 1 (engagement quality signal) |
| Game Interactions | ✅ Mostly available | 8/9 | 1 (session_duration) |
| Recommendation Feedback | ❌ Not available | 0/9 | 9 (all — future collection) |
| Content Metadata | ⚠️ Frontend-only | 8/8 | — (stored in TS, not MongoDB) |

---

## Detailed Analysis by Model

### 1. `User` Model (`server/src/models/User.ts`)

**ML Features Available:**

| Field | ML Feature Name | Status |
|---|---|---|
| `_id` | `user_id` | ✅ Available |
| `profile.age` | `age` | ✅ Available (defaults to 0 — needs cleaning) |
| `profile.education` | `education` | ✅ Available |
| `profile.learningStyle` | `learning_style` | ✅ Available |
| `profile.personalityType` | `personality_type` | ✅ Available |
| `profile.impactAreas` | `impact_areas` / `favorite_sdgs` | ✅ Available |
| `profile.sustainabilityHabits` | `sustainability_habits` | ✅ Available |
| `level` | `level` | ✅ Available |
| `xp` | `xp` | ✅ Available |
| `ecoCoins` | `eco_coins` | ✅ Available |
| `createdAt` | `account_created_at` | ✅ Available (via Mongoose timestamps) |

**Missing for ML:**
- None critical — `age` defaults to `0` and will need preprocessing to handle users who skipped onboarding.

---

### 2. `UserLearningProfile` Model (`server/src/models/UserLearningProfile.ts`)

**ML Features Available:**

| Field | ML Feature Name | Status |
|---|---|---|
| `userId` | `user_id` | ✅ Available |
| `favoriteSDGs` | `favorite_sdgs` | ✅ Available |
| `skillScores.climate` | `skill_climate` | ✅ Available |
| `skillScores.water` | `skill_water` | ✅ Available |
| `skillScores.biodiversity` | `skill_biodiversity` | ✅ Available |
| `skillScores.waste` | `skill_waste` | ✅ Available |
| `skillScores.energy` | `skill_energy` | ✅ Available |
| `timeSpentLearning` | `time_spent_learning_minutes` | ✅ Available (aggregate estimate) |
| `streakHistory` | `streak_days` | ✅ Available |
| `averageQuizScores` | *(supplementary)* | ✅ Available (Map: quiz_id → score) |
| `completedLessons` | *(supplementary list)* | ✅ Available |
| `completedQuizzes` | *(supplementary list)* | ✅ Available |
| `completedMissions` | *(supplementary list)* | ✅ Available |

**Missing for ML:**
- None — all skill dimensions are present.

> **Note:** `timeSpentLearning` is an aggregate calculated as `(lessons × 10) + (quizzes × 5)` — not per-lesson tracking. The ML pipeline can use it but cannot break it down per content item.

---

### 3. `LessonProgress` Model (`server/src/models/LessonProgress.ts`)

**ML Features Available:**

| Field | ML Feature Name | Status |
|---|---|---|
| `userId` | `user_id` | ✅ Available |
| `lessonId` | `lesson_id` | ✅ Available |
| `completed` | `completed` | ✅ Available |
| `completedAt` | `completed_at` | ✅ Available (nullable) |
| `createdAt` | `interaction_timestamp` | ✅ Available |

**Missing for ML:**

| Missing Field | ML Impact |
|---|---|
| `time_spent_seconds` | Cannot compute per-lesson engagement depth; limits content ranking quality |

> **Decision:** Do NOT add this field now. Document as "Required Future Tracking Field" only.

> **Derivation Workaround:** The ML pipeline can use `lesson.durationMinutes` (from content metadata) as a proxy for time spent when `completed = true`.

---

### 4. `QuizResult` Model (`server/src/models/QuizResult.ts`)

**ML Features Available:**

| Field | ML Feature Name | Status |
|---|---|---|
| `userId` | `user_id` | ✅ Available |
| `quizId` | `quiz_id` | ✅ Available |
| `score` | `score` | ✅ Available |
| `accuracy` | `accuracy` | ✅ Available (0–100) |
| `timeTaken` | `time_taken_seconds` | ✅ Available |
| `createdAt` | `timestamp` | ✅ Available |

**Missing for ML:**

| Missing Field | ML Impact |
|---|---|
| `attempt_number` | Cannot model learning curves or retry behavior; derivable by sorting by `createdAt` per `(userId, quizId)` |

> **Decision:** `attempt_number` is **derivable** in preprocessing by sorting quiz results per user+quiz by `createdAt`. No schema change needed.

---

### 5. `MissionSubmission` Model (`server/src/models/MissionSubmission.ts`)

**ML Features Available:**

| Field | ML Feature Name | Status |
|---|---|---|
| `userId` | `user_id` | ✅ Available |
| `missionId` | `mission_id` | ✅ Available |
| `status` | `status` | ✅ Available (submitted/approved/rejected/completed) |
| `createdAt` | `timestamp` | ✅ Available |
| `imageUrl` | `has_image` | ✅ Derivable (imageUrl !== '') |

**Missing for ML:**

| Missing Field | ML Impact |
|---|---|
| *(none critical)* | Mission interactions are well-covered |

> **Note:** The `sdg_id` for each mission must be resolved via a JOIN with the content metadata table (mission_id → sdg_id). This is a preprocessing step, not a schema gap.

---

### 6. `GameProgress` Model (`server/src/models/GameProgress.ts`)

**ML Features Available:**

| Field | ML Feature Name | Status |
|---|---|---|
| `userId` | `user_id` | ✅ Available |
| `gameId` | `game_id` | ✅ Available |
| `score` | `score` | ✅ Available |
| `bestScore` | `best_score` | ✅ Available |
| `timesPlayed` | `times_played` | ✅ Available |
| `averageScore` | `average_score` | ✅ Available |
| `completionCount` | `completion_count` | ✅ Available |
| `isCompleted` | `is_completed` | ✅ Available |
| `lastPlayedAt` | `last_played_at` | ✅ Available |

**Missing for ML:**

| Missing Field | ML Impact |
|---|---|
| `session_duration_seconds` | Cannot compute time-on-task per game session |

> **Note:** `progressValue` exists in the schema but its semantics are unclear — it should be documented before use in ML features.

---

### 7. `ImpactProfile` Model (`server/src/models/ImpactProfile.ts`)

**Available as Supplementary ML Features:**

| Field | Potential Use |
|---|---|
| `lifetimeImpact.co2Saved` | Sustainability outcome label |
| `lifetimeImpact.waterSaved` | Sustainability outcome label |
| `activitiesCompleted` | Engagement count proxy |
| `impactHistory[].activityType` | Activity distribution analysis |
| `impactHistory[].sdgContribution` | SDG engagement pattern |

> The ImpactProfile data can serve as **outcome labels** for supervised learning (e.g. predicting user sustainability impact from learning behaviors).

---

### 8. `Achievement` Model (`server/src/models/Achievement.ts`)

**Available as Supplementary ML Features:**

| Field | Potential Use |
|---|---|
| `achievementId` | Badge-based engagement signal |
| `unlockedAt` | Temporal engagement pattern |

> Achievement badges can be used as a **proxy engagement signal** for collaborative filtering (users who earn similar badges may have similar learning patterns).

---

### 9. `Certificate` Model (`server/src/models/Certificate.ts`)

> Certificates record point-in-time snapshots of user achievement. Primarily useful for **outcome labeling** (e.g. "high achievers") rather than as ML training features.

---

## Content Metadata Gap

> **Critical Finding:** All content metadata (lesson titles, SDG mappings, difficulty, duration) is stored **only in TypeScript frontend files** (`apps/web/src/data/mock/`), not in MongoDB.

This means:
1. The ML preprocessing pipeline cannot query MongoDB to get content features.
2. The pipeline must either:
   - **Export the TypeScript catalog to a static JSON/CSV file** (recommended), or
   - **Store content metadata in MongoDB** (future improvement, not in current scope).

### Recommended Action (Next Phase)

Create a static content catalog export file for the ML pipeline:

```
ml/datasets/content_catalog.json
```

This file will be generated from the TypeScript source files and will serve as the ground truth for all content feature lookups during preprocessing.

---

## Recommendation Feedback Gap (Critical)

> The most significant gap for ML is the **complete absence of recommendation interaction tracking**.

Currently:
- The Gemini recommendation service generates recommendations but does NOT log which recommendations were shown.
- There is NO record of whether a user clicked, viewed, or completed a recommended item.
- Without this data, **Collaborative Filtering cannot be trained on real implicit feedback**.

### Impact

| ML Model | Impact of Missing Recommendation Feedback |
|---|---|
| Content-Based Filtering | ✅ Not impacted — uses item features, not interaction feedback |
| Collaborative Filtering | ❌ Cannot train on real data — must rely entirely on synthetic data |
| Learning Analytics | ⚠️ Partially impacted — engagement signals exist but recommendation uplift cannot be measured |

### Future Collection Design

When the application is ready to track recommendations, the following minimal `RecommendationEvent` document structure is proposed:

```typescript
// Future collection: recommendationevents
{
  userId: ObjectId,
  resourceId: string,        // lesson/quiz/mission/game ID
  resourceType: string,      // 'lesson' | 'quiz' | 'mission' | 'game'
  recommendationSource: string, // 'gemini' | 'content_based' | 'collaborative' | 'rule_based'
  wasShown: boolean,
  wasClicked: boolean,
  wasCompleted: boolean,
  recommendedAt: Date,
  actedAt: Date | null,
}
```

> **Do NOT implement this yet.** This is documented here as a future requirement only.

---

## Preprocessing Requirements Summary

Before training any ML model, the preprocessing pipeline must:

1. **Export MongoDB collections** to CSV/Parquet format
2. **Join content metadata** from `ml/datasets/content_catalog.json` to resolve SDG IDs and topics for all interaction records
3. **Derive `attempt_number`** for quiz results by sorting per `(userId, quizId)` by `createdAt`
4. **Clean `age = 0`** values — treat as missing/unknown
5. **Resolve game ID mismatches** — map any legacy Gemini hint IDs to canonical catalog IDs
6. **Filter placeholder content** — exclude `is_placeholder = true` items from training features
7. **One-hot / ordinal encode** all categorical fields per the encoding notes in `DATA_CONTRACT.md`
