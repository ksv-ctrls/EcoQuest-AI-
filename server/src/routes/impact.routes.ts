import { Router } from 'express'
import {
  handleGetImpactMe,
  handleGetImpactHistory,
  handleGetImpactCommunity,
  handleGetImpactForecast,
  handleGetImpactInsights,
  handleGetLeaderboard,
  handleGenerateCertificate,
  handleVerifyCertificateRoute,
  handleTrackCustomImpact,
} from '../controllers/impact.controller.js'
import { authMiddleware } from '../middleware/auth.middleware.js'

export const impactRouter = Router()

// Public route: QR code scan can be verified without authentication
impactRouter.get('/certificate/verify/:id', handleVerifyCertificateRoute)

// All other endpoints require authentication
impactRouter.use(authMiddleware)
impactRouter.get('/me', handleGetImpactMe)
impactRouter.get('/history', handleGetImpactHistory)
impactRouter.get('/community', handleGetImpactCommunity)
impactRouter.get('/forecast', handleGetImpactForecast)
impactRouter.get('/insights', handleGetImpactInsights)
impactRouter.get('/leaderboard', handleGetLeaderboard)
impactRouter.post('/certificate/generate', handleGenerateCertificate)
impactRouter.post('/track', handleTrackCustomImpact)
