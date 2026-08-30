# EcoQuest Content Metadata Specification

**Version:** 1.0.0  
**Phase:** Foundation  
**Status:** Draft  
**Last Updated:** 2026-08-30

---

> This document specifies the **canonical feature representation** for every content item in EcoQuest (lessons, quizzes, missions, and games).  
> These features feed the **Content-Based Filtering** model. Every item in the system must be representable using these fields.  
> All IDs used here are the **actual resource IDs** extracted directly from the application source code.

---

## Content Item Schema

Each content item is described by the following fields:

| Field | Type | Description |
|---|---|---|
| `resource_id` | `string` | Unique identifier from the application catalog |
| `resource_type` | `string` | One of: `'lesson'`, `'quiz'`, `'mission'`, `'game'` |
| `title` | `string` | Human-readable name |
| `sdg_id` | `string` | Primary SDG association (e.g. `'sdg-6'`) |
| `sdg_number` | `int` | SDG number 1–17 |
| `topic` | `string` | Skill domain mapped by the analytics service: `'water'`, `'climate'`, `'biodiversity'`, `'waste'`, `'energy'`, `'general'` |
| `difficulty` | `string` | `'beginner'`, `'intermediate'`, `'advanced'` |
| `content_type` | `string` | `'reading'`, `'quiz'`, `'action'`, `'game'` |
| `duration_minutes` | `int` | Estimated time to complete |
| `xp_reward` | `int` | XP awarded on completion (where applicable) |
| `is_placeholder` | `bool` | True = stub content, not yet fully developed |
| `related_lesson_id` | `string \| null` | For quizzes and missions: the linked lesson |

---

## SDG Taxonomy

The following SDG IDs are used throughout the application:

| SDG ID | Number | Title | Category |
|---|---|---|---|
| `sdg-1` | 1 | No Poverty | people |
| `sdg-2` | 2 | Zero Hunger | people |
| `sdg-3` | 3 | Good Health and Well-Being | people |
| `sdg-4` | 4 | Quality Education | people |
| `sdg-5` | 5 | Gender Equality | people |
| `sdg-6` | 6 | Clean Water and Sanitation | planet |
| `sdg-7` | 7 | Affordable and Clean Energy | planet |
| `sdg-8` | 8 | Decent Work and Economic Growth | prosperity |
| `sdg-9` | 9 | Industry, Innovation, and Infrastructure | prosperity |
| `sdg-10` | 10 | Reduced Inequalities | prosperity |
| `sdg-11` | 11 | Sustainable Cities and Communities | planet |
| `sdg-12` | 12 | Responsible Consumption and Production | planet |
| `sdg-13` | 13 | Climate Action | planet |
| `sdg-14` | 14 | Life Below Water | planet |
| `sdg-15` | 15 | Life on Land | planet |
| `sdg-16` | 16 | Peace, Justice, and Strong Institutions | peace |
| `sdg-17` | 17 | Partnerships for the Goals | partnership |

---

## Topic Domain Mapping

The following topic labels are used by `server/src/services/learningAnalytics.service.ts`:

| Topic | Skill Score Key |
|---|---|
| `water` | `skillScores.water` |
| `climate` | `skillScores.climate` |
| `biodiversity` | `skillScores.biodiversity` |
| `waste` | `skillScores.waste` |
| `energy` | `skillScores.energy` |
| `general` | *(not mapped to a skill dimension)* |

---

## Lessons Catalog

Source: `apps/web/src/data/mock/lesson-catalog.ts`

### Fully-Developed Lessons (with complete content)

| resource_id | title | sdg_id | sdg_number | topic | difficulty | duration_minutes | is_placeholder |
|---|---|---|---|---|---|---|---|
| `water-conservation` | Water Conservation Strategies | sdg-6 | 6 | water | beginner | 12 | false |
| `water-quality-protection` | Protecting Rivers & Drinking Water | sdg-6 | 6 | water | intermediate | 14 | false |
| `sustainable-cities` | Sustainable Cities & Communities | sdg-11 | 11 | waste | intermediate | 18 | false |
| `green-transport` | Green Transport & Clean Air | sdg-11 | 11 | waste | beginner | 10 | false |
| `climate-basics` | Climate Change Basics | sdg-13 | 13 | climate | beginner | 15 | false |
| `carbon-footprint` | Reducing Your Carbon Footprint | sdg-13 | 13 | climate | intermediate | 8 | false |
| `biodiversity-conservation` | Biodiversity & Habitat Conservation | sdg-15 | 15 | biodiversity | intermediate | 20 | false |
| `wildlife-india` | Wildlife Threats in India | sdg-15 | 15 | biodiversity | intermediate | 12 | false |

### Placeholder Lessons (stub content only)

