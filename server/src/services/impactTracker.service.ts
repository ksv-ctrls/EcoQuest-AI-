import { ImpactProfileModel, type ImpactProfile } from '../models/ImpactProfile.js'
import * as calculator from './impactCalculator.service.js'

function getSdgContribution(activityId: string): string {
  const id = activityId.toLowerCase()
  if (id.includes('water') || id.includes('tap') || id.includes('audit')) return 'sdg-6'
  if (id.includes('energy') || id.includes('solar') || id.includes('electric') || id.includes('power')) return 'sdg-7'
  if (id.includes('waste') || id.includes('sort') || id.includes('plastic') || id.includes('circular')) return 'sdg-12'
  if (id.includes('climate') || id.includes('carbon') || id.includes('footprint') || id.includes('dash')) return 'sdg-13'
  if (id.includes('biodiversity') || id.includes('wildlife') || id.includes('forest') || id.includes('plant') || id.includes('native')) return 'sdg-15'
  return 'sdg-13' // Default fallback
}

export async function trackActivityImpact(
  userId: string,
  activityType: 'lesson' | 'quiz' | 'mission' | 'game' | 'challenge',
  activityId: string,
  activityTitle: string,
  extraData?: { accuracy?: number; score?: number }
): Promise<ImpactProfile> {
  // 1. Calculate impact for the action
  let metrics = { co2Saved: 0, waterSaved: 0, plasticReduced: 0, energySaved: 0, treesEquivalent: 0 }

  switch (activityType) {
    case 'lesson':
      metrics = calculator.calculateLessonImpact(activityId)
      break
    case 'quiz':
      metrics = calculator.calculateQuizImpact(activityId, extraData?.accuracy ?? 100)
      break
    case 'mission':
      metrics = calculator.calculateMissionImpact(activityId)
      break
    case 'game':
      metrics = calculator.calculateGameImpact(activityId, extraData?.score ?? 100)
      break
    case 'challenge':
      metrics = calculator.calculateChallengeImpact(activityId)
      break
  }

  const sdgContribution = getSdgContribution(activityId)

  // 2. Fetch or create user's ImpactProfile
  let profile = await ImpactProfileModel.findOne({ userId })
  if (!profile) {
    profile = new ImpactProfileModel({
      userId,
      lifetimeImpact: { co2Saved: 0, waterSaved: 0, plasticReduced: 0, energySaved: 0, treesEquivalent: 0 },
      monthlyImpact: { co2Saved: 0, waterSaved: 0, plasticReduced: 0, energySaved: 0, treesEquivalent: 0 },
      weeklyImpact: { co2Saved: 0, waterSaved: 0, plasticReduced: 0, energySaved: 0, treesEquivalent: 0 },
      co2Saved: 0,
      waterSaved: 0,
      plasticReduced: 0,
      energySaved: 0,
      treesEquivalent: 0,
      activitiesCompleted: 0,
      impactHistory: [],
    })
  }

  // 3. Avoid duplicate completions in history (Phase 14)
  const isDuplicate = profile.impactHistory.some(
    (item) => item.activityType === activityType && item.activityId === activityId && 
    (Date.now() - new Date(item.timestamp).getTime() < 1000 * 60 * 5) // within 5 minutes threshold
  )
  if (isDuplicate) {
    return profile
  }

  // 4. Add to history
  profile.impactHistory.push({
    activityType,
    activityId,
    activityTitle,
    timestamp: new Date(),
    co2Saved: metrics.co2Saved,
    waterSaved: metrics.waterSaved,
    plasticReduced: metrics.plasticReduced,
    energySaved: metrics.energySaved,
    treesEquivalent: metrics.treesEquivalent,
    sdgContribution,
  })

  // 5. Update top-level cumulative totals
  profile.co2Saved = Number((profile.co2Saved + metrics.co2Saved).toFixed(2))
  profile.waterSaved = Number((profile.waterSaved + metrics.waterSaved).toFixed(2))
  profile.plasticReduced = Number((profile.plasticReduced + metrics.plasticReduced).toFixed(2))
  profile.energySaved = Number((profile.energySaved + metrics.energySaved).toFixed(2))
  profile.treesEquivalent = Number((profile.treesEquivalent + metrics.treesEquivalent).toFixed(2))
  profile.activitiesCompleted += 1

  // 6. Update lifetimeImpact metrics object
  profile.lifetimeImpact = {
    co2Saved: profile.co2Saved,
    waterSaved: profile.waterSaved,
    plasticReduced: profile.plasticReduced,
    energySaved: profile.energySaved,
    treesEquivalent: profile.treesEquivalent,
  }

  // 7. Calculate weekly and monthly metrics from history
  const now = Date.now()
  const oneWeekAgo = now - 7 * 24 * 60 * 60 * 1000
  const oneMonthAgo = now - 30 * 24 * 60 * 60 * 1000

  const weeklyMetrics = { co2Saved: 0, waterSaved: 0, plasticReduced: 0, energySaved: 0, treesEquivalent: 0 }
  const monthlyMetrics = { co2Saved: 0, waterSaved: 0, plasticReduced: 0, energySaved: 0, treesEquivalent: 0 }

  profile.impactHistory.forEach((item) => {
    const time = new Date(item.timestamp).getTime()
    if (time >= oneWeekAgo) {
      weeklyMetrics.co2Saved += item.co2Saved
      weeklyMetrics.waterSaved += item.waterSaved
      weeklyMetrics.plasticReduced += item.plasticReduced
      weeklyMetrics.energySaved += item.energySaved
      weeklyMetrics.treesEquivalent += item.treesEquivalent
    }
    if (time >= oneMonthAgo) {
      monthlyMetrics.co2Saved += item.co2Saved
      monthlyMetrics.waterSaved += item.waterSaved
      monthlyMetrics.plasticReduced += item.plasticReduced
      monthlyMetrics.energySaved += item.energySaved
      monthlyMetrics.treesEquivalent += item.treesEquivalent
    }
  })

  // Round metrics
  profile.weeklyImpact = {
    co2Saved: Number(weeklyMetrics.co2Saved.toFixed(2)),
    waterSaved: Number(weeklyMetrics.waterSaved.toFixed(2)),
    plasticReduced: Number(weeklyMetrics.plasticReduced.toFixed(2)),
    energySaved: Number(weeklyMetrics.energySaved.toFixed(2)),
    treesEquivalent: Number(weeklyMetrics.treesEquivalent.toFixed(2)),
  }

  profile.monthlyImpact = {
    co2Saved: Number(monthlyMetrics.co2Saved.toFixed(2)),
    waterSaved: Number(monthlyMetrics.waterSaved.toFixed(2)),
    plasticReduced: Number(monthlyMetrics.plasticReduced.toFixed(2)),
    energySaved: Number(monthlyMetrics.energySaved.toFixed(2)),
    treesEquivalent: Number(monthlyMetrics.treesEquivalent.toFixed(2)),
  }

  await profile.save()
  return profile
}
