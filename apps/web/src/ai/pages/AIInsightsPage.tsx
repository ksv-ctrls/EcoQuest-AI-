import { useEffect, useState } from 'react'
import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid
} from 'recharts'
import {
  Brain, TrendingUp, TrendingDown, Zap, BookOpen, Target, Gamepad2,
  Sparkles, Flame, Clock, Award, ArrowRight, RefreshCw, Loader2, Bot
} from 'lucide-react'
import { getProfileInsights, getLearningPath, type ProfileInsightsResponse, type LearningPathResponse } from '@/api/aiApi'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { Link } from 'react-router-dom'

// ─── Sub-components ────────────────────────────────────────────────────

function SkillRadarChart({ skillScores }: { skillScores: ProfileInsightsResponse['skillScores'] }) {
  const data = [
    { subject: 'Climate', value: skillScores.climate, fullMark: 100 },
    { subject: 'Water', value: skillScores.water, fullMark: 100 },
    { subject: 'Biodiversity', value: skillScores.biodiversity, fullMark: 100 },
    { subject: 'Waste', value: skillScores.waste, fullMark: 100 },
    { subject: 'Energy', value: skillScores.energy, fullMark: 100 },
  ]

  return (
    <Card className="border-border/40 bg-white shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Brain className="h-5 w-5 text-emerald-600" />
          Skill Radar
        </CardTitle>
        <CardDescription>Your environmental knowledge across five dimensions</CardDescription>
      </CardHeader>
      <div className="px-2 pb-5">
        <ResponsiveContainer width="100%" height={280}>
          <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
            <PolarGrid stroke="#e2e8f0" />
            <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }} />
            <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 10 }} />
            <Radar
              name="Skill Score"
              dataKey="value"
              stroke="#059669"
              fill="#059669"
              fillOpacity={0.25}
              strokeWidth={2}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}

function LearningProgressChart({ skillScores }: { skillScores: ProfileInsightsResponse['skillScores'] }) {
  const data = Object.entries(skillScores).map(([key, value]) => ({
    name: key.charAt(0).toUpperCase() + key.slice(1),
    score: value,
  }))

  return (
    <Card className="border-border/40 bg-white shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <TrendingUp className="h-5 w-5 text-blue-600" />
          Learning Progress
        </CardTitle>
        <CardDescription>Current skill score breakdown by topic area</CardDescription>
      </CardHeader>
      <div className="px-2 pb-5">
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={data} barSize={32}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
            <Tooltip
              contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 13 }}
              cursor={{ fill: '#f0fdf4' }}
            />
            <Bar dataKey="score" fill="#10b981" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}

function StrengthsCard({ topics }: { topics: string[] }) {
  return (
    <Card className="border-border/40 bg-white shadow-lg">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <TrendingUp className="h-4 w-4 text-emerald-600" />
          Strongest Topics
        </CardTitle>
      </CardHeader>
      <div className="space-y-2 px-5 pb-5">
        {topics.length === 0 ? (
          <p className="text-sm text-sage">Complete more activities to reveal strengths.</p>
        ) : (
          topics.map((topic) => (
            <div key={topic} className="flex items-center gap-2.5 rounded-lg bg-emerald-50/60 border border-emerald-100 px-3.5 py-2.5">
              <div className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
              <span className="text-sm font-semibold capitalize text-emerald-900">{topic}</span>
            </div>
          ))
        )}
      </div>
    </Card>
  )
}

function WeaknessesCard({ topics }: { topics: string[] }) {
  return (
    <Card className="border-border/40 bg-white shadow-lg">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <TrendingDown className="h-4 w-4 text-amber-600" />
          Areas to Improve
        </CardTitle>
      </CardHeader>
      <div className="space-y-2 px-5 pb-5">
        {topics.length === 0 ? (
          <p className="text-sm text-sage">Great job — no major weak areas detected!</p>
        ) : (
          topics.map((topic) => (
            <div key={topic} className="flex items-center gap-2.5 rounded-lg bg-amber-50/60 border border-amber-100 px-3.5 py-2.5">
              <div className="h-2 w-2 rounded-full bg-amber-500 shrink-0" />
              <span className="text-sm font-semibold capitalize text-amber-900">{topic}</span>
            </div>
          ))
        )}
      </div>
    </Card>
  )
}

