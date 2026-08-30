import type { Request, Response, NextFunction } from 'express'
import { createHttpError } from '../utils/http-error.js'

const WINDOW_MS = 15 * 60 * 1000 // 15 minutes
const MAX_REQUESTS = 30

interface RateLimitInfo {
  count: number
  resetTime: number
}

const rateLimitStore = new Map<string, RateLimitInfo>()

export function aiRateLimiter(req: Request, _res: Response, next: NextFunction) {
  const userId = req.user?.id
  if (!userId) {
    return next(createHttpError(401, 'Authentication required for rate limiting.'))
  }

  const now = Date.now()
  let limitInfo = rateLimitStore.get(userId)

  if (!limitInfo || now > limitInfo.resetTime) {
    limitInfo = {
      count: 0,
      resetTime: now + WINDOW_MS,
    }
  }

  limitInfo.count++
  rateLimitStore.set(userId, limitInfo)

  // Add rate limit headers
  _res.setHeader('X-RateLimit-Limit', MAX_REQUESTS)
  _res.setHeader('X-RateLimit-Remaining', Math.max(0, MAX_REQUESTS - limitInfo.count))
  _res.setHeader('X-RateLimit-Reset', new Date(limitInfo.resetTime).toISOString())

  if (limitInfo.count > MAX_REQUESTS) {
    const timeRemaining = Math.ceil((limitInfo.resetTime - now) / 1000 / 60)
    return next(
      createHttpError(
        429,
        `Too many requests to AI services. Please try again in ${timeRemaining} minutes.`
      )
    )
  }

  next()
}
