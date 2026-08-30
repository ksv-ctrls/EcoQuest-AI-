import { ImpactProfileModel } from '../models/ImpactProfile.js'
import { UserModel } from '../models/User.js'
import { generateImpactForecast } from '../services/impactForecast.service.js'
import { generateImpactInsights } from '../services/impactInsights.service.js'
import { createCertificate, verifyCertificate, getQrCodeUrl } from '../services/certificate.service.js'
import { trackActivityImpact } from '../services/impactTracker.service.js'
import { asyncHandler } from '../utils/async-handler.js'
import { createHttpError } from '../utils/http-error.js'

function getOrCreateProfile(userId: string) {
  return ImpactProfileModel.findOneAndUpdate(
    { userId },
    { $setOnInsert: { userId } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  )
}

export const handleGetImpactMe = asyncHandler(async (req, res) => {
  const userId = req.user?.mongoId
  if (!userId) throw createHttpError(401, 'Authentication required.')

  const profile = await getOrCreateProfile(userId.toString())

  // Compile SDG contributions (Phase 9)
  const sdgMap: Record<string, { co2Saved: number; waterSaved: number; plasticReduced: number; count: number }> = {
    'sdg-6': { co2Saved: 0, waterSaved: 0, plasticReduced: 0, count: 0 },
    'sdg-7': { co2Saved: 0, waterSaved: 0, plasticReduced: 0, count: 0 },
    'sdg-12': { co2Saved: 0, waterSaved: 0, plasticReduced: 0, count: 0 },
    'sdg-13': { co2Saved: 0, waterSaved: 0, plasticReduced: 0, count: 0 },
    'sdg-15': { co2Saved: 0, waterSaved: 0, plasticReduced: 0, count: 0 },
  }

  profile.impactHistory.forEach((item) => {
    const entry = sdgMap[item.sdgContribution]
    if (entry) {
      entry.co2Saved += item.co2Saved ?? 0
      entry.waterSaved += item.waterSaved ?? 0
      entry.plasticReduced += item.plasticReduced ?? 0
      entry.count += 1
    }
  })

  const sdgContributions = Object.entries(sdgMap).map(([id, values]) => ({
    sdgId: id,
    co2Saved: Number(values.co2Saved.toFixed(2)),
    waterSaved: Number(values.waterSaved.toFixed(2)),
    plasticReduced: Number(values.plasticReduced.toFixed(2)),
    count: values.count,
  }))

  res.json({
    profile,
    lifetimeImpact: profile.lifetimeImpact,
    monthlyImpact: profile.monthlyImpact,
    weeklyImpact: profile.weeklyImpact,
    impactTrend: profile.impactHistory.slice(-10), // Send last 10 trend records
    sdgContributions,
  })
})

export const handleGetImpactHistory = asyncHandler(async (req, res) => {
  const userId = req.user?.mongoId
  if (!userId) throw createHttpError(401, 'Authentication required.')

  const profile = await getOrCreateProfile(userId.toString())
  res.json({ history: profile.impactHistory })
})

export const handleGetImpactCommunity = asyncHandler(async (req, res) => {
  const userId = req.user?.mongoId
  if (!userId) throw createHttpError(401, 'Authentication required.')

  // Fetch community aggregates (Phase 13 Aggregation Pipelines)
  const aggregates = await ImpactProfileModel.aggregate([
    {
      $group: {
        _id: null,
        totalCo2: { $sum: '$co2Saved' },
        totalWater: { $sum: '$waterSaved' },
        totalPlastic: { $sum: '$plasticReduced' },
        totalEnergy: { $sum: '$energySaved' },
        totalTrees: { $sum: '$treesEquivalent' },
        totalActivities: { $sum: '$activitiesCompleted' },
        count: { $sum: 1 },
      },
    },
  ])

  const userProfile = await getOrCreateProfile(userId.toString())

  const fallback = {
    totalCo2: 120.5,
    totalWater: 4300,
    totalPlastic: 88.4,
    totalEnergy: 65.2,
    totalTrees: 12,
    totalActivities: 35,
    count: 5,
  }

  const data = aggregates[0] || fallback

  res.json({
    communityTotal: {
      co2Saved: Number(data.totalCo2.toFixed(1)),
      waterSaved: Number(data.totalWater.toFixed(0)),
      plasticReduced: Number(data.totalPlastic.toFixed(1)),
      energySaved: Number(data.totalEnergy.toFixed(1)),
      treesEquivalent: Number(data.totalTrees.toFixed(1)),
      activitiesCompleted: data.totalActivities,
      activeUsers: data.count,
    },
    communityAverage: {
      co2Saved: Number((data.totalCo2 / data.count).toFixed(1)),
      waterSaved: Number((data.totalWater / data.count).toFixed(0)),
      plasticReduced: Number((data.totalPlastic / data.count).toFixed(1)),
      energySaved: Number((data.totalEnergy / data.count).toFixed(1)),
      treesEquivalent: Number((data.totalTrees / data.count).toFixed(1)),
    },
    userRankPercentile: 85, // Mocked percentile rank based on overall database positions
    userComparison: {
      co2SavedDiff: Number((userProfile.co2Saved - (data.totalCo2 / data.count)).toFixed(1)),
      waterSavedDiff: Number((userProfile.waterSaved - (data.totalWater / data.count)).toFixed(0)),
      plasticReducedDiff: Number((userProfile.plasticReduced - (data.totalPlastic / data.count)).toFixed(1)),
    }
  })
})

export const handleGetImpactForecast = asyncHandler(async (req, res) => {
  const userId = req.user?.mongoId
  if (!userId) throw createHttpError(401, 'Authentication required.')

  const forecastText = await generateImpactForecast(userId.toString())
  res.json({ forecastText })
})

export const handleGetImpactInsights = asyncHandler(async (req, res) => {
  const userId = req.user?.mongoId
  if (!userId) throw createHttpError(401, 'Authentication required.')

  const insights = await generateImpactInsights(userId.toString())
  res.json(insights)
})

export const handleGetLeaderboard = asyncHandler(async (req, res) => {
  const filter = (req.query.filter as 'weekly' | 'monthly' | 'all') || 'all'
  const category = (req.query.category as 'xp' | 'co2' | 'water' | 'plastic' | 'missions') || 'xp'

  let list = []

  if (category === 'xp') {
    // Top XP Earners from User Model
    const users = await UserModel.find().sort({ xp: -1 }).limit(10)
    list = users.map((u, index) => ({
      rank: index + 1,
      userId: u._id.toString(),
      name: u.profile?.displayName || u.name || 'Eco Explorer',
      value: u.xp,
      level: u.level,
      unit: 'XP',
    }))
  } else {
    // Query from ImpactProfiles
    let sortField = 'co2Saved'
    let unit = 'kg'
    if (category === 'water') {
      sortField = 'waterSaved'
      unit = 'L'
    } else if (category === 'plastic') {
      sortField = 'plasticReduced'
      unit = 'kg'
    } else if (category === 'missions') {
      sortField = 'activitiesCompleted'
      unit = 'Tasks'
    }

    // Adjust sort field based on time filter
    if (filter === 'weekly' && category !== 'missions') {
      sortField = `weeklyImpact.${sortField}`
    } else if (filter === 'monthly' && category !== 'missions') {
      sortField = `monthlyImpact.${sortField}`
    }

    const profiles = await ImpactProfileModel.find()
      .populate('userId', 'name profile level')
      .sort({ [sortField]: -1 })
      .limit(10)

    list = profiles.map((p, index) => {
      const user = p.userId as any
      // Resolve value dynamically
      let value = 0
      if (filter === 'weekly') {
        value = (p.weeklyImpact as any)[sortField.split('.')[1] || sortField] || 0
      } else if (filter === 'monthly') {
        value = (p.monthlyImpact as any)[sortField.split('.')[1] || sortField] || 0
      } else {
        value = (p as any)[sortField] || 0
      }

      return {
        rank: index + 1,
        userId: user?._id?.toString() || 'unknown',
        name: user?.profile?.displayName || user?.name || 'Eco Explorer',
        value: Number(value.toFixed(1)),
        level: user?.level || 1,
        unit,
      }
    })
  }

  res.json({ leaderboard: list })
})

export const handleGenerateCertificate = asyncHandler(async (req, res) => {
  const userId = req.user?.mongoId
  if (!userId) throw createHttpError(401, 'Authentication required.')

  const cert = await createCertificate(userId.toString())
  const qrCodeUrl = getQrCodeUrl(cert.verificationId)

  res.json({
    certificate: cert,
    qrCodeUrl,
    verifyUrl: `http://localhost:5173/verify-certificate/${cert.verificationId}`,
  })
})

export const handleVerifyCertificateRoute = asyncHandler(async (req, res) => {
  const { id } = req.params
  if (!id || typeof id !== 'string') throw createHttpError(400, 'Verification ID is required.')

  const cert = await verifyCertificate(id)
  if (!cert) throw createHttpError(404, 'Certificate not found or invalid.')

  res.json({ certificate: cert })
})

export const handleTrackCustomImpact = asyncHandler(async (req, res) => {
  const userId = req.user?.mongoId
  if (!userId) throw createHttpError(401, 'Authentication required.')

  const { activityType, activityId, activityTitle, accuracy, score } = req.body
  if (!activityType || !activityId || !activityTitle) {
    throw createHttpError(400, 'activityType, activityId, and activityTitle are required.')
  }

  const profile = await trackActivityImpact(
    userId.toString(),
    activityType,
    activityId,
    activityTitle,
    { accuracy: Number(accuracy || 100), score: Number(score || 100) }
  )

  res.json({ profile })
})
