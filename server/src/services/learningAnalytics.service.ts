import { UserModel } from '../models/User.js'
import { LessonProgressModel } from '../models/LessonProgress.js'
import { QuizResultModel } from '../models/QuizResult.js'
import { MissionSubmissionModel } from '../models/MissionSubmission.js'
import { UserLearningProfileModel } from '../models/UserLearningProfile.js'
import { ai } from '../config/gemini.js'
import type { UserLearningProfile } from '../models/UserLearningProfile.js'

// Map SDG / Lesson IDs to Skill Dimensions
const TOPIC_MAPPING: Record<string, 'climate' | 'water' | 'biodiversity' | 'waste' | 'energy'> = {
  // Lesson/Quiz mapping
  'water-conservation': 'water',
  'water-quality-protection': 'water',
  'water-conservation-quiz': 'water',
  'water-audit': 'water',
  'water-save': 'water',
  
  'climate-basics': 'climate',
  'carbon-footprint': 'climate',
  'climate-basics-quiz': 'climate',
  'carbon-offset-tracker': 'climate',
  'carbon-dash': 'climate',

  'biodiversity-conservation': 'biodiversity',
  'wildlife-india': 'biodiversity',
  'biodiversity-quiz': 'biodiversity',
  'plant-native': 'biodiversity',
  'forest-defense': 'biodiversity',

  'circular-economy': 'waste',
  'plastic-pollution': 'waste',
  'waste-sorting-quiz': 'waste',
  'zero-waste-day': 'waste',
  'waste-sorting': 'waste',

  'sustainable-cities': 'waste',
  'green-transport': 'waste',
  'sustainable-cities-quiz': 'waste',
  'transit-week': 'waste',
  'city-planner': 'waste',
}

export function calculateStrongTopics(profile: UserLearningProfile): string[] {
  const scores = profile.skillScores as Record<string, number>
  return Object.entries(scores)
    .filter(([_, score]) => score >= 70)
    .map(([topic]) => topic)
}

export function calculateWeakTopics(profile: UserLearningProfile): string[] {
  const scores = profile.skillScores as Record<string, number>
  return Object.entries(scores)
    .filter(([_, score]) => score < 60)
    .map(([topic]) => topic)
}

export function calculateLearningStyle(profile: UserLearningProfile, user: any): string {
  // If user profile has explicitly selected style, use that as primary baseline
  const onboardedStyle = user?.profile?.learningStyle
  if (onboardedStyle) return onboardedStyle

  // Otherwise infer based on completion distributions
  const lessonsCount = profile.completedLessons.length
  const quizzesCount = profile.completedQuizzes.length
  const missionsCount = profile.completedMissions.length

  if (missionsCount > lessonsCount && missionsCount > quizzesCount) return 'kinesthetic'
  if (quizzesCount > lessonsCount) return 'analytic'
  return 'reading'
}

export function calculateEngagementScore(profile: UserLearningProfile): number {
  const base = 50
  const lessonsWeight = profile.completedLessons.length * 5
  const quizzesWeight = profile.completedQuizzes.length * 8
  const missionsWeight = profile.completedMissions.length * 15
  const score = base + lessonsWeight + quizzesWeight + missionsWeight
  return Math.min(100, score)
}

export async function calculateProgressTrend(userId: string): Promise<string> {
  const now = new Date()
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

  const [recentLessons, recentQuizzes] = await Promise.all([
    LessonProgressModel.countDocuments({ userId, completed: true, updatedAt: { $gte: thirtyDaysAgo } }),
    QuizResultModel.countDocuments({ userId, createdAt: { $gte: thirtyDaysAgo } })
  ])

  const actions = recentLessons + recentQuizzes
  if (actions >= 8) return 'accelerating'
  if (actions >= 3) return 'stable'
  return 'needs_attention'
}

