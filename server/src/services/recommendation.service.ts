import { UserModel } from '../models/User.js'
import { UserLearningProfileModel } from '../models/UserLearningProfile.js'
import { ai } from '../config/gemini.js'

export interface RecommendedActivity {
  id: string
  title: string
  reason: string
  sdgId?: string
}

export interface PersonalizedRecommendations {
  lessons: RecommendedActivity[]
  quizzes: RecommendedActivity[]
  challenges: RecommendedActivity[]
  games: RecommendedActivity[]
  sdgs: RecommendedActivity[]
}

interface CacheEntry {
  data: PersonalizedRecommendations
  expiry: number
}

const recommendationCache = new Map<string, CacheEntry>()
const CACHE_TTL = 5 * 60 * 1000 // 5 minutes cache TTL

const FALLBACK_RECOMMENDATIONS: PersonalizedRecommendations = {
  lessons: [
    { id: 'water-conservation', title: 'Water Conservation Strategies', reason: 'Good baseline introduction for clean water learning.', sdgId: 'sdg-6' },
    { id: 'climate-basics', title: 'Climate Change Basics', reason: 'Essential guide for understanding greenhouse effects.', sdgId: 'sdg-13' }
  ],
  quizzes: [
    { id: 'water-conservation-quiz', title: 'Water Footprint Quiz', reason: 'Evaluate your learning about domestic water usage.', sdgId: 'sdg-6' }
  ],
  challenges: [
    { id: 'water-audit', title: 'Home Taps Audit', reason: 'Audit water flow rates in your bathrooms and kitchens.', sdgId: 'sdg-6' }
  ],
  games: [
    { id: 'water-save', title: 'Water Saver Game', reason: 'Play to practice immediate leak mitigation.', sdgId: 'sdg-6' }
  ],
  sdgs: [
    { id: 'sdg-6', title: 'SDG 6: Clean Water & Sanitation', reason: 'Critical focus for immediate home resource conservation.' }
  ]
}

export async function getPersonalizedRecommendations(
  userId: string,
  forceRefresh = false
): Promise<PersonalizedRecommendations> {
  const now = Date.now()
  const cached = recommendationCache.get(userId)

  if (!forceRefresh && cached && now < cached.expiry) {
    console.log(`[Cache Hit] Serving recommendations for user ${userId}`)
    return cached.data
  }

  // Load database context
  const user = await UserModel.findById(userId)
  const profile = await UserLearningProfileModel.findOne({ userId })

  if (!user) {
    return FALLBACK_RECOMMENDATIONS
  }

  const completedLessons = profile?.completedLessons || []
  const completedQuizzes = profile?.completedQuizzes || []
  const completedMissions = profile?.completedMissions || []
  const skillScores = profile?.skillScores || { climate: 50, water: 50, biodiversity: 50, waste: 50, energy: 50 }

  const model = ai.getGenerativeModel({
    model: 'gemini-2.5-flash',
    systemInstruction: `You are an EcoQuest recommendation algorithm. Suggest next lessons, quizzes, challenges, games, and SDGs to learn.
Respond with JSON matching this schema:
{
  "lessons": [{"id": "lesson-id", "title": "Title", "reason": "Explanation", "sdgId": "sdg-x"}],
  "quizzes": [{"id": "quiz-id", "title": "Title", "reason": "Explanation", "sdgId": "sdg-x"}],
  "challenges": [{"id": "challenge-id", "title": "Title", "reason": "Explanation", "sdgId": "sdg-x"}],
  "games": [{"id": "game-id", "title": "Title", "reason": "Explanation", "sdgId": "sdg-x"}],
  "sdgs": [{"id": "sdg-id", "title": "Title", "reason": "Explanation"}]
}
Only recommend tasks matching these real application resource IDs:
- Lessons: water-conservation, water-quality-protection, sustainable-cities, green-transport, climate-basics, carbon-footprint, biodiversity-conservation, wildlife-india, circular-economy, plastic-pollution
- Quizzes: water-conservation-quiz, sustainable-cities-quiz, climate-basics-quiz, biodiversity-quiz, waste-sorting-quiz
- Challenges/Missions: water-audit, transit-week, carbon-offset-tracker, plant-native, zero-waste-day
- Games: water-save, city-planner, carbon-dash, forest-defense, waste-sorting
- SDGs: sdg-6, sdg-11, sdg-12, sdg-13, sdg-15`
  })

  let resultData = FALLBACK_RECOMMENDATIONS

  try {
    const prompt = `User Context:
- Skills: ${JSON.stringify(skillScores)}
- Completed Lessons: ${JSON.stringify(completedLessons)}
- Completed Quizzes: ${JSON.stringify(completedQuizzes)}
- Completed Missions/Challenges: ${JSON.stringify(completedMissions)}
- Onboarded Interests: ${JSON.stringify(user.profile?.impactAreas || [])}

Generate personalized recommendations. Make sure you NEVER recommend any IDs that are already completed.`

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' },
    })

    const parsed = JSON.parse(result.response.text()) as PersonalizedRecommendations
    
    // Strict Code Filtering: enforce "Never recommend completed content" in code logic
    resultData = {
      lessons: (parsed.lessons || []).filter(l => !completedLessons.includes(l.id)),
      quizzes: (parsed.quizzes || []).filter(q => !completedQuizzes.includes(q.id)),
      challenges: (parsed.challenges || []).filter(c => !completedMissions.includes(c.id)),
      games: parsed.games || [],
      sdgs: parsed.sdgs || []
    }
  } catch (error) {
    console.warn(`Failed fetching recommendations from Gemini for user: ${userId}. Returning fallback.`, error)
  }

  // Populate cache (Phase 9 Caching Layer)
  recommendationCache.set(userId, {
    data: resultData,
    expiry: now + CACHE_TTL
  })

  return resultData
}
