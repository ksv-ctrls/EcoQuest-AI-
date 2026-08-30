import { UserModel } from '../models/User.js'
import { UserLearningProfileModel } from '../models/UserLearningProfile.js'
import { ai } from '../config/gemini.js'

export interface PathItem {
  id: string
  title: string
  sdgId: string
}

export interface LearningPath {
  pathName: string
  description: string
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  estimatedDuration: string
  lessons: PathItem[]
  quizzes: PathItem[]
  missions: PathItem[]
  games: PathItem[]
}

const STATIC_PATHS: Record<'beginner' | 'intermediate' | 'advanced', LearningPath> = {
  beginner: {
    pathName: 'Water Conservation Mastery',
    description: 'Learn the fundamentals of preserving our water footprint and protecting clean freshwater ecosystems.',
    difficulty: 'beginner',
    estimatedDuration: '2.5 hours',
    lessons: [
      { id: 'water-conservation', title: 'Water Conservation Strategies', sdgId: 'sdg-6' }
    ],
    quizzes: [
      { id: 'water-conservation-quiz', title: 'Water Footprint Quiz', sdgId: 'sdg-6' }
    ],
    missions: [
      { id: 'water-audit', title: 'Home Taps Audit', sdgId: 'sdg-6' }
    ],
    games: [
      { id: 'water-save', title: 'Water Saver', sdgId: 'sdg-6' }
    ]
  },
  intermediate: {
    pathName: 'Climate Action Expert',
    description: 'Explore green energy transitions, carbon footprints, and global climate mitigation models.',
    difficulty: 'intermediate',
    estimatedDuration: '4 hours',
    lessons: [
      { id: 'climate-basics', title: 'Climate Change Basics', sdgId: 'sdg-13' },
      { id: 'carbon-footprint', title: 'Your Carbon Footprint', sdgId: 'sdg-13' }
    ],
    quizzes: [
      { id: 'climate-basics-quiz', title: 'Climate Action Evaluation', sdgId: 'sdg-13' }
    ],
    missions: [
      { id: 'carbon-offset-tracker', title: 'Carbon Footprint Audit', sdgId: 'sdg-13' }
    ],
    games: [
      { id: 'carbon-dash', title: 'Carbon Footprint Runner', sdgId: 'sdg-13' }
    ]
  },
  advanced: {
    pathName: 'Zero Waste Champion',
    description: 'Dive deep into packaging cycles, zero-waste supply networks, and circular economics.',
    difficulty: 'advanced',
    estimatedDuration: '6 hours',
    lessons: [
      { id: 'circular-economy', title: 'Understanding Circular Economy', sdgId: 'sdg-12' },
      { id: 'plastic-pollution', title: 'The Single-Use Plastic Problem', sdgId: 'sdg-12' }
    ],
    quizzes: [
      { id: 'waste-sorting-quiz', title: 'Zero Waste Quiz', sdgId: 'sdg-12' }
    ],
    missions: [
      { id: 'zero-waste-day', title: 'Zero Waste Challenge', sdgId: 'sdg-12' }
    ],
    games: [
      { id: 'waste-sorting', title: 'Recycle Rush', sdgId: 'sdg-12' }
    ]
  }
}

export async function generateLearningPath(
  userId: string,
  difficulty: 'beginner' | 'intermediate' | 'advanced' = 'beginner'
): Promise<LearningPath> {
  const user = await UserModel.findById(userId)
  const learningProfile = await UserLearningProfileModel.findOne({ userId })

  const focusSDG = user?.profile?.impactAreas?.[0] || 'sdg-13'
  const learningStyle = user?.profile?.learningStyle || 'interactive'

  const model = ai.getGenerativeModel({
    model: 'gemini-2.5-flash',
    systemInstruction: `You are an AI curriculum designer. Design a learning path for a student based on parameters.
Respond with JSON matching this schema:
{
  "pathName": "Path Title",
  "description": "Engaging description",
  "difficulty": "beginner, intermediate, or advanced",
  "estimatedDuration": "Duration in hours",
  "lessons": [{"id": "lesson-id", "title": "Lesson Title", "sdgId": "sdg-x"}],
  "quizzes": [{"id": "quiz-id", "title": "Quiz Title", "sdgId": "sdg-x"}],
  "missions": [{"id": "mission-id", "title": "Mission Title", "sdgId": "sdg-x"}],
  "games": [{"id": "game-id", "title": "Game Title", "sdgId": "sdg-x"}]
}
Only recommend activities from these valid categories/IDs:
- Lessons: water-conservation, water-quality-protection, sustainable-cities, green-transport, climate-basics, carbon-footprint, biodiversity-conservation, wildlife-india, circular-economy, plastic-pollution
- Quizzes: water-conservation-quiz, sustainable-cities-quiz, climate-basics-quiz, biodiversity-quiz, waste-sorting-quiz
- Missions: water-audit, transit-week, carbon-offset-tracker, plant-native, zero-waste-day
- Games: water-save, city-planner, carbon-dash, forest-defense, waste-sorting`
  })

  try {
    const prompt = `Generate a customized ${difficulty} path. 
Focus SDG: ${focusSDG}
Preferred learning style: ${learningStyle}
Completed lesson IDs: ${JSON.stringify(learningProfile?.completedLessons || [])}
Completed quiz IDs: ${JSON.stringify(learningProfile?.completedQuizzes || [])}`

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' },
    })

    const parsed = JSON.parse(result.response.text()) as LearningPath
    if (parsed.pathName && parsed.lessons && parsed.quizzes) {
      return parsed
    }
  } catch (error) {
    console.warn(`Gemini path generation failed. Falling back to static path for: ${difficulty}`, error)
  }

  // Fallback to static pathways
  return STATIC_PATHS[difficulty]
}
