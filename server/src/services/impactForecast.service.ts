import { ai } from '../config/gemini.js'
import { UserLearningProfileModel } from '../models/UserLearningProfile.js'
import { ImpactProfileModel } from '../models/ImpactProfile.js'

export async function generateImpactForecast(userId: string): Promise<string> {
  const profile = await UserLearningProfileModel.findOne({ userId })
  const impactProfile = await ImpactProfileModel.findOne({ userId })

  const lessonsCount = profile?.completedLessons?.length || 0
  const quizzesCount = profile?.completedQuizzes?.length || 0
  const missionsCount = profile?.completedMissions?.length || 0
  const skillScores = profile?.skillScores || { climate: 50, water: 50, biodiversity: 50, waste: 50, energy: 50 }
  
  const currentCo2 = impactProfile?.co2Saved || 0
  const currentWater = impactProfile?.waterSaved || 0

  const model = ai.getGenerativeModel({
    model: 'gemini-2.5-flash',
    systemInstruction: 'You are an environmental data analyst forecasting user sustainability metrics. Return a short, inspiring summary (max 3 sentences) predicting their monthly savings, future levels, and badges if they maintain their current activity pace.'
  })

  try {
    const prompt = `User Stats:
- Current CO2 Saved: ${currentCo2} kg
- Current Water Saved: ${currentWater} L
- Completed Lessons: ${lessonsCount}
- Completed Quizzes: ${quizzesCount}
- Completed Missions: ${missionsCount}
- Skill Scores: ${JSON.stringify(skillScores)}

Predict their potential savings and impact milestones over the next 30 days if they complete 3 missions and 2 lessons weekly.`

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }]
    })

    return result.response.text().trim()
  } catch (error) {
    console.warn('Gemini impact forecast fallback triggered:', error)
    // Fallback: rule-based forecasting (Phase 5 Fallback)
    const projectedCo2 = (lessonsCount * 0.4 + missionsCount * 3.0 + 4.5).toFixed(1)
    const projectedWater = (lessonsCount * 10 + missionsCount * 100 + 150).toFixed(0)
    return `Based on your current learning trajectory, if you complete 3 missions and 2 lessons weekly, you could save approximately ${projectedCo2}kg of CO₂ and ${projectedWater}L of water this month, unlocking your next Eco badge!`
  }
}
