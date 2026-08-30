import { Router } from 'express'
import {
  handleTutorChat,
  handleSustainabilityMentor,
  handleGenerateQuiz,
  handleSummarizeLesson,
  handleRecommendLessons,
  handleGenerateChallenge,
  handleProfileInsights,
  handleLearningPath,
} from '../controllers/ai.controller.js'
import { authMiddleware } from '../middleware/auth.middleware.js'
import { aiRateLimiter } from '../middleware/aiRateLimiter.js'

export const aiRouter = Router()

// All AI endpoints must be authenticated and rate-limited
aiRouter.use(authMiddleware)
aiRouter.use(aiRateLimiter)

aiRouter.post('/tutor', handleTutorChat)
aiRouter.post('/mentor', handleSustainabilityMentor)
aiRouter.post('/quiz', handleGenerateQuiz)
aiRouter.post('/summarize', handleSummarizeLesson)
aiRouter.post('/recommendations', handleRecommendLessons)
aiRouter.post('/challenge', handleGenerateChallenge)
aiRouter.get('/profile-insights', handleProfileInsights)
aiRouter.get('/learning-path', handleLearningPath)