| resource_id | title | sdg_id | sdg_number | topic | difficulty | duration_minutes | is_placeholder |
|---|---|---|---|---|---|---|---|
| `sdg1-intro` | Introduction to No Poverty | sdg-1 | 1 | general | beginner | 10 | true |
| `sdg2-intro` | Zero Hunger & Sustainable Food | sdg-2 | 2 | general | beginner | 12 | true |
| `sdg3-intro` | Health & the Environment | sdg-3 | 3 | general | beginner | 11 | true |
| `sdg4-intro` | Education for Sustainable Development | sdg-4 | 4 | general | beginner | 10 | true |
| `sdg5-intro` | Gender Equality & Sustainability | sdg-5 | 5 | general | intermediate | 12 | true |
| `renewable-energy` | Renewable Energy Sources | sdg-7 | 7 | energy | beginner | 10 | true |
| `sdg8-intro` | Green Jobs & Fair Growth | sdg-8 | 8 | general | intermediate | 11 | true |
| `sdg9-intro` | Innovation for Sustainability | sdg-9 | 9 | general | intermediate | 13 | true |
| `sdg10-intro` | Reducing Inequalities | sdg-10 | 10 | general | intermediate | 10 | true |
| `waste-management` | Waste Management Techniques | sdg-12 | 12 | waste | beginner | 14 | true |
| `sdg14-intro` | Life Below Water | sdg-14 | 14 | general | beginner | 12 | true |
| `marine-biodiversity` | Coral Reefs & Marine Ecosystems | sdg-14 | 14 | biodiversity | intermediate | 15 | true |
| `sdg16-intro` | Peace & Environmental Governance | sdg-16 | 16 | general | advanced | 11 | true |
| `sdg17-intro` | Partnerships for the Goals | sdg-17 | 17 | general | intermediate | 10 | true |

---

## Quizzes Catalog

Source: `apps/web/src/data/mock/quiz-catalog.ts`

> Quizzes are auto-generated from the lesson catalog: `quiz_id = lesson_id + "-quiz"`.  
> Each quiz inherits `sdg_id`, `sdg_number`, and `difficulty` from its parent lesson.

### Fully-Developed Quizzes (have real questions in quiz-content.ts)

| resource_id | parent_lesson_id | sdg_id | topic | difficulty | content_type |
|---|---|---|---|---|---|
| `water-conservation-quiz` | water-conservation | sdg-6 | water | beginner | quiz |
| `water-quality-protection-quiz` | water-quality-protection | sdg-6 | water | intermediate | quiz |
| `sustainable-cities-quiz` | sustainable-cities | sdg-11 | waste | intermediate | quiz |
| `green-transport-quiz` | green-transport | sdg-11 | waste | beginner | quiz |
| `climate-basics-quiz` | climate-basics | sdg-13 | climate | beginner | quiz |
| `carbon-footprint-quiz` | carbon-footprint | sdg-13 | climate | intermediate | quiz |
| `biodiversity-conservation-quiz` | biodiversity-conservation | sdg-15 | biodiversity | intermediate | quiz |
| `wildlife-india-quiz` | wildlife-india | sdg-15 | biodiversity | intermediate | quiz |

### Placeholder Quizzes (auto-generated stubs)

> All placeholder lesson IDs also have a corresponding `-quiz` variant, e.g. `sdg1-intro-quiz`, `renewable-energy-quiz`, etc.  
> These should be excluded from ML training unless content is fully developed (`is_placeholder = false`).

---

## Missions Catalog

Source: `apps/web/src/data/mock/mission-catalog.ts`

### Fully-Developed Missions

| resource_id | title | sdg_id | sdg_number | topic | difficulty | duration_minutes | related_lesson_id | is_placeholder |
|---|---|---|---|---|---|---|---|---|
| `water-week` | Water Conservation Week | sdg-6 | 6 | water | beginner | 420 | water-conservation | false |
| `river-watch` | River Health Watch | sdg-6 | 6 | water | intermediate | 90 | water-quality-protection | false |
| `urban-green` | Green Your Block | sdg-11 | 11 | waste | intermediate | 120 | sustainable-cities | false |
| `carbon-challenge` | Low-Carbon Commute Challenge | sdg-11 | 11 | waste | beginner | 300 | green-transport | false |
| `climate-action-week` | Climate Action Week | sdg-13 | 13 | climate | intermediate | 360 | climate-basics | false |
| `home-energy-audit` | Home Energy Audit | sdg-13 | 13 | climate | beginner | 90 | carbon-footprint | false |
| `wildlife-doc` | Local Wildlife Documentation | sdg-15 | 15 | biodiversity | intermediate | 180 | wildlife-india | false |
| `habitat-guardian` | Habitat Guardian Mission | sdg-15 | 15 | biodiversity | advanced | 240 | biodiversity-conservation | false |

### Placeholder Missions

