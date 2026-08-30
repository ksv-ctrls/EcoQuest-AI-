import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { 
  Activity, BarChart3, FileText, Trophy, Award, Users, 
  Sparkles, TrendingUp, RefreshCw, QrCode, ShieldCheck, 
  Download, ExternalLink, Globe, Droplets, Leaf, Recycle, BookOpen 
} from 'lucide-react'
import { AiImpactInsights } from '@/impact/components/AiImpactInsights'
import { EcoJourneyTimeline } from '@/impact/components/EcoJourneyTimeline'
import { ImpactMetricGrid } from '@/impact/components/ImpactMetricGrid'
import { SdgProgressTracker } from '@/impact/components/SdgProgressTracker'
import { WeeklyReportCard } from '@/impact/components/WeeklyReportCard'
import { useImpact } from '@/impact/context/ImpactContext'
import { Button } from '@/components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { PageHeader } from '@/components/layout/PageHeader'
import { 
  getImpactCommunity, getImpactForecast, getLeaderboard, 
  generateCertificate, type TrackCustomImpactPayload 
} from '@/api/impactApi'

type TabType = 'overview' | 'leaderboard' | 'forecast' | 'certificate'

export function ImpactDashboardPage() {
  const impact = useImpact()
  const [activeTab, setActiveTab] = useState<TabType>('overview')
  
  // Community stats
  const [communityData, setCommunityData] = useState<any>(null)
  const [communityLoading, setCommunityLoading] = useState(false)
  
  // Leaderboard
  const [leaderboardCategory, setLeaderboardCategory] = useState<'xp' | 'co2' | 'water' | 'plastic' | 'missions'>('xp')
  const [leaderboardFilter, setLeaderboardFilter] = useState<'weekly' | 'monthly' | 'all'>('all')
  const [leaderboardData, setLeaderboardData] = useState<any[]>([])
  const [leaderboardLoading, setLeaderboardLoading] = useState(false)

  // AI Forecast
  const [forecastText, setForecastText] = useState<string>('')
  const [forecastLoading, setForecastLoading] = useState(false)

  // Certificate
  const [certificateData, setCertificateData] = useState<any>(null)
  const [certificateLoading, setCertificateLoading] = useState(false)
  const [generatingCert, setGeneratingCert] = useState(false)

  // Fetch Community data
  useEffect(() => {
    if (activeTab === 'leaderboard') {
      setCommunityLoading(true)
      getImpactCommunity()
        .then(data => {
          setCommunityData(data)
          setCommunityLoading(false)
        })
        .catch(err => {
          console.error('Failed to fetch community data:', err)
          setCommunityLoading(false)
        })
    }
  }, [activeTab])

  // Fetch Leaderboard data
  useEffect(() => {
    if (activeTab === 'leaderboard') {
      setLeaderboardLoading(true)
      getLeaderboard(leaderboardCategory, leaderboardFilter)
        .then(data => {
          setLeaderboardData(data.leaderboard || [])
          setLeaderboardLoading(false)
        })
        .catch(err => {
          console.error('Failed to fetch leaderboard:', err)
          setLeaderboardLoading(false)
        })
    }
  }, [activeTab, leaderboardCategory, leaderboardFilter])

  // Fetch AI Forecast
  useEffect(() => {
    if (activeTab === 'forecast' && !forecastText) {
      setForecastLoading(true)
      getImpactForecast()
        .then(data => {
          setForecastText(data.forecastText)
          setForecastLoading(false)
        })
        .catch(err => {
          console.error('Failed to fetch forecast:', err)
          setForecastLoading(false)
        })
    }
  }, [activeTab, forecastText])

  const handleGenerateCertificate = () => {
    setGeneratingCert(true)
    generateCertificate()
      .then(data => {
        setCertificateData(data)
        setGeneratingCert(false)
      })
      .catch(err => {
        console.error('Failed to generate certificate:', err)
        setGeneratingCert(false)
      })
  }

  const handlePrint = () => {
    window.print()
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Impact Analytics"
        description="Track your personal sustainability outcomes, certificates, and community leaderboard."
      />

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-px">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'overview'
              ? 'border-primary-green text-primary-green'
              : 'border-transparent text-sage hover:text-primary-dark'
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          Personal Overview
        </button>
        <button
          onClick={() => setActiveTab('leaderboard')}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'leaderboard'
              ? 'border-primary-green text-primary-green'
              : 'border-transparent text-sage hover:text-primary-dark'
          }`}
        >
          <Trophy className="h-4 w-4" />
          Leaderboard & Community
        </button>
        <button
          onClick={() => setActiveTab('forecast')}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'forecast'
              ? 'border-primary-green text-primary-green'
              : 'border-transparent text-sage hover:text-primary-dark'
          }`}
        >
          <Sparkles className="h-4 w-4" />
          AI Impact Forecast
        </button>
        <button
          onClick={() => setActiveTab('certificate')}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'certificate'
              ? 'border-primary-green text-primary-green'
              : 'border-transparent text-sage hover:text-primary-dark'
          }`}
        >
          <Award className="h-4 w-4" />
          Impact Certificate
        </button>
      </div>

      {/* Tab Contents */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-6 md:grid-cols-3">
            <Card variant="elevated">
              <CardHeader>
                <CardTitle>Impact Score</CardTitle>
                <CardDescription>Combined learning and action score.</CardDescription>
              </CardHeader>
              <p className="text-3xl font-semibold text-primary-dark">{impact.impactScore}%</p>
            </Card>
            <Card variant="elevated">
              <CardHeader>
                <CardTitle>SDG Mastery</CardTitle>
                <CardDescription>Average progress across all 17 goals.</CardDescription>
              </CardHeader>
              <p className="text-3xl font-semibold text-primary-dark">{impact.averageSdgMastery}%</p>
            </Card>
            <Card variant="elevated">
              <CardHeader>
                <CardTitle>Weekly Report</CardTitle>
                <CardDescription>Summarized sustainability activity.</CardDescription>
              </CardHeader>
              <Link to="/impact/report">
                <Button>
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  Open report
                </Button>
              </Link>
            </Card>
          </div>

          <ImpactMetricGrid metrics={impact.personalImpact} />

          <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
            <Card variant="elevated">
              <CardHeader>
                <div className="flex items-center gap-2 text-primary-green">
                  <BarChart3 className="h-5 w-5" aria-hidden="true" />
                  <CardTitle>SDG Progress Tracker</CardTitle>
                </div>
                <CardDescription>Learning, quiz, mission, game, and overall mastery for every SDG.</CardDescription>
              </CardHeader>
              <SdgProgressTracker progress={impact.sdgProgress} />
            </Card>

            <div className="space-y-6">
              <WeeklyReportCard report={impact.weeklyReport} />
              <AiImpactInsights insights={impact.insights} />
            </div>
          </div>

          <Card variant="elevated">
            <CardHeader>
              <div className="flex items-center gap-2 text-primary-green">
                <Activity className="h-5 w-5" aria-hidden="true" />
                <CardTitle>Eco Journey Timeline</CardTitle>
              </div>
              <CardDescription>Recent lessons, quizzes, missions, badges, and games.</CardDescription>
            </CardHeader>
            <EcoJourneyTimeline items={impact.timeline} />
          </Card>
        </div>
      )}

      {activeTab === 'leaderboard' && (
        <div className="space-y-6">
          {/* Community Stats */}
          {communityData && (
            <div className="grid gap-6 md:grid-cols-4">
              <Card variant="elevated">
                <div className="flex items-center gap-3">
                  <Globe className="h-8 w-8 text-primary-green" />
                  <div>
                    <CardTitle className="text-sm">Total CO2 Saved</CardTitle>
                    <p className="text-xl font-bold text-primary-green">{communityData.communityTotal.co2Saved} kg</p>
                  </div>
                </div>
              </Card>
              <Card variant="elevated">
                <div className="flex items-center gap-3">
                  <Droplets className="h-8 w-8 text-primary-green" />
                  <div>
                    <CardTitle className="text-sm">Total Water Saved</CardTitle>
                    <p className="text-xl font-bold text-primary-green">{communityData.communityTotal.waterSaved} L</p>
                  </div>
                </div>
              </Card>
              <Card variant="elevated">
                <div className="flex items-center gap-3">
                  <Recycle className="h-8 w-8 text-primary-green" />
                  <div>
                    <CardTitle className="text-sm">Plastic Avoided</CardTitle>
                    <p className="text-xl font-bold text-primary-green">{communityData.communityTotal.plasticReduced} kg</p>
                  </div>
                </div>
              </Card>
              <Card variant="elevated">
                <div className="flex items-center gap-3">
                  <Users className="h-8 w-8 text-primary-green" />
                  <div>
                    <CardTitle className="text-sm">Active Eco Citizens</CardTitle>
                    <p className="text-xl font-bold text-primary-green">{communityData.communityTotal.activeUsers}</p>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* Leaderboard Table Filters */}
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between rounded-xl border border-border bg-cream p-4">
            <div className="flex flex-wrap gap-2">
              <span className="text-sm font-semibold text-primary-dark mr-2 self-center">Category:</span>
              {(['xp', 'co2', 'water', 'plastic', 'missions'] as const).map((cat) => (
                <Button 
                  key={cat}
                  variant={leaderboardCategory === cat ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => setLeaderboardCategory(cat)}
                >
                  {cat.toUpperCase()}
                </Button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-primary-dark mr-2">Time Period:</span>
              {(['weekly', 'monthly', 'all'] as const).map((t) => (
                <Button
                  key={t}
                  variant={leaderboardFilter === t ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => setLeaderboardFilter(t)}
                >
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </Button>
              ))}
            </div>
          </div>

          {/* Leaderboard List */}
          <Card variant="elevated">
            <CardHeader>
              <CardTitle>Top Green Champions</CardTitle>
              <CardDescription>
                Compare progress and get inspired by fellow ecological explorers.
              </CardDescription>
            </CardHeader>
            {leaderboardLoading ? (
              <div className="flex py-12 items-center justify-center">
                <RefreshCw className="h-6 w-6 animate-spin text-primary-green" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border text-xs font-semibold text-sage uppercase">
                      <th className="py-3 px-4">Rank</th>
                      <th className="py-3 px-4">Eco Citizen</th>
                      <th className="py-3 px-4 text-center">Level</th>
                      <th className="py-3 px-4 text-right">Impact Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaderboardData.map((item, index) => (
                      <tr 
                        key={item.userId + index}
                        className={`border-b border-border last:border-0 hover:bg-cream/40 transition-colors ${
                          index === 0 ? 'bg-gold/5' : ''
                        }`}
                      >
                        <td className="py-4 px-4 font-semibold text-primary-dark">
                          {item.rank === 1 ? '🥇' : item.rank === 2 ? '🥈' : item.rank === 3 ? '🥉' : `#${item.rank}`}
                        </td>
                        <td className="py-4 px-4 font-semibold text-primary-dark">{item.name}</td>
                        <td className="py-4 px-4 text-center font-medium text-sage">{item.level}</td>
                        <td className="py-4 px-4 text-right font-bold text-primary-green">
                          {item.value} {item.unit}
                        </td>
                      </tr>
                    ))}
                    {leaderboardData.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-sage">No active leaderboards recorded yet.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {activeTab === 'forecast' && (
        <div className="space-y-6">
          <Card variant="elevated">
            <CardHeader>
              <div className="flex items-center gap-2 text-primary-green">
                <Sparkles className="h-5 w-5" />
                <CardTitle>AI Impact Forecaster (Gemini)</CardTitle>
              </div>
              <CardDescription>
                Calculates your predicted monthly sustainability trajectory based on your completed lessons and missions.
              </CardDescription>
            </CardHeader>
            {forecastLoading ? (
              <div className="flex py-12 flex-col items-center justify-center gap-3">
                <RefreshCw className="h-6 w-6 animate-spin text-primary-green" />
                <p className="text-sm text-sage">Forecasting environmental outcomes...</p>
              </div>
            ) : (
              <div className="rounded-xl border border-primary-green/20 bg-primary-green/5 p-6">
                <div className="flex gap-4">
                  <TrendingUp className="h-8 w-8 text-primary-green shrink-0 mt-1" />
                  <div>
                    <h4 className="text-lg font-bold text-primary-dark mb-2">Your 30-Day Outlook</h4>
                    <p className="text-sm leading-relaxed text-primary-dark/80 whitespace-pre-line">
                      {forecastText || "Unlock your AI forecasting trends by completing more sustainable missions!"}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {activeTab === 'certificate' && (
        <div className="space-y-6">
          <Card variant="elevated" className="print:border-0 print:shadow-none">
            <CardHeader className="print:hidden">
              <div className="flex items-center gap-2 text-primary-green">
                <Award className="h-5 w-5" />
                <CardTitle>Sustainability & Eco-Leadership Certificate</CardTitle>
              </div>
              <CardDescription>
                Generate a verified certificate of sustainability to download, share, or verify your contribution.
              </CardDescription>
            </CardHeader>

            <div className="flex flex-col items-center justify-center py-6">
              {!certificateData && !generatingCert ? (
                <div className="text-center space-y-4">
                  <Award className="h-20 w-20 text-gold mx-auto opacity-70 animate-pulse" />
                  <p className="text-sm text-sage max-w-md">
                    Claim your official, cryptographic sustainability certificate showcasing your verified achievements in saving CO2, water, and plastic.
                  </p>
                  <Button onClick={handleGenerateCertificate} variant="gold" size="lg">
                    Generate Certificate
                  </Button>
                </div>
              ) : generatingCert ? (
                <div className="text-center py-12 space-y-3">
                  <RefreshCw className="h-8 w-8 animate-spin text-gold mx-auto" />
                  <p className="text-sm text-sage">Signing cryptographically & drawing QR verification seal...</p>
                </div>
              ) : (
                <div className="w-full max-w-2xl">
                  {/* Digital Certificate Preview */}
                  <div className="relative border-8 border-gold/30 bg-cream p-8 md:p-12 text-center rounded-2xl shadow-xl">
                    <div className="absolute top-4 right-4 print:hidden">
                      <div className="flex items-center gap-1.5 text-xs text-primary-green font-semibold bg-primary-green/10 px-2 py-1 rounded">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>Verified Authenticity</span>
                      </div>
                    </div>
                    <Award className="h-16 w-16 text-gold mx-auto mb-4" />
                    <p className="text-xs uppercase tracking-widest text-gold font-bold">EcoQuest Environmental Platform</p>
                    <h2 className="text-2xl font-extrabold text-primary-dark mt-2 md:text-3xl">Certificate of Sustainability</h2>
                    <p className="text-xs text-sage mt-2 max-w-md mx-auto">This credentials verifies the outstanding completion of environmental curricula and real-world conservation missions.</p>

                    <div className="my-6 border-y border-border py-4">
                      <p className="text-[10px] uppercase font-bold text-sage">Awarded to</p>
                      <p className="text-xl font-bold text-primary-green mt-1">{certificateData.certificate.userName}</p>
                      <p className="text-xs text-sage">Level {certificateData.certificate.level} Explorer</p>
                    </div>

                    <div className="grid grid-cols-4 gap-2 mb-6">
                      <div className="bg-cream/40 border border-border p-2.5 rounded-lg">
                        <p className="text-[10px] font-medium text-sage uppercase">CO2 Saved</p>
                        <p className="text-sm font-bold text-primary-dark mt-0.5">{certificateData.certificate.co2Saved} kg</p>
                      </div>
                      <div className="bg-cream/40 border border-border p-2.5 rounded-lg">
                        <p className="text-[10px] font-medium text-sage uppercase">Water Saved</p>
                        <p className="text-sm font-bold text-primary-dark mt-0.5">{certificateData.certificate.waterSaved} L</p>
                      </div>
                      <div className="bg-cream/40 border border-border p-2.5 rounded-lg">
                        <p className="text-[10px] font-medium text-sage uppercase">Plastic Saved</p>
                        <p className="text-sm font-bold text-primary-dark mt-0.5">{certificateData.certificate.plasticReduced} kg</p>
                      </div>
                      <div className="bg-cream/40 border border-border p-2.5 rounded-lg">
                        <p className="text-[10px] font-medium text-sage uppercase">Tree Eq.</p>
                        <p className="text-sm font-bold text-primary-dark mt-0.5">{certificateData.certificate.treesEquivalent}</p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-between border-t border-border pt-6 mt-4 gap-4 text-left">
                      <div>
                        <p className="text-[10px] text-sage">Verification ID: <span className="font-mono text-primary-dark font-semibold">{certificateData.certificate.verificationId}</span></p>
                        <p className="text-[10px] text-sage mt-1">Issued: {new Date(certificateData.certificate.issueDate).toLocaleDateString()}</p>
                      </div>
                      {certificateData.qrCodeUrl && (
                        <div className="flex flex-col items-center">
                          <img src={certificateData.qrCodeUrl} alt="Certificate QR verification seal" className="h-20 w-20 border border-border rounded p-1 bg-white" />
                          <span className="text-[8px] text-sage mt-1">Scan to Verify Authenticity</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex justify-center gap-3 mt-6 print:hidden">
                    <Button onClick={handlePrint} variant="primary">
                      <Download className="h-4 w-4" />
                      Print / Download PDF
                    </Button>
                    <a href={certificateData.verifyUrl} target="_blank" rel="noopener noreferrer">
                      <Button variant="outline">
                        <ExternalLink className="h-4 w-4" />
                        Public Verification Link
                      </Button>
                    </a>
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <Link to="/dashboard">
          <Button variant="secondary">Back to dashboard</Button>
        </Link>
        <Link to="/achievements">
          <Button variant="outline">
            <Trophy className="h-4 w-4" aria-hidden="true" />
            View achievements
          </Button>
        </Link>
      </div>
    </div>
  )
}