export async function analyzeUserSkills(userId: string) {
  const user = await UserModel.findById(userId)
  if (!user) throw new Error('User not found')

  // Load progress details
  const [lessons, quizzes, submissions] = await Promise.all([
    LessonProgressModel.find({ userId, completed: true }),
    QuizResultModel.find({ userId }),
    MissionSubmissionModel.find({ userId, status: 'submitted' }),
  ])

  const completedLessons = lessons.map((l) => l.lessonId)
  const completedQuizzes = quizzes.map((q) => q.quizId)
  const completedMissions = submissions.map((m) => m.missionId)

  // Map quiz scores to ID -> score
  const averageQuizScores = new Map<string, number>()
  quizzes.forEach((q) => {
    averageQuizScores.set(q.quizId, q.score)
  })

  // Calculate learning time
  const timeSpentLearning = lessons.length * 10 + quizzes.length * 5 // Rough estimate in mins

  // Calculate dynamic skill scores
  const skillScores = {
    climate: 50,
    water: 50,
    biodiversity: 50,
    waste: 50,
    energy: 50,
  }

  // Factor in completed lessons
  completedLessons.forEach((id) => {
    const topic = TOPIC_MAPPING[id]
    if (topic) skillScores[topic] += 10
  })

  // Factor in quiz scores
  quizzes.forEach((q) => {
    const topic = TOPIC_MAPPING[q.quizId]
    if (topic) {
      if (q.accuracy >= 80) skillScores[topic] += 15
      else if (q.accuracy >= 50) skillScores[topic] += 5
      else skillScores[topic] -= 5
    }
  })

  // Factor in completed missions
  completedMissions.forEach((id) => {
    const topic = TOPIC_MAPPING[id]
    if (topic) skillScores[topic] += 20
  })

  // Normalize scores between 0 and 100
  Object.keys(skillScores).forEach((k) => {
    const key = k as keyof typeof skillScores
    skillScores[key] = Math.max(0, Math.min(100, skillScores[key]))
  })

  // Streaks calculation (mocking based on user active date or actual progress)
  const streakHistory = user.level > 1 ? 3 : 0 // simple fallback

  // Find or create learning profile
  let learningProfile = await UserLearningProfileModel.findOne({ userId })
  if (!learningProfile) {
    learningProfile = new UserLearningProfileModel({ userId })
  }

  learningProfile.completedLessons = completedLessons
  learningProfile.completedQuizzes = completedQuizzes
  learningProfile.completedMissions = completedMissions
  learningProfile.averageQuizScores = averageQuizScores
  learningProfile.timeSpentLearning = timeSpentLearning
  learningProfile.streakHistory = streakHistory
  learningProfile.skillScores = skillScores
  learningProfile.favoriteSDGs = user.profile?.impactAreas || []

  await learningProfile.save()

  // Compute static metrics
  const strongestTopics = calculateStrongTopics(learningProfile)
  const weakestTopics = calculateWeakTopics(learningProfile)
  const learningStyle = calculateLearningStyle(learningProfile, user)
  const engagementScore = calculateEngagementScore(learningProfile)

  // Use Gemini to forecast/recommend next activities
  const model = ai.getGenerativeModel({
    model: 'gemini-2.5-flash',
    systemInstruction: `You are an AI Eco Coach analyzing user learning progress. Recommend a lesson and mission.
Respond in JSON matching this schema:
{
  "nextBestLesson": "ID of lesson (e.g. water-conservation, climate-basics, green-transport, circular-economy, biodiversity-conservation)",
  "nextBestMission": "ID of mission (e.g. water-audit, transit-week, zero-waste-day, carbon-offset-tracker, plant-native)"
}`,
  })

  let aiRecommendations = {
    nextBestLesson: completedLessons.includes('climate-basics') ? 'carbon-footprint' : 'climate-basics',
    nextBestMission: completedMissions.includes('water-audit') ? 'carbon-offset-tracker' : 'water-audit',
  }

  try {
    const prompt = `Student stats:
- Skill Scores: ${JSON.stringify(skillScores)}
- Completed Lessons: ${JSON.stringify(completedLessons)}
- Completed Missions: ${JSON.stringify(completedMissions)}
- Onboarded Learning Style: ${learningStyle}
- Onboarded Impact areas: ${JSON.stringify(learningProfile.favoriteSDGs)}

Based on the completed contents and weakest topics, recommend the absolute best next lesson ID and next mission ID from standard paths. Do not recommend already completed items.`

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' },
    })

    const parsed = JSON.parse(result.response.text())
    if (parsed.nextBestLesson && parsed.nextBestMission) {
      aiRecommendations = parsed
    }
  } catch (error) {
    console.warn('Gemini skill analysis recommendations fallback:', error)
  }

  return {
    strongestTopics,
    weakestTopics: weakestTopics.length > 0 ? weakestTopics : ['biodiversity'],
    learningStyle,
    engagementScore,
    nextBestLesson: aiRecommendations.nextBestLesson,
    nextBestMission: aiRecommendations.nextBestMission,
  }
}

export async function getAchievementForecast(user: any, profile: any): Promise<string> {
  const model = ai.getGenerativeModel({
    model: 'gemini-2.5-flash',
    systemInstruction: 'You are an environmental coach. Predict milestones and paths to unlock the next level and badges for a student. Keep the output very concise and structured like: "Complete 2 climate lessons and 1 mission to reach Level X."'
  })

  try {
    const prompt = `Student Stats:
- Current Level: ${user.level}
- Current XP: ${user.xp}
- Completed Lessons Count: ${profile?.completedLessons?.length || 0}
- Completed Quizzes Count: ${profile?.completedQuizzes?.length || 0}
- Completed Missions Count: ${profile?.completedMissions?.length || 0}
- Favorite SDGs: ${JSON.stringify(profile?.favoriteSDGs || [])}

Predict their next milestone to level up.`

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }]
    })

    return result.response.text().trim()
  } catch (error) {
    return `Gain ${Math.max(50, 1000 - user.xp)} more XP by completing lessons and quizzes to reach Level ${user.level + 1}.`
  }
}

