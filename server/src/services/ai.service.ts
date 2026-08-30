import { ai } from '../config/gemini.js'
import type {
  AiMessage,
  TutorChatResponse,
  SustainabilityMentorResponse,
  GenerateQuizResponse,
  SummarizeLessonResponse,
  RecommendLessonsResponse,
  GenerateChallengeResponse,
} from '../types/ai.types.js'

// Static resource catalogs for enrichment
const RELATED_RESOURCES: Record<
  string,
  {
    lessons: any[]
    quizzes: any[]
    missions: any[]
    games: any[]
  }
> = {
  'sdg-6': {
    lessons: [
      {
        id: 'water-conservation',
        title: 'Water Conservation Strategies',
        description: 'Learn why fresh water is limited and discover practical ways to save water at home and school.',
        path: '/lessons/sdg-6/water-conservation',
        sdgId: 'sdg-6',
      },
      {
        id: 'water-quality-protection',
        title: 'Water Quality & Protection',
        description: 'Understand key sources of water pollution and how to keep ecosystems clean.',
        path: '/lessons/sdg-6/water-quality-protection',
        sdgId: 'sdg-6',
      },
    ],
    quizzes: [
      {
        id: 'water-conservation-quiz',
        title: 'Water Conservation Quiz',
        description: 'Test your knowledge on water footprint and domestic water conservation.',
        path: '/quizzes/sdg-6/water-conservation-quiz',
        sdgId: 'sdg-6',
      },
    ],
    missions: [
      {
        id: 'water-audit',
        title: 'Home Water Audit',
        description: 'Audit your home for water leaks and set up water-saving habits.',
        path: '/missions/sdg-6/water-audit',
        sdgId: 'sdg-6',
      },
    ],
    games: [
      {
        id: 'water-save',
        title: 'Water Saver',
        description: 'Race against time to fix leaks and save water in this simulator.',
        path: '/games/water-save',
        sdgId: 'sdg-6',
      },
    ],
  },
  'sdg-11': {
    lessons: [
      {
        id: 'sustainable-cities',
        title: 'Introduction to Sustainable Cities',
        description: 'Explore what makes a city sustainable, from green buildings to waste management.',
        path: '/lessons/sdg-11/sustainable-cities',
        sdgId: 'sdg-11',
      },
      {
        id: 'green-transport',
        title: 'Eco-Friendly Transport Options',
        description: 'Discover urban transit solutions that reduce greenhouse gas emissions.',
        path: '/lessons/sdg-11/green-transport',
        sdgId: 'sdg-11',
      },
    ],
    quizzes: [
      {
        id: 'sustainable-cities-quiz',
        title: 'Sustainable Cities Quiz',
        description: 'Test your understanding of urban planning and sustainable city solutions.',
        path: '/quizzes/sdg-11/sustainable-cities-quiz',
        sdgId: 'sdg-11',
      },
    ],
    missions: [
      {
        id: 'transit-week',
        title: 'Public Transit Champion',
        description: 'Use public transit, walking, or biking for all your trips this week.',
        path: '/missions/sdg-11/transit-week',
        sdgId: 'sdg-11',
      },
    ],
    games: [
      {
        id: 'city-planner',
        title: 'Green City Planner',
        description: 'Design a sustainable city balancing green spaces, power, and transit.',
        path: '/games/city-planner',
        sdgId: 'sdg-11',
      },
    ],
  },
  'sdg-12': {
    lessons: [
      {
        id: 'circular-economy',
        title: 'Understanding Circular Economy',
        description: 'Learn the difference between linear and circular systems of consumption.',
        path: '/lessons/sdg-12/circular-economy',
        sdgId: 'sdg-12',
      },
      {
        id: 'plastic-pollution',
        title: 'The Single-Use Plastic Problem',
        description: 'Examine the lifecycle of plastic and its impact on terrestrial and marine environments.',
        path: '/lessons/sdg-12/plastic-pollution',
        sdgId: 'sdg-12',
      },
    ],
    quizzes: [
      {
        id: 'waste-sorting-quiz',
        title: 'Waste Sorting & Recycling Quiz',
        description: 'Test your skills in sorting recyclables, compost, and landfill waste.',
        path: '/quizzes/sdg-12/waste-sorting-quiz',
        sdgId: 'sdg-12',
      },
    ],
    missions: [
      {
        id: 'zero-waste-day',
        title: 'Zero Waste Day',
        description: 'Go 24 hours without producing any single-use plastic waste.',
        path: '/missions/sdg-12/zero-waste-day',
        sdgId: 'sdg-12',
      },
    ],
    games: [
      {
        id: 'waste-sorting',
        title: 'Recycle Rush',
        description: 'Sort items falling down conveyor belts into the correct bins.',
        path: '/games/waste-sorting',
        sdgId: 'sdg-12',
      },
    ],
  },
  'sdg-13': {
    lessons: [
      {
        id: 'climate-basics',
        title: 'Climate Change Basics',
        description: 'Understand the greenhouse effect, global warming, and its key drivers.',
        path: '/lessons/sdg-13/climate-basics',
        sdgId: 'sdg-13',
      },
      {
        id: 'carbon-footprint',
        title: 'Your Carbon Footprint',
        description: 'Learn how your food, transport, and energy choices impact the climate.',
        path: '/lessons/sdg-13/carbon-footprint',
        sdgId: 'sdg-13',
      },
    ],
    quizzes: [
      {
        id: 'climate-basics-quiz',
        title: 'Climate Basics Quiz',
        description: 'Test your understanding of the causes and consequences of climate change.',
        path: '/quizzes/sdg-13/climate-basics-quiz',
        sdgId: 'sdg-13',
      },
    ],
    missions: [
      {
        id: 'carbon-offset-tracker',
        title: 'Carbon Footprint Audit',
        description: 'Calculate and log your daily carbon impact for a week.',
        path: '/missions/sdg-13/carbon-offset-tracker',
        sdgId: 'sdg-13',
      },
    ],
    games: [
      {
        id: 'carbon-dash',
        title: 'Carbon Dash',
        description: 'Run through a cityscape making choices that reduce carbon output.',
        path: '/games/carbon-dash',
        sdgId: 'sdg-13',
      },
    ],
  },
  'sdg-15': {
    lessons: [
      {
        id: 'biodiversity-conservation',
        title: 'Biodiversity & Conservation',
        description: 'Learn why biological diversity is crucial for human survival and ecosystem health.',
        path: '/lessons/sdg-15/biodiversity-conservation',
        sdgId: 'sdg-15',
      },
      {
        id: 'wildlife-india',
        title: 'Wildlife Conservation in India',
        description: 'Explore unique ecosystems in India and efforts to protect endangered species.',
        path: '/lessons/sdg-15/wildlife-india',
        sdgId: 'sdg-15',
      },
    ],
    quizzes: [
      {
        id: 'biodiversity-quiz',
        title: 'Biodiversity Quiz',
        description: 'Test your knowledge on ecological footprint and species protection.',
        path: '/quizzes/sdg-15/biodiversity-quiz',
        sdgId: 'sdg-15',
      },
    ],
    missions: [
      {
        id: 'plant-native',
        title: 'Plant a Native Seedling',
        description: 'Plant a local tree or shrub in your garden or school to help native birds.',
        path: '/missions/sdg-15/plant-native',
        sdgId: 'sdg-15',
      },
    ],
    games: [
      {
        id: 'forest-defense',
        title: 'Forest Guard',
        description: 'Defend a forest against illegal logging and protect the wildlife.',
        path: '/games/forest-defense',
        sdgId: 'sdg-15',
      },
    ],
  },
}