function RecommendationFeed({ recommendations }: { recommendations: ProfileInsightsResponse['recommendations'] }) {
  const allItems = [
    ...recommendations.lessons.map((r) => ({ ...r, type: 'Lesson' as const, icon: <BookOpen className="h-4 w-4" />, color: 'text-blue-600 bg-blue-50 border-blue-100', boost: '+15 XP' })),
    ...recommendations.quizzes.map((r) => ({ ...r, type: 'Quiz' as const, icon: <Sparkles className="h-4 w-4" />, color: 'text-emerald-600 bg-emerald-50 border-emerald-100', boost: '+20 XP' })),
    ...recommendations.challenges.map((r) => ({ ...r, type: 'Challenge' as const, icon: <Target className="h-4 w-4" />, color: 'text-purple-600 bg-purple-50 border-purple-100', boost: '+30 XP' })),
    ...recommendations.games.map((r) => ({ ...r, type: 'Game' as const, icon: <Gamepad2 className="h-4 w-4" />, color: 'text-amber-600 bg-amber-50 border-amber-100', boost: '+20 XP' })),
  ].slice(0, 6)

  function getLinkTarget(item: typeof allItems[number]) {
    const sdg = item.sdgId || 'sdg-13'
    switch (item.type) {
      case 'Lesson':
        return `/lessons/${sdg}/${item.id}?recommended=true`
      case 'Quiz':
        return `/quizzes/${sdg}/${item.id}?recommended=true`
      case 'Challenge':
        return `/missions/${sdg}/${item.id}?recommended=true`
      case 'Game':
        return `/games/${item.id}?recommended=true`
      default:
        return '#'
    }
  }

  return (
    <Card className="border-border/40 bg-white shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Sparkles className="h-5 w-5 text-emerald-600 animate-pulse" />
          Personalized Recommendations
        </CardTitle>
        <CardDescription>Activities tailored to strengthen your weak areas with XP boosts</CardDescription>
      </CardHeader>
      <div className="space-y-3 px-5 pb-5">
        {allItems.length === 0 ? (
          <p className="text-sm text-sage">Complete onboarding to receive personalized content.</p>
        ) : (
          allItems.map((item) => (
            <Link
              key={`${item.type}-${item.id}`}
              to={getLinkTarget(item)}
              className="flex items-start gap-4 rounded-xl border border-border/50 bg-cream/20 p-4 transition hover:shadow-md hover:border-emerald-500/20 hover:bg-emerald-50/5"
            >
              <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${item.color} shrink-0`}>
                {item.icon}
                {item.type}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-primary-dark truncate">{item.title}</p>
                  <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200/50 px-1.5 py-0.5 rounded shrink-0">
                    {item.boost} Boost
                  </span>
                </div>
                <p className="mt-1 text-xs text-sage leading-relaxed line-clamp-2">{item.reason}</p>
              </div>
            </Link>
          ))
        )}
      </div>
    </Card>
  )
}

function NextMilestoneCard({ nextMilestone, xp, level }: { nextMilestone: string; xp: number; level: number }) {
  return (
    <Card className="border-border/40 bg-gradient-to-br from-emerald-50/80 to-teal-50/50 shadow-lg overflow-hidden">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Award className="h-5 w-5 text-emerald-700" />
          Next Milestone
        </CardTitle>
      </CardHeader>
      <div className="px-5 pb-5 space-y-4">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white font-black text-xl shadow-md shadow-emerald-600/20">
            {level}
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-sage">Eco Level</p>
            <p className="text-2xl font-extrabold text-emerald-900">{xp} XP</p>
          </div>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-white/80 p-4">
          <p className="text-sm text-emerald-950 leading-relaxed font-medium">{nextMilestone}</p>
        </div>
      </div>
    </Card>
  )
}

function AICoachCard({
  engagementScore,
  learningStyle,
  timeSpent,
  streak,
}: {
  engagementScore: number
  learningStyle: string
  timeSpent: number
  streak: number
}) {
  return (
    <Card className="border-border/40 bg-white shadow-lg">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Bot className="h-5 w-5 text-emerald-600" />
          AI Coach Summary
        </CardTitle>
      </CardHeader>
      <div className="grid grid-cols-2 gap-3 px-5 pb-5">
        <div className="flex items-center gap-3 rounded-xl border border-border bg-sage/5 p-3">
          <Zap className="h-5 w-5 text-amber-500 shrink-0" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-sage">Engagement</p>
            <p className="text-lg font-extrabold text-primary-dark">{engagementScore}%</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-border bg-sage/5 p-3">
          <Brain className="h-5 w-5 text-blue-500 shrink-0" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-sage">Style</p>
            <p className="text-sm font-bold text-primary-dark capitalize">{learningStyle}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-border bg-sage/5 p-3">
          <Clock className="h-5 w-5 text-emerald-500 shrink-0" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-sage">Time</p>
            <p className="text-lg font-extrabold text-primary-dark">{timeSpent}m</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-border bg-sage/5 p-3">
          <Flame className="h-5 w-5 text-orange-500 shrink-0" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-sage">Streak</p>
            <p className="text-lg font-extrabold text-primary-dark">{streak} days</p>
          </div>
        </div>
      </div>
    </Card>
  )
}

function LearningPathCard({ path }: { path: LearningPathResponse }) {
  const allSteps = [
    ...path.lessons.map((l) => ({ ...l, type: 'Lesson', icon: <BookOpen className="h-3.5 w-3.5" /> })),
    ...path.quizzes.map((q) => ({ ...q, type: 'Quiz', icon: <Sparkles className="h-3.5 w-3.5" /> })),
    ...path.missions.map((m) => ({ ...m, type: 'Mission', icon: <Target className="h-3.5 w-3.5" /> })),
    ...path.games.map((g) => ({ ...g, type: 'Game', icon: <Gamepad2 className="h-3.5 w-3.5" /> })),
  ]

  return (
    <Card className="border-border/40 bg-white shadow-lg">
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800">
            {path.difficulty}
          </span>
          <span className="text-xs text-sage font-medium">{path.estimatedDuration}</span>
        </div>
        <CardTitle className="text-lg">{path.pathName}</CardTitle>
        <CardDescription>{path.description}</CardDescription>
      </CardHeader>
      <div className="space-y-2 px-5 pb-5">
        {allSteps.map((step, idx) => (
          <div key={`${step.type}-${step.id}-${idx}`} className="flex items-center gap-3 rounded-lg border border-border/50 bg-cream/20 px-4 py-3">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white shrink-0">
              {idx + 1}
            </span>
            <span className="text-sage">{step.icon}</span>
            <span className="text-sm font-medium text-primary-dark flex-1 truncate">{step.title}</span>
            <span className="text-[10px] uppercase tracking-wider text-sage font-bold">{step.type}</span>
          </div>
        ))}
      </div>
    </Card>
  )
}

// ─── Main Page ─────────────────────────────────────────────────────────

export function AIInsightsPage() {
  const [insights, setInsights] = useState<ProfileInsightsResponse | null>(null)
  const [learningPath, setLearningPath] = useState<LearningPathResponse | null>(null)
  const [pathDifficulty, setPathDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner')
  const [loading, setLoading] = useState(true)
  const [pathLoading, setPathLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function fetchInsights() {
    setLoading(true)
    setError(null)
    try {
      const [insightsData, pathData] = await Promise.all([
        getProfileInsights(),
        getLearningPath(pathDifficulty),
      ])
      setInsights(insightsData)
      setLearningPath(pathData)
    } catch (err: any) {
      setError(err.message || 'Failed to load AI insights.')
    } finally {
      setLoading(false)
    }
  }

  async function fetchPath(difficulty: 'beginner' | 'intermediate' | 'advanced') {
    setPathDifficulty(difficulty)
    setPathLoading(true)
    try {
      const pathData = await getLearningPath(difficulty)
      setLearningPath(pathData)
    } catch {
      // Keep existing path on error
    } finally {
      setPathLoading(false)
    }
  }

  useEffect(() => {
    fetchInsights()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-emerald-600" />
        <p className="text-sm text-sage font-medium">Analyzing your learning profile with Gemini AI...</p>
      </div>
    )
  }

  if (error || !insights) {
    return (
      <div className="mx-auto max-w-lg py-20 text-center">
        <Card className="p-8 border-red-100 bg-red-50/50">
          <p className="text-sm font-semibold text-red-800">{error || 'Unable to load insights.'}</p>
          <Button onClick={fetchInsights} className="mt-4 bg-red-800 hover:bg-red-900 text-white">Try Again</Button>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      {/* Page Header */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 shadow-inner">
              <Brain className="h-6 w-6" />
            </div>
            <h1 className="bg-gradient-to-r from-emerald-600 to-teal-700 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent">
              AI Learning Insights
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-sage">
            Gemini analyzes your progress, skill gaps, and generates a personalized learning roadmap.
          </p>
        </div>
        <Button variant="outline" onClick={fetchInsights} disabled={loading} className="shrink-0">
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh Analysis
        </Button>
      </div>

      {/* Stats Bar */}
      <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: 'Eco Level', value: insights.ecoLevel, icon: <Award className="h-5 w-5 text-emerald-600" /> },
          { label: 'Total XP', value: `${insights.xp}`, icon: <Zap className="h-5 w-5 text-amber-500" /> },
          { label: 'EcoCoins', value: `${insights.ecoCoins}`, icon: <Sparkles className="h-5 w-5 text-blue-500" /> },
          { label: 'Engagement', value: `${insights.engagementScore}%`, icon: <TrendingUp className="h-5 w-5 text-emerald-500" /> },
        ].map((stat) => (
          <Card key={stat.label} className="flex items-center gap-3 border-border/40 bg-white p-4 shadow-md">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sage/5 shrink-0">{stat.icon}</div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-sage">{stat.label}</p>
              <p className="text-xl font-extrabold text-primary-dark">{stat.value}</p>
            </div>
          </Card>
        ))}
      </div>

      {/* Main Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left column: Charts */}
        <div className="space-y-6 lg:col-span-2">
          <div className="grid gap-6 md:grid-cols-2">
            <SkillRadarChart skillScores={insights.skillScores} />
            <LearningProgressChart skillScores={insights.skillScores} />
          </div>

          <RecommendationFeed recommendations={insights.recommendations} />

          {/* Learning Path Section */}
          <div>
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-lg font-bold text-primary-dark flex items-center gap-2">
                <ArrowRight className="h-5 w-5 text-emerald-600" />
                Personalized Learning Path
              </h2>
              <div className="flex gap-2">
                {(['beginner', 'intermediate', 'advanced'] as const).map((d) => (
                  <button
                    key={d}
                    onClick={() => fetchPath(d)}
                    disabled={pathLoading}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                      pathDifficulty === d
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/10'
                        : 'border-border bg-white text-sage hover:bg-emerald-50/10'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
            {pathLoading ? (
              <div className="flex items-center justify-center py-10 gap-3">
                <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
                <span className="text-sm text-sage">Generating path...</span>
              </div>
            ) : learningPath ? (
              <LearningPathCard path={learningPath} />
            ) : null}
          </div>
        </div>

        {/* Right column: Sidebar cards */}
        <div className="space-y-6">
          <NextMilestoneCard
            nextMilestone={insights.nextMilestone}
            xp={insights.xp}
            level={insights.ecoLevel}
          />
          <AICoachCard
            engagementScore={insights.engagementScore}
            learningStyle={insights.learningStyle}
            timeSpent={insights.timeSpentLearning}
            streak={insights.streakHistory}
          />
          <StrengthsCard topics={insights.strongestTopics} />
          <WeaknessesCard topics={insights.weakestTopics} />

          {/* Quick Navigation */}
          <Card className="border-border/40 bg-white shadow-lg">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Quick Actions</CardTitle>
            </CardHeader>
            <div className="space-y-2 px-5 pb-5">
              {insights.nextBestLesson && (
                <Link to={`/lessons`} className="block">
                  <Button variant="outline" className="w-full justify-start text-sm">
                    <BookOpen className="mr-2 h-4 w-4 text-blue-600" />
                    Start: {insights.nextBestLesson}
                  </Button>
                </Link>
              )}
              {insights.nextBestMission && (
                <Link to={`/missions`} className="block">
                  <Button variant="outline" className="w-full justify-start text-sm">
                    <Target className="mr-2 h-4 w-4 text-purple-600" />
                    Begin: {insights.nextBestMission}
                  </Button>
                </Link>
              )}
              <Link to="/ai-tutor" className="block">
                <Button variant="outline" className="w-full justify-start text-sm">
                  <Bot className="mr-2 h-4 w-4 text-emerald-600" />
                  Talk to AI Eco Mentor
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
