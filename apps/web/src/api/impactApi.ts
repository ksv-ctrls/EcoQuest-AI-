import { apiClient } from '@/api/apiClient'

export interface ImpactRecordPayload {
  waterSaved: number
  treesPlanted: number
  co2Reduced: number
  plasticAvoided: number
}

export interface TrackCustomImpactPayload {
  activityType: 'lesson' | 'quiz' | 'mission' | 'game' | 'challenge'
  activityId: string
  activityTitle: string
  accuracy?: number
  score?: number
}

export async function fetchImpactRecords() {
  const response = await apiClient.get('/progress/impact')
  return response.data
}

export async function saveImpactRecord(payload: ImpactRecordPayload) {
  const response = await apiClient.post('/progress/impact', payload)
  return response.data
}

export async function getImpactMe() {
  const response = await apiClient.get('/impact/me')
  return response.data
}

export async function getImpactHistory() {
  const response = await apiClient.get('/impact/history')
  return response.data
}

export async function getImpactCommunity() {
  const response = await apiClient.get('/impact/community')
  return response.data
}

export async function getImpactForecast() {
  const response = await apiClient.get<{ forecastText: string }>('/impact/forecast')
  return response.data
}

export async function getImpactInsights() {
  const response = await apiClient.get<{
    topContributionArea: string
    mostImprovedCategory: string
    strengths: string[]
    weaknesses: string[]
    recommendedActions: string[]
  }>('/impact/insights')
  return response.data
}

export async function getLeaderboard(
  category: 'xp' | 'co2' | 'water' | 'plastic' | 'missions' = 'all',
  filter: 'weekly' | 'monthly' | 'all' = 'all'
) {
  const response = await apiClient.get<{
    leaderboard: Array<{
      rank: number
      userId: string
      name: string
      value: number
      level: number
      unit: string
    }>
  }>('/impact/leaderboard', {
    params: { category, filter },
  })
  return response.data
}

export async function generateCertificate() {
  const response = await apiClient.post<{
    certificate: {
      id: string
      userId: string
      userName: string
      verificationId: string
      issueDate: string
      impactMetrics: {
        co2Saved: number
        waterSaved: number
        plasticReduced: number
        treesEquivalent: number
      }
    }
    qrCodeUrl: string
    verifyUrl: string
  }>('/impact/certificate/generate')
  return response.data
}

export async function verifyCertificate(id: string) {
  const response = await apiClient.get<{
    certificate: {
      id: string
      userId: { username: string; profile?: { name?: string } }
      userName: string
      verificationId: string
      issueDate: string
      impactMetrics: {
        co2Saved: number
        waterSaved: number
        plasticReduced: number
        treesEquivalent: number
      }
    }
  }>(`/impact/certificate/verify/${id}`)
  return response.data
}

export async function trackCustomImpact(payload: TrackCustomImpactPayload) {
  const response = await apiClient.post('/impact/track', payload)
  return response.data
}

