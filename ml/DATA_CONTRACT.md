# EcoQuest ML Data Contract

**Version:** 1.0.0  
**Phase:** Foundation  
**Status:** Draft  
**Last Updated:** 2026-08-30

---

> This document is the **canonical contract** between the EcoQuest MongoDB application database and the future Python ML pipeline.  
> It specifies exactly which fields the ML system expects for each feature category, which MongoDB collection or model they originate from, their data types, and whether they are currently available in the database.

---

## A. Student / Profile Features

Derived from: **`users`** and **`userlearningprofiles`** MongoDB collections.

| ML Feature Name | Source Collection | Source Field | Type | Required | Notes |
|---|---|---|---|---|---|
| `user_id` | `users` | `_id` (ObjectId → string) | `string` | ✅ Yes | Primary key for all interaction tables |
| `age` | `users` | `profile.age` | `int` | ✅ Yes | Defaults to `0` in schema; must be cleaned |
| `education` | `users` | `profile.education` | `string` | ✅ Yes | Values: `'other'`, `'primary'`, `'secondary'`, `'university'`, etc. |
| `learning_style` | `users` | `profile.learningStyle` | `string` | ✅ Yes | Values: `'interactive'`, `'reading'`, `'kinesthetic'`, `'analytic'` |
| `personality_type` | `users` | `profile.personalityType` | `string` | ✅ Yes | Values: `'explorer'`, `'achiever'`, `'socializer'`, `'creator'` |
| `favorite_sdgs` | `userlearningprofiles` | `favoriteSDGs` | `list[string]` | ✅ Yes | Synced from `user.profile.impactAreas`; SDG IDs like `'sdg-6'`, `'sdg-13'` |
| `impact_areas` | `users` | `profile.impactAreas` | `list[string]` | ✅ Yes | Same as `favoriteSDGs` — onboarding-selected SDG tags |
| `sustainability_habits` | `users` | `profile.sustainabilityHabits` | `list[string]` | ✅ Yes | Free-form habit strings from onboarding |
| `level` | `users` | `level` | `int` | ✅ Yes | User game level (1–N) |
| `xp` | `users` | `xp` | `int` | ✅ Yes | Total XP earned |
| `eco_coins` | `users` | `ecoCoins` | `int` | ✅ Yes | In-app currency balance |
| `skill_climate` | `userlearningprofiles` | `skillScores.climate` | `float` | ✅ Yes | 0–100 domain skill score |
| `skill_water` | `userlearningprofiles` | `skillScores.water` | `float` | ✅ Yes | 0–100 domain skill score |
| `skill_biodiversity` | `userlearningprofiles` | `skillScores.biodiversity` | `float` | ✅ Yes | 0–100 domain skill score |
| `skill_waste` | `userlearningprofiles` | `skillScores.waste` | `float` | ✅ Yes | 0–100 domain skill score |
| `skill_energy` | `userlearningprofiles` | `skillScores.energy` | `float` | ✅ Yes | 0–100 domain skill score |
| `time_spent_learning_minutes` | `userlearningprofiles` | `timeSpentLearning` | `int` | ✅ Yes | Estimated total minutes (lessons × 10 + quizzes × 5) |
| `streak_days` | `userlearningprofiles` | `streakHistory` | `int` | ✅ Yes | Current daily streak count |
| `display_name` | `users` | `profile.displayName` | `string` | ⚠️ Optional | For human-readable exports; not used as a feature |
| `account_created_at` | `users` | `createdAt` | `datetime` | ⚠️ Optional | User tenure calculation |

---

## B. Learning Interaction Features

Derived from: **`lessonprogresses`** MongoDB collection.