| resource_id | sdg_id | topic | difficulty | is_placeholder |
|---|---|---|---|---|
| `sdg1-community-support` | sdg-1 | general | beginner | true |
| `sdg2-food-garden` | sdg-2 | general | beginner | true |
| `sdg3-clean-air` | sdg-3 | general | beginner | true |
| `sdg4-education-peer` | sdg-4 | general | beginner | true |
| `sdg5-inclusive-action` | sdg-5 | general | intermediate | true |
| `sdg7-energy-switch` | sdg-7 | energy | beginner | true |
| `sdg8-green-jobs` | sdg-8 | general | intermediate | true |
| `sdg9-innovation-lab` | sdg-9 | general | intermediate | true |
| `sdg10-climate-justice` | sdg-10 | general | intermediate | true |
| `plastic-free` | sdg-12 | waste | intermediate | true |
| `sdg14-beach-clean` | sdg-14 | general | beginner | true |
| `sdg16-governance` | sdg-16 | general | intermediate | true |
| `sdg17-partnership` | sdg-17 | general | intermediate | true |

---

## Games Catalog

Source: `apps/web/src/games/configs/index.ts`

> **Important:** The game IDs in the application catalog (`sdg-6-water-sort`, `sdg-13-climate-crisis`, etc.) differ from the legacy short IDs used in the Gemini recommendation service (`water-save`, `carbon-dash`, `forest-defense`, etc.).  
> The **canonical IDs** are those in `GAMES_METADATA` from the configs file. The legacy IDs in `recommendation.service.ts` are Gemini prompt hints only and do not correspond to actual `GameProgress.gameId` records.

| resource_id | title | sdg_id | sdg_number | topic | difficulty | engine | xp_reward |
|---|---|---|---|---|---|---|---|
| `sdg-1-poverty-puzzle` | Poverty Pathway | sdg-1 | 1 | general | medium | resource | 120 |
| `sdg-2-food-chain` | Food Chain Balance | sdg-2 | 2 | general | medium | matching | 100 |
| `sdg-3-health-quest` | Health Quest | sdg-3 | 3 | general | easy | quiz | 110 |
| `sdg-4-learning-lab` | Learning Lab | sdg-4 | 4 | general | medium | puzzle | 120 |
| `sdg-5-equality-match` | Equality Match | sdg-5 | 5 | general | easy | matching | 110 |
| `sdg-6-water-sort` | Water Sort | sdg-6 | 6 | water | easy | drag-drop | 100 |
| `sdg-7-energy-grid` | Energy Grid | sdg-7 | 7 | energy | medium | simulation | 120 |
| `sdg-8-growth-journey` | Growth Journey | sdg-8 | 8 | general | medium | strategy | 110 |
| `sdg-9-innovation-network` | Innovation Network | sdg-9 | 9 | general | hard | strategy | 130 |
| `sdg-10-justice-climb` | Justice Climb | sdg-10 | 10 | general | easy | quiz | 105 |
| `sdg-11-city-planner` | City Planner | sdg-11 | 11 | waste | hard | simulation | 130 |
| `sdg-12-waste-wisdom` | Waste Wisdom | sdg-12 | 12 | waste | easy | sorting | 100 |
| `sdg-13-climate-crisis` | Climate Crisis | sdg-13 | 13 | climate | hard | decision | 130 |
| `sdg-14-ocean-keeper` | Ocean Keeper | sdg-14 | 14 | general | medium | matching | 110 |
| `sdg-15-forest-guard` | Forest Guard | sdg-15 | 15 | biodiversity | medium | simulation | 120 |
| `sdg-16-peace-builder` | Peace Builder | sdg-16 | 16 | general | medium | quiz | 120 |
| `sdg-17-global-link` | Global Link | sdg-17 | 17 | general | hard | strategy | 130 |

---

## ⚠️ ID Mismatch Warning

The following IDs appear in `server/src/services/recommendation.service.ts` as Gemini prompt hints but are **NOT** real application resource IDs:

| Legacy Gemini Hint ID | Actual Catalog ID |
|---|---|
| `water-save` | `sdg-6-water-sort` |
| `city-planner` | `sdg-11-city-planner` |
| `carbon-dash` | `sdg-13-climate-crisis` |
| `forest-defense` | `sdg-15-forest-guard` |
| `waste-sorting` | `sdg-12-waste-wisdom` |
| `water-audit` | No exact match — closest is `water-week` (mission) |
| `transit-week` | No exact match — closest is `carbon-challenge` (mission) |
| `carbon-offset-tracker` | No exact match — closest is `home-energy-audit` (mission) |
| `plant-native` | No exact match — closest is `habitat-guardian` (mission) |
| `zero-waste-day` | No exact match — closest is `plastic-free` (mission) |
| `circular-economy` | Not a real lesson ID — no lesson with this exact ID exists |
| `plastic-pollution` | Not a real lesson ID — the lesson is `waste-management` (sdg-12) |

> The ML pipeline must use **actual catalog IDs** from the content metadata tables above, not the Gemini prompt hint IDs.

---

## Content-Based Feature Vector Format

For the ML content-based filtering model, each item will be encoded as a feature vector:

```
[sdg_number_one_hot (17 dims)] + [topic_one_hot (6 dims)] + [difficulty_ordinal (1 dim)] + [content_type_one_hot (4 dims)] + [duration_normalized (1 dim)]
= 29-dimensional feature vector per content item
```