async function generateJson<T>(
  systemInstruction: string,
  prompt: string,
  history: AiMessage[] = []
): Promise<T> {
  const model = ai.getGenerativeModel({
    model: 'gemini-2.5-flash',
    systemInstruction,
  })

  let textResponse = ''

  if (history && history.length > 0) {
    const chat = model.startChat({
      history: history.map((h) => ({
        role: h.role === 'assistant' || h.role === 'model' ? 'model' : 'user',
        parts: [{ text: h.content }],
      })),
      generationConfig: {
        responseMimeType: 'application/json',
      },
    })
    const result = await chat.sendMessage(prompt)
    textResponse = result.response.text()
  } else {
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
      },
    })
    textResponse = result.response.text()
  }

  try {
    return JSON.parse(textResponse) as T
  } catch (error) {
    console.error('Failed to parse JSON response from Gemini:', textResponse, error)
    throw new Error('Failed to generate a valid structured response from AI service.')
  }
}

export async function tutorChat(
  message: string,
  history: AiMessage[] = [],
  profileContext?: any
): Promise<TutorChatResponse> {
  const systemInstruction = `You are a friendly, encouraging AI Tutor for EcoQuest. Explain environmental concepts (SDGs) clearly, scientifically, and simply for students.
You must respond with JSON matching this schema:
{
  "content": "Your educational answer in markdown format. Use bullet points and bolding for clarity. Keep it engaging.",
  "detectedSdgIds": ["sdg-6", "sdg-11", "sdg-12", "sdg-13", "sdg-15"],
  "suggestedPrompts": ["3 to 5 follow-up questions the student might ask"]
}`

  let profileDetails = ''
  if (profileContext) {
    profileDetails = `[Student Profile Context]:
- Name: ${profileContext.name || 'Student'}
- Learning Style: ${profileContext.profile?.learningStyle || 'interactive'}
- Personality Type: ${profileContext.profile?.personalityType || 'explorer'}
- Impact Interests: ${JSON.stringify(profileContext.profile?.impactAreas || [])}
- Level: ${profileContext.level || 1}
`
  }

  const prompt = profileDetails ? `${profileDetails}\n\nStudent Query: ${message}` : message

  interface RawTutorResponse {
    content: string
    detectedSdgIds: string[]
    suggestedPrompts: string[]
  }

  const res = await generateJson<RawTutorResponse>(systemInstruction, prompt, history)

  // Enrich with related resources based on detected SDGs
  const relatedLessons: any[] = []
  const relatedQuizzes: any[] = []
  const relatedMissions: any[] = []
  const relatedGames: any[] = []

  const detectedSdgIds = res.detectedSdgIds || []
  for (const sdgId of detectedSdgIds) {
    const resources = RELATED_RESOURCES[sdgId]
    if (resources) {
      relatedLessons.push(...resources.lessons)
      relatedQuizzes.push(...resources.quizzes)
      relatedMissions.push(...resources.missions)
      relatedGames.push(...resources.games)
    }
  }

  // Deduplicate helper
  const uniqById = (arr: any[]) =>
    Array.from(new Map(arr.map((item) => [item.id, item])).values())

  return {
    content: res.content,
    detectedSdgIds,
    suggestedPrompts: res.suggestedPrompts || [],
    relatedLessons: uniqById(relatedLessons).slice(0, 3),
    relatedQuizzes: uniqById(relatedQuizzes).slice(0, 3),
    relatedMissions: uniqById(relatedMissions).slice(0, 3),
    relatedGames: uniqById(relatedGames).slice(0, 3),
  }
}

