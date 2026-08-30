import { useState, useEffect } from 'react'
import { Sparkles, BookOpen, CheckSquare, Trophy, Gamepad2, ArrowRight, Loader2, RefreshCw } from 'lucide-react'
import { recommendLessons, type RecommendedItem } from '@/api/aiApi'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, CardTitle } from '@/components/ui/Card'
import { Link } from 'react-router-dom'

export function AIRecommendations() {
  const [recommendations, setRecommendations] = useState<RecommendedItem[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function fetchRecommendations() {
    setLoading(true)
    setError(null)
    try {
      const response = await recommendLessons()
      setRecommendations(response.recommendations || [])
    } catch (err: any) {
      setError(err.message || 'Failed to load recommendations. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRecommendations()
  }, [])

  function getTypeDetails(type: RecommendedItem['type']) {
    switch (type) {
      case 'lesson':
        return {
          icon: <BookOpen className="h-5 w-5 text-blue-600" />,
          bgColor: 'bg-blue-50',
          textColor: 'text-blue-800',
          borderColor: 'border-blue-100',
          btnText: 'Start Lesson',
          label: 'Lesson',
        }
      case 'quiz':
        return {
          icon: <CheckSquare className="h-5 w-5 text-emerald-600" />,
          bgColor: 'bg-emerald-50',
          textColor: 'text-emerald-800',
          borderColor: 'border-emerald-100',
          btnText: 'Take Quiz',
          label: 'Quiz',
        }
      case 'mission':
        return {
          icon: <Trophy className="h-5 w-5 text-purple-600" />,
          bgColor: 'bg-purple-50',
          textColor: 'text-purple-800',
          borderColor: 'border-purple-100',
          btnText: 'Start Mission',
          label: 'Mission',
        }
      case 'game':
        return {
          icon: <Gamepad2 className="h-5 w-5 text-amber-600" />,
          bgColor: 'bg-amber-50',
          textColor: 'text-amber-800',
          borderColor: 'border-amber-100',
          btnText: 'Play Game',
          label: 'Game',
        }
      default:
        return {
          icon: <BookOpen className="h-5 w-5 text-sage" />,
          bgColor: 'bg-slate-50',
          textColor: 'text-slate-800',
          borderColor: 'border-slate-100',
          btnText: 'Explore',
          label: 'Activity',
        }
    }
  }

  // Resolve correct routes for recommendation items
  function getActionPath(item: RecommendedItem) {
    if (item.type === 'game') {
      return `/games/${item.id}`
    }
    if (item.type === 'lesson') {
      return `/lessons/${item.sdgId}/${item.id}`
    }
    if (item.type === 'quiz') {
      return `/quizzes/${item.sdgId}/${item.id}`
    }
    if (item.type === 'mission') {
      return `/missions/${item.sdgId}/${item.id}`
    }
    return '/dashboard'
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-8 flex flex-col items-center justify-between gap-4 sm:flex-row">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
              <Sparkles className="h-5 w-5 animate-pulse" />
            </div>
            <h1 className="bg-gradient-to-r from-emerald-600 to-teal-700 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent">
              AI Learning Recommendations
            </h1>
          </div>
          <p className="mt-1 text-sm text-sage">
            Gemini analyzes your learning style, interests, and past progress to recommend your next tasks.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={fetchRecommendations}
          disabled={loading}
          className="shrink-0"
        >
          {loading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="mr-2 h-4 w-4" />
          )}
          Refresh Insights
        </Button>
      </div>

      {loading && recommendations.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <Loader2 className="h-10 w-10 animate-spin text-emerald-600" />
          <p className="text-sm text-sage font-medium">Generating personalized pathways with Gemini...</p>
        </div>
      ) : error ? (
        <Card className="border-red-100 bg-red-50/50 p-6 text-center">
          <p className="text-sm font-semibold text-red-800">{error}</p>
          <Button onClick={fetchRecommendations} className="mt-4 bg-red-800 hover:bg-red-900 text-white">
            Try Again
          </Button>
        </Card>
      ) : recommendations.length === 0 ? (
        <Card className="p-8 text-center bg-cream/20 border-dashed border-2">
          <p className="text-sage font-medium">No customized recommendations found. Fill out your eco onboarding profile first!</p>
          <Link to="/onboarding" className="mt-4 inline-block text-emerald-600 font-bold hover:underline">
            Go to Onboarding &rarr;
          </Link>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          {recommendations.map((item) => {
            const ui = getTypeDetails(item.type)
            const actionPath = getActionPath(item)

            return (
              <Card
                key={item.id}
                className="flex flex-col border-border/40 bg-white transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl"
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${ui.bgColor} ${ui.textColor} border ${ui.borderColor}`}
                    >
                      {ui.icon}
                      {ui.label}
                    </span>
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-md">
                      {item.sdgId ? item.sdgId.toUpperCase() : 'SDG'}
                    </span>
                  </div>
                  <CardTitle className="text-lg font-bold text-primary-dark line-clamp-2 leading-tight">
                    {item.title}
                  </CardTitle>
                </CardHeader>
                <div className="p-5 flex flex-1 flex-col justify-between pt-0">
                  <div className="mb-5">
                    <div className="rounded-lg bg-sage/5 p-3.5 border border-border/50">
                      <p className="text-xs font-bold uppercase tracking-wide text-sage mb-1">
                        Why this is recommended:
                      </p>
                      <p className="text-sm text-sage leading-relaxed">{item.reason}</p>
                    </div>
                  </div>
                  <Link to={actionPath} className="w-full">
                    <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium justify-between group">
                      <span>{ui.btnText}</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </Button>
                  </Link>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
