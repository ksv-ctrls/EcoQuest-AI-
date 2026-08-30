import { ImpactProfileModel } from '../models/ImpactProfile.js'

export interface ImpactInsights {
  topContributionArea: string
  mostImprovedCategory: string
  strengths: string[]
  weaknesses: string[]
  recommendedActions: string[]
}

export async function generateImpactInsights(userId: string): Promise<ImpactInsights> {
  const profile = await ImpactProfileModel.findOne({ userId })

  if (!profile || profile.activitiesCompleted === 0) {
    return {
      topContributionArea: 'Climate Action',
      mostImprovedCategory: 'Water Conservation',
      strengths: ['Climate Action'],
      weaknesses: ['Waste Reduction'],
      recommendedActions: [
        'Complete a recycling/waste mission to boost plastic reduction metrics.',
        'Complete a water conservation quiz to balance your skills catalog.'
      ]
    }
  }

  const totals = {
    climate: profile.co2Saved ?? 0,
    water: (profile.waterSaved ?? 0) / 200, // normalized scale for comparison
    waste: (profile.plasticReduced ?? 0) * 1.5,
    energy: (profile.energySaved ?? 0) * 1.2,
  }

  // Find max and min categories
  const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1])
  const strongestKey = sorted[0]?.[0] || 'climate'
  const weakestKey = sorted[sorted.length - 1]?.[0] || 'waste'

  const labelMap: Record<string, string> = {
    climate: 'Climate Action',
    water: 'Water Conservation',
    waste: 'Waste Reduction',
    energy: 'Energy Saving',
  }

  const actionMap: Record<string, string[]> = {
    climate: [
      'Conduct a home carbon audit to evaluate heating and cooling offsets.',
      'Play the Carbon Dash mini-game to practice smart transit choices.'
    ],
    water: [
      'Complete the Water Audit mission to find and resolve leaks at home.',
      'Take the water saving quiz to expand domestic conservation knowledge.'
    ],
    waste: [
      'Complete a zero-waste challenge to minimize plastic wrapping options.',
      'Play the Waste Sorting game to master clean circular separations.'
    ],
    energy: [
      'Audit your standby appliances and toggle unused light sources.',
      'Examine clean energy alternatives and calculate micro-grid offsets.'
    ]
  }

  const strengths = [labelMap[strongestKey]].filter(Boolean) as string[]
  const weaknesses = [labelMap[weakestKey]].filter(Boolean) as string[]
  const actions = actionMap[weakestKey] || []
  const recommendedActions = [
    ...actions,
    `Aim to complete more ${(labelMap[weakestKey] || 'waste').toLowerCase()} activities to balance your environmental profile.`
  ]

  return {
    topContributionArea: labelMap[strongestKey] || 'Climate Action',
    mostImprovedCategory: labelMap[sorted[1]?.[0] || strongestKey] || 'Water Conservation',
    strengths,
    weaknesses,
    recommendedActions,
  }
}
