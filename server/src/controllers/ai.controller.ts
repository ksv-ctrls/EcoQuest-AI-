import { UserModel } from '../models/User.js'
import { LessonProgressModel } from '../models/LessonProgress.js'
import { UserLearningProfileModel } from '../models/UserLearningProfile.js'
import * as aiService from '../services/ai.service.js'
import { analyzeUserSkills, getAchievementForecast } from '../services/learningAnalytics.service.js'
import { getPersonalizedRecommendations } from '../services/recommendation.service.js'
import { generateLearningPath } from '../services/pathGenerator.service.js'
import { asyncHandler } from '../utils/async-handler.js'
import { createHttpError } from '../utils/http-error.js'

export const handleTutorChat = asyncHandler(async (req, res) => {
  const { message, history } = req.body
  if (!message || typeof message !== 'string') {
    throw createHttpError(400, 'Message is required.')
  }
  if (message.length > 2000) {
    throw createHttpError(400, 'Message exceeds 2000 characters limit.')
  }

  const userId = req.user?.mongoId
  let userContext = null
  if (userId) {
    userContext = await UserModel.findById(userId)
  }

  const response = await aiService.tutorChat(message, history || [], userContext)
  res.json(response)
})

export const handleSustainabilityMentor = asyncHandler(async (req, res) => {
  const { message, history } = req.body
  if (!message || typeof message !== 'string') {
    throw createHttpError(400, 'Message is required.')
  }
  if (message.length > 2000) {
    throw createHttpError(400, 'Message exceeds 2000 characters limit.')
  }

  const userId = req.user?.mongoId
  let userContext = null
  if (userId) {
    userContext = await UserModel.findById(userId)
  }

  const response = await aiService.sustainabilityMentor(message, history || [], userContext)
  res.json(response)
})

export const handleGenerateQuiz = asyncHandler(async (req, res) => {
  const { topic, difficulty, numQuestions, sdgId } = req.body
  if (!topic || typeof topic !== 'string') {
    throw createHttpError(400, 'Topic is required.')
  }
  if (topic.length > 200) {
    throw createHttpError(400, 'Topic exceeds 200 characters limit.')
  }

  const parsedDifficulty = typeof difficulty === 'string' ? difficulty : 'medium'
  if (!['easy', 'medium', 'hard'].includes(parsedDifficulty)) {
    throw createHttpError(400, "Difficulty must be one of: 'easy', 'medium', 'hard'.")
  }

  const parsedNumQuestions = typeof numQuestions === 'number' ? numQuestions : 3
  if (parsedNumQuestions < 1 || parsedNumQuestions > 10) {
    throw createHttpError(400, 'Number of questions must be between 1 and 10.')
  }

  const response = await aiService.generateQuiz(topic, parsedDifficulty, parsedNumQuestions, sdgId)
  res.json(response)
})

export const handleSummarizeLesson = asyncHandler(async (req, res) => {
  const { lessonId, lessonTitle, content, length } = req.body
  if (!lessonId || typeof lessonId !== 'string') {
    throw createHttpError(400, 'lessonId is required.')
  }
  if (!lessonTitle || typeof lessonTitle !== 'string') {
    throw createHttpError(400, 'lessonTitle is required.')
  }
  if (!content || typeof content !== 'string') {
    throw createHttpError(400, 'content is required.')
  }

  const parsedLength = typeof length === 'string' ? length : 'medium'
  if (!['short', 'medium', 'detailed'].includes(parsedLength)) {
    throw createHttpError(400, "Length must be one of: 'short', 'medium', 'detailed'.")
  }

  const response = await aiService.summarizeLesson(lessonId, lessonTitle, content, parsedLength)
  res.json(response)
})

export const handleRecommendLessons = asyncHandler(async (req, res) => {
  const userId = req.user?.mongoId
  if (!userId) {
    throw createHttpError(401, 'Authentication is required.')
  }

  const user = await UserModel.findById(userId)
  if (!user) {
    throw createHttpError(404, 'User not found.')
  }

  const completedProgress = await LessonProgressModel.find({ userId, completed: true })
  const completedLessonIds = completedProgress.map((p) => p.lessonId)

  const response = await aiService.recommendLessons(user, completedLessonIds)
  res.json(response)
})

export const handleGenerateChallenge = asyncHandler(async (req, res) => {
  const { sdgId, difficulty } = req.body

  const parsedDifficulty = typeof difficulty === 'string' ? difficulty : 'medium'
  if (!['easy', 'medium', 'hard'].includes(parsedDifficulty)) {
    throw createHttpError(400, "Difficulty must be one of: 'easy', 'medium', 'hard'.")
  }

  const response = await aiService.generateChallenge(sdgId, parsedDifficulty)
  res.json(response)
})

export const handleProfileInsights = asyncHandler(async (req, res) => {
  const userId = req.user?.mongoId
  if (!userId) {
    throw createHttpError(401, 'Authentication is required.')
  }

  const user = await UserModel.findById(userId)
  if (!user) {
    throw createHttpError(404, 'User not found.')
  }

  // 1. Analyze and sync skills
  const analytics = await analyzeUserSkills(userId.toString())

  // 2. Fetch recommendations
  const recommendations = await getPersonalizedRecommendations(userId.toString())

  // 3. Load latest UserLearningProfile
  const profile = await UserLearningProfileModel.findOne({ userId })

  // 4. Fetch milestone forecast
  const nextMilestone = await getAchievementForecast(user, profile)

  res.json({
    ecoLevel: user.level,
    xp: user.xp,
    ecoCoins: user.ecoCoins,
    engagementScore: analytics.engagementScore,
    strongestTopics: analytics.strongestTopics,
    weakestTopics: analytics.weakestTopics,
    learningStyle: analytics.learningStyle,
    timeSpentLearning: profile?.timeSpentLearning || 0,
    streakHistory: profile?.streakHistory || 0,
    skillScores: profile?.skillScores || { climate: 50, water: 50, biodiversity: 50, waste: 50, energy: 50 },
    recommendations,
    nextMilestone,
    nextBestLesson: analytics.nextBestLesson,
    nextBestMission: analytics.nextBestMission
  })
})

export const handleLearningPath = asyncHandler(async (req, res) => {
  const userId = req.user?.mongoId
  if (!userId) {
    throw createHttpError(401, 'Authentication is required.')
  }

  const difficulty = req.query.difficulty as 'beginner' | 'intermediate' | 'advanced'
  if (difficulty && !['beginner', 'intermediate', 'advanced'].includes(difficulty)) {
    throw createHttpError(400, "Difficulty must be 'beginner', 'intermediate', or 'advanced'")
  }

  const path = await generateLearningPath(userId.toString(), difficulty || 'beginner')
  res.json(path)
})
