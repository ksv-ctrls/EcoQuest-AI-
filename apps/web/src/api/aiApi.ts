import { apiClient } from '@/api/apiClient'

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

export interface GenerateQuizResponse {
  title: string
  description: string
  sdgId?: string
  questions: {
    questionText: string
    options: string[]
    correctAnswerIndex: number
    explanation: string
  }[]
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

export async function tutorChat(payload: TutorChatRequest) {
  const response = await apiClient.post<TutorChatResponse>('/ai/tutor', payload)
  return response.data
}

export async function sustainabilityMentor(payload: SustainabilityMentorRequest) {
  const response = await apiClient.post<SustainabilityMentorResponse>('/ai/mentor', payload)
  return response.data
}

export async function generateQuiz(payload: GenerateQuizRequest) {
  const response = await apiClient.post<GenerateQuizResponse>('/ai/quiz', payload)
  return response.data
}

export async function summarizeLesson(payload: SummarizeLessonRequest) {
  const response = await apiClient.post<SummarizeLessonResponse>('/ai/summarize', payload)
  return response.data
}

export async function recommendLessons() {
  const response = await apiClient.post<RecommendLessonsResponse>('/ai/recommendations')
  return response.data
}

export async function generateChallenge(payload: GenerateChallengeRequest) {
  const response = await apiClient.post<GenerateChallengeResponse>('/ai/challenge', payload)
  return response.data
}

export interface ProfileInsightsResponse {
  ecoLevel: number
  xp: number
  ecoCoins: number
  engagementScore: number
  strongestTopics: string[]
  weakestTopics: string[]
  learningStyle: string
  timeSpentLearning: number
  streakHistory: number
  skillScores: {
    climate: number
    water: number
    biodiversity: number
    waste: number
    energy: number
  }
  recommendations: {
    lessons: { id: string; title: string; reason: string; sdgId?: string }[]
    quizzes: { id: string; title: string; reason: string; sdgId?: string }[]
    challenges: { id: string; title: string; reason: string; sdgId?: string }[]
    games: { id: string; title: string; reason: string; sdgId?: string }[]
    sdgs: { id: string; title: string; reason: string }[]
  }
  nextMilestone: string
  nextBestLesson?: string
  nextBestMission?: string
}

export interface LearningPathResponse {
  pathName: string
  description: string
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  estimatedDuration: string
  lessons: { id: string; title: string; sdgId: string }[]
  quizzes: { id: string; title: string; sdgId: string }[]
  missions: { id: string; title: string; sdgId: string }[]
  games: { id: string; title: string; sdgId: string }[]
}

export async function getProfileInsights() {
  const response = await apiClient.get<ProfileInsightsResponse>('/ai/profile-insights')
  return response.data
}

export async function getLearningPath(difficulty: 'beginner' | 'intermediate' | 'advanced') {
  const response = await apiClient.get<LearningPathResponse>(`/ai/learning-path?difficulty=${difficulty}`)
  return response.data
}

