export interface AiMessage {
  role: 'user' | 'model' | 'assistant'
  content: string
}

export interface TutorChatRequest {
  message: string
  history?: AiMessage[]
}

export interface TutorChatResponse {
  content: string
  detectedSdgIds: string[]
  suggestedPrompts: string[]
  relatedLessons: any[]
  relatedQuizzes: any[]
  relatedMissions: any[]
  relatedGames: any[]
}

export interface SustainabilityMentorRequest {
  message: string
  history?: AiMessage[]
}

export interface SustainabilityMentorResponse {
  content: string
  actionableSteps: string[]
}

export interface GenerateQuizRequest {
  topic: string
  difficulty?: 'easy' | 'medium' | 'hard'
  numQuestions?: number
  sdgId?: string
}

export interface QuizQuestion {
  questionText: string
  options: string[]
  correctAnswerIndex: number
  explanation: string
}

export interface GenerateQuizResponse {
  title: string
  description: string
  sdgId?: string
  questions: QuizQuestion[]
}

export interface SummarizeLessonRequest {
  lessonId: string
  lessonTitle: string
  content: string
  length?: 'short' | 'medium' | 'detailed'
}

export interface SummarizeLessonResponse {
  summary: string
  keyTakeaways: string[]
  actionItems: string[]
}

export interface RecommendLessonsRequest {
  profile: any
  completedLessonIds?: string[]
}

export interface RecommendedItem {
  id: string
  title: string
  type: 'lesson' | 'quiz' | 'mission' | 'game'
  reason: string
  sdgId: string
}

export interface RecommendLessonsResponse {
  recommendations: RecommendedItem[]
}

export interface GenerateChallengeRequest {
  sdgId?: string
  difficulty?: 'easy' | 'medium' | 'hard'
}

export interface GenerateChallengeResponse {
  title: string
  description: string
  sdgId: string
  difficulty: 'easy' | 'medium' | 'hard'
  requirements: string[]
  pointsAwarded: number
  durationDays: number
}