| ML Feature Name | Source Collection | Source Field | Type | Required | Notes |
|---|---|---|---|---|---|
| `user_id` | `lessonprogresses` | `userId` (ObjectId → string) | `string` | ✅ Yes | Foreign key to users |
| `lesson_id` | `lessonprogresses` | `lessonId` | `string` | ✅ Yes | Matches content catalog ID (see Section E) |
| `completed` | `lessonprogresses` | `completed` | `bool` | ✅ Yes | True = lesson finished |
| `completed_at` | `lessonprogresses` | `completedAt` | `datetime` | ✅ Yes | Null if not yet completed |
| `interaction_timestamp` | `lessonprogresses` | `createdAt` | `datetime` | ✅ Yes | When the record was first written |
| `sdg_id` | *(derived)* | *(join with content catalog)* | `string` | ✅ Yes | Must be resolved via content metadata (e.g. `'sdg-6'`) |
| `time_spent_seconds` | **MISSING** | — | `int` | ❌ Future | Not currently tracked per-lesson; only total time in UserLearningProfile |

> **Note:** `time_spent_seconds` per lesson is not currently persisted. See **Section G (Required Future Tracking Fields)**.

---

## C. Quiz Interaction Features

Derived from: **`quizresults`** MongoDB collection.

| ML Feature Name | Source Collection | Source Field | Type | Required | Notes |
|---|---|---|---|---|---|
| `user_id` | `quizresults` | `userId` (ObjectId → string) | `string` | ✅ Yes | Foreign key to users |
| `quiz_id` | `quizresults` | `quizId` | `string` | ✅ Yes | Matches content catalog ID (e.g. `'water-conservation-quiz'`) |
| `score` | `quizresults` | `score` | `float` | ✅ Yes | Raw score (points) |
| `accuracy` | `quizresults` | `accuracy` | `float` | ✅ Yes | Percentage 0–100 |
| `time_taken_seconds` | `quizresults` | `timeTaken` | `int` | ✅ Yes | Duration in seconds |
| `timestamp` | `quizresults` | `createdAt` | `datetime` | ✅ Yes | When the quiz was submitted |
| `sdg_id` | *(derived)* | *(join with content catalog)* | `string` | ✅ Yes | Resolved from quiz_id → lesson_id → sdg_id |
| `attempt_number` | **MISSING** | — | `int` | ❌ Future | Attempt rank for the same quiz; useful for learning curve modelling |

> **Note:** Multiple `quizresults` records can exist for the same `(userId, quizId)` pair (no uniqueness constraint). The ML pipeline should group by user+quiz and derive per-attempt features.

---

## D. Mission Interaction Features

Derived from: **`missionsubmissions`** MongoDB collection.

| ML Feature Name | Source Collection | Source Field | Type | Required | Notes |
|---|---|---|---|---|---|
| `user_id` | `missionsubmissions` | `userId` (ObjectId → string) | `string` | ✅ Yes | Foreign key to users |
| `mission_id` | `missionsubmissions` | `missionId` | `string` | ✅ Yes | Matches content catalog ID (e.g. `'water-week'`) |
| `status` | `missionsubmissions` | `status` | `string` | ✅ Yes | Values: `'submitted'`, `'approved'`, `'rejected'`, `'completed'` |
| `timestamp` | `missionsubmissions` | `createdAt` | `datetime` | ✅ Yes | Submission timestamp |
| `sdg_id` | *(derived)* | *(join with content catalog)* | `string` | ✅ Yes | Resolved from mission_id |
| `has_image` | `missionsubmissions` | `imageUrl != ''` | `bool` | ⚠️ Optional | Proxy for engagement quality |

---

## E. Game Interaction Features

Derived from: **`gameprogresses`** MongoDB collection.