export async function sustainabilityMentor(
  message: string,
  history: AiMessage[] = [],
  profileContext?: any
): Promise<SustainabilityMentorResponse> {
  const systemInstruction = `You are a Sustainability Mentor for EcoQuest. Help students build eco-friendly habits, measure carbon footprints, and design practical action plans.
Respond with JSON matching this schema:
{
  "content": "Your mentoring advice, feedback, or guidance in markdown format. Explain the 'why' and provide encouragement.",
  "actionableSteps": ["Step 1: description", "Step 2: description", "Step 3: description"]
}`

  let profileDetails = ''
  if (profileContext) {
    profileDetails = `[Student Profile Context]:
- Name: ${profileContext.name || 'Student'}
- Learning Style: ${profileContext.profile?.learningStyle || 'interactive'}
- Sustainability Habits: ${JSON.stringify(profileContext.profile?.sustainabilityHabits || [])}
- Level: ${profileContext.level || 1}
`
  }

  const prompt = profileDetails ? `${profileDetails}\n\nStudent Query: ${message}` : message

  return generateJson<SustainabilityMentorResponse>(systemInstruction, prompt, history)
}

export async function generateQuiz(
  topic: string,
  difficulty: string = 'medium',
  numQuestions: number = 3,
  sdgId?: string
): Promise<GenerateQuizResponse> {
  const systemInstruction = `You are an AI Quiz Generator for EcoQuest. Generate educational multiple-choice quiz questions based on the topic.
Respond with JSON matching this schema:
{
  "title": "Quiz Title",
  "description": "A brief description of what this quiz covers.",
  "sdgId": "sdg-6, sdg-11, sdg-12, sdg-13, or sdg-15",
  "questions": [
    {
      "questionText": "The question itself?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswerIndex": 0,
      "explanation": "Why this answer is correct and educational context."
    }
  ]
}`

  const prompt = `Create a quiz about "${topic}" containing exactly ${numQuestions} questions at "${difficulty}" difficulty level. Focus on environmental science, climate issues, and sustainability. ${
    sdgId ? `Ensure it is aligned with ${sdgId}.` : ''
  }`

  return generateJson<GenerateQuizResponse>(systemInstruction, prompt)
}