| ML Feature Name | Source Collection | Source Field | Type | Required | Notes |
|---|---|---|---|---|---|
| `user_id` | `gameprogresses` | `userId` (ObjectId → string) | `string` | ✅ Yes | Foreign key to users |
| `game_id` | `gameprogresses` | `gameId` | `string` | ✅ Yes | Matches game catalog ID (e.g. `'sdg-13-climate-crisis'`) |
| `score` | `gameprogresses` | `score` | `int` | ✅ Yes | Latest score |
| `best_score` | `gameprogresses` | `bestScore` | `int` | ✅ Yes | All-time best score for this game |
| `times_played` | `gameprogresses` | `timesPlayed` | `int` | ✅ Yes | Total number of play sessions |
| `average_score` | `gameprogresses` | `averageScore` | `float` | ✅ Yes | Rolling average score |
| `completion_count` | `gameprogresses` | `completionCount` | `int` | ✅ Yes | Number of successful completions |
| `is_completed` | `gameprogresses` | `isCompleted` | `bool` | ✅ Yes | Has the user ever completed this game |
| `last_played_at` | `gameprogresses` | `lastPlayedAt` | `datetime` | ✅ Yes | Recency signal for CF |
| `sdg_id` | *(derived)* | *(join with game catalog)* | `string` | ✅ Yes | Resolved from game_id → sdgIds[0] |
| `session_duration_seconds` | **MISSING** | — | `int` | ❌ Future | Per-session game duration not tracked |

---

## F. Recommendation Interaction Features (Future)

These fields do **not yet exist** in the application. They will be required when the ML system starts serving recommendations and needs to measure acceptance and completion rates.

| ML Feature Name | Notes |
|---|---|
| `user_id` | User who received the recommendation |
| `resource_id` | The recommended content item's ID |
| `resource_type` | One of: `'lesson'`, `'quiz'`, `'mission'`, `'game'` |
| `recommendation_source` | One of: `'gemini'`, `'content_based'`, `'collaborative'`, `'rule_based'` |
| `was_shown` | Bool — was the recommendation displayed to the user |
| `was_clicked` | Bool — did the user click/open the recommendation |
| `was_completed` | Bool — did the user complete the recommended item |
| `recommended_at` | Datetime — when the recommendation was generated |
| `acted_at` | Datetime — when the user interacted (if they did) |

> These fields define the **implicit feedback signal** required to train collaborative filtering and evaluate recommendation quality over time.

---

## G. Required Future Tracking Fields

The following fields are **not currently stored** in MongoDB and would need to be added to the application (as new fields or a new lightweight events collection) before they can be used in ML:

| Field | Where to Add | Reason Needed |
|---|---|---|
| `time_spent_seconds` per lesson | `LessonProgress` model | Per-lesson engagement signal for content-based ranking |
| `attempt_number` per quiz | `QuizResult` model or derived | Learning curve analysis; retry behaviour modelling |
| `session_duration_seconds` per game | `GameProgress` model | Play-time engagement proxy |
| Recommendation interaction log | New `RecommendationEvent` collection | Implicit feedback for CF training and A/B testing |

> **Implementation Rule:** Do **not** add these fields yet. They are documented here as requirements for the next phase of ML development. Adding them prematurely risks creating schema drift with no consumers.

---

## H. Feature Encoding Notes (for the ML pipeline)

| Field | Encoding Strategy |
|---|---|
| `user_id` | String → integer index via `LabelEncoder` |
| `lesson_id`, `quiz_id`, `mission_id`, `game_id` | String → integer index via `LabelEncoder` |
| `education` | Ordinal: `primary=1`, `secondary=2`, `university=3`, `other=0` |
| `learning_style` | One-hot: `interactive`, `reading`, `kinesthetic`, `analytic` |
| `personality_type` | One-hot: `explorer`, `achiever`, `socializer`, `creator` |
| `favorite_sdgs` / `impact_areas` | Multi-hot vector over all 17 SDG slots |
| `sustainability_habits` | TF-IDF or multi-hot over predefined habit vocabulary |
| `skill_*` scores | Already 0–100; normalize to [0, 1] |
| `accuracy` | Already 0–100; normalize to [0, 1] |
| `status` (mission) | Ordinal: `submitted=1`, `approved=2`, `rejected=0`, `completed=3` |
| `sdg_id` | One-hot over 17 SDGs or integer 1–17 |
| `difficulty` | Ordinal: `beginner=1`, `intermediate=2`, `advanced=3` |