export async function summarizeLesson(
  lessonId: string,
  lessonTitle: string,
  content: string,
  length: string = 'medium'
): Promise<SummarizeLessonResponse> {
  const systemInstruction = `You are an AI Lesson Summarizer for EcoQuest. Summarize environmental lessons for students to review key concepts.
Respond with JSON matching this schema:
{
  "summary": "A concise markdown summary of the lesson.",
  "keyTakeaways": ["Key point 1", "Key point 2", "Key point 3"],
  "actionItems": ["Actionable step for the student based on the lesson 1", "Actionable step 2"]
}`

  const prompt = `Summarize the following lesson titled "${lessonTitle}" (ID: ${lessonId}) at a "${length}" detail level.

Content:
${content}`

  return generateJson<SummarizeLessonResponse>(systemInstruction, prompt)
}

export async function recommendLessons(
  profile: any,
  completedLessonIds: string[] = []
): Promise<RecommendLessonsResponse> {
  const systemInstruction = `You are a Personalized Eco Recommendation Engine. Suggest the next activities for a student based on their profile and completed work.
Respond with JSON matching this schema:
{
  "recommendations": [
    {
      "id": "resource-id (should correspond to an existing ID like climate-basics, water-conservation, green-transport, biodiversity-conservation, wildlife-india, sustainable-cities, circular-economy, or waste-sorting)",
      "title": "Resource Title",
      "type": "lesson",
      "reason": "Explain why this specific lesson is recommended based on their interests (e.g. learning style, impact areas) and what they have already completed.",
      "sdgId": "sdg-6, sdg-11, sdg-12, sdg-13, or sdg-15"
    }
  ]
}`

  const prompt = `User Profile details:
- Name: ${profile.name || 'Student'}
- Learning Style: ${profile.profile?.learningStyle || 'interactive'}
- Personality: ${profile.profile?.personalityType || 'explorer'}
- Impact Interests: ${JSON.stringify(profile.profile?.impactAreas || [])}
- Level: ${profile.level || 1}
- Completed Lesson IDs: ${JSON.stringify(completedLessonIds)}

Suggest exactly 3 recommended lessons from the following list that are most appropriate for this student next, explaining your reasoning:
1. water-conservation (SDG 6)
2. water-quality-protection (SDG 6)
3. sustainable-cities (SDG 11)
4. green-transport (SDG 11)
5. circular-economy (SDG 12)
6. plastic-pollution (SDG 12)
7. climate-basics (SDG 13)
8. carbon-footprint (SDG 13)
9. biodiversity-conservation (SDG 15)
10. wildlife-india (SDG 15)

Do not recommend lessons that are already in the Completed Lesson IDs list.`

  return generateJson<RecommendLessonsResponse>(systemInstruction, prompt)
}

export async function generateChallenge(
  sdgId?: string,
  difficulty: string = 'medium'
): Promise<GenerateChallengeResponse> {
  const systemInstruction = `You are an Eco Challenge Generator. Create fun, real-world environmental action challenges for students.
Respond with JSON matching this schema:
{
  "title": "Challenge Title",
  "description": "Inspiring description of the challenge.",
  "sdgId": "sdg-6, sdg-11, sdg-12, sdg-13, or sdg-15",
  "difficulty": "easy" or "medium" or "hard",
  "requirements": ["Requirement 1", "Requirement 2", "Requirement 3"],
  "pointsAwarded": 50,
  "durationDays": 7
}`

  const targetSdg = sdgId || 'sdg-13'
  const prompt = `Generate a challenge focusing on SDG ${targetSdg} at a "${difficulty}" level of difficulty. The challenge should be doable by a student in their neighborhood or home.`

  return generateJson<GenerateChallengeResponse>(systemInstruction, prompt)
}
