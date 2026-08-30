import { useState } from 'react'
import { Sparkles, Calendar, CheckSquare, Coins, ArrowRight, Loader2, Info } from 'lucide-react'
import { generateChallenge, type GenerateChallengeResponse } from '@/api/aiApi'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'

export function AIChallengeGenerator() {
  const [sdgId, setSdgId] = useState<string>('sdg-13')
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [challenge, setChallenge] = useState<GenerateChallengeResponse | null>(null)
  
  // Interactive checklist state
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({})
  const [challengeStarted, setChallengeStarted] = useState(false)

  const sdgOptions = [
    { id: 'sdg-6', number: 6, label: 'SDG 6: Clean Water' },
    { id: 'sdg-11', number: 11, label: 'SDG 11: Sustainable Cities' },
    { id: 'sdg-12', number: 12, label: 'SDG 12: Responsible Consumption' },
    { id: 'sdg-13', number: 13, label: 'SDG 13: Climate Action' },
    { id: 'sdg-15', number: 15, label: 'SDG 15: Life on Land' },
  ]

  async function handleGenerate(e?: React.FormEvent) {
    if (e) e.preventDefault()
    setLoading(true)
    setError(null)
    setChallenge(null)
    setChallengeStarted(false)
    setCheckedItems({})

    try {
      const response = await generateChallenge({
        sdgId,
        difficulty,
      })
      setChallenge(response)
    } catch (err: any) {
      setError(err.message || 'Failed to generate challenge. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function toggleCheck(idx: number) {
    setCheckedItems((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }))
  }

  const allCompleted = challenge
    ? challenge.requirements.length > 0 &&
      challenge.requirements.every((_, idx) => checkedItems[idx])
    : false

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 shadow-inner">
          <Sparkles className="h-6 w-6 animate-pulse" />
        </div>
        <h1 className="bg-gradient-to-r from-emerald-600 to-teal-700 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent sm:text-4xl">
          AI Eco Challenge Generator
        </h1>
        <p className="mt-2 text-lg text-sage">
          Generate custom, actionable environment challenges to complete in your school or neighborhood.
        </p>
      </div>

      {!challenge ? (
        <Card className="border-border/40 bg-white shadow-xl">
          <CardHeader>
            <CardTitle className="text-xl font-bold text-primary-dark">Select Challenge Focus</CardTitle>
            <CardDescription className="text-sage">
              Choose an SDG focus area and target difficulty to generate a unique real-world mission.
            </CardDescription>
          </CardHeader>
          <div className="p-5 space-y-6">
            <form onSubmit={handleGenerate} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-primary-dark">Sustainable Goal Focus</label>
                <div className="mt-2 grid gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                  {sdgOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSdgId(opt.id)}
                      className={`flex items-center gap-2 rounded-xl border p-3.5 text-left text-sm transition ${
                        sdgId === opt.id
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/10'
                          : 'border-border bg-white text-sage hover:bg-emerald-50/10'
                      }`}
                      disabled={loading}
                    >
                      <span className="flex h-6 w-6 items-center justify-center rounded bg-emerald-600/15 text-xs font-bold text-emerald-700 shrink-0">
                        {opt.number}
                      </span>
                      <span className="font-medium truncate">{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-primary-dark">Difficulty Level</label>
                <div className="mt-2 flex gap-3 max-w-md">
                  {(['easy', 'medium', 'hard'] as const).map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setDifficulty(level)}
                      className={`flex-1 rounded-xl border py-3 text-xs font-bold uppercase tracking-wider transition ${
                        difficulty === level
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/10'
                          : 'border-border bg-white text-sage hover:bg-emerald-50/10'
                      }`}
                      disabled={loading}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 rounded-lg bg-red-50 p-4 text-sm text-red-800">
                  <Info className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-emerald-600 hover:bg-emerald-700 h-12 text-white shadow-md shadow-emerald-600/15"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating Challenge with Gemini...
                  </>
                ) : (
                  <>
                    Generate Action Challenge
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </form>
          </div>
        </Card>
      ) : (
        <Card className="border-border/40 bg-white shadow-xl overflow-hidden">
          {/* Header */}
          <div className="border-b border-border bg-gradient-to-r from-emerald-50/50 to-teal-50/30 px-6 py-5">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="inline-flex items-center rounded-full bg-emerald-100/60 px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
                {challenge.sdgId.toUpperCase()}
              </span>
              <span className="inline-flex items-center rounded-full bg-amber-100/60 px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-amber-800">
                {challenge.difficulty.toUpperCase()}
              </span>
            </div>
            <h2 className="text-2xl font-extrabold text-primary-dark leading-snug">{challenge.title}</h2>
            <p className="mt-1.5 text-sm text-sage leading-relaxed">{challenge.description}</p>
          </div>

          <div className="p-5 space-y-6">
            {/* Stats Row */}
            <div className="grid gap-4 grid-cols-2">
              <div className="flex items-center gap-3 rounded-xl border border-border bg-sage/5 p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
                  <Coins className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-sage">Rewards</p>
                  <p className="text-lg font-bold text-primary-dark">{challenge.pointsAwarded} EcoXP</p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-border bg-sage/5 p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
                  <Calendar className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-sage">Duration</p>
                  <p className="text-lg font-bold text-primary-dark">{challenge.durationDays} Days</p>
                </div>
              </div>
            </div>

            {/* Checklist */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold uppercase tracking-wide text-primary-dark flex items-center gap-1.5">
                <CheckSquare className="h-4.5 w-4.5 text-emerald-600" />
                Challenge Action Steps
              </h3>
              
              <div className="space-y-2.5">
                {challenge.requirements.map((req, idx) => {
                  const isChecked = checkedItems[idx] || false
                  
                  return (
                    <button
                      key={idx}
                      onClick={() => toggleCheck(idx)}
                      disabled={!challengeStarted}
                      className={`w-full flex items-start text-left gap-3.5 p-4 rounded-xl border transition ${
                        !challengeStarted
                          ? 'border-border opacity-70 cursor-not-allowed bg-cream/10'
                          : isChecked
                          ? 'border-emerald-600 bg-emerald-50/30'
                          : 'border-border bg-white hover:bg-emerald-50/10'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        readOnly
                        disabled={!challengeStarted}
                        className="mt-0.5 h-4.5 w-4.5 rounded border-border text-emerald-600 focus:ring-emerald-500/20"
                      />
                      <span className={`text-sm leading-relaxed ${isChecked ? 'line-through text-sage' : 'text-primary-dark'}`}>
                        {req}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Action State */}
            {!challengeStarted ? (
              <Button
                onClick={() => setChallengeStarted(true)}
                className="w-full bg-emerald-600 hover:bg-emerald-700 h-11 text-white shadow-md"
              >
                Accept Challenge
              </Button>
            ) : allCompleted ? (
              <div className="space-y-3 text-center animate-fadeIn">
                <div className="rounded-xl bg-emerald-100 border border-emerald-200 p-4 text-emerald-950">
                  <p className="text-sm font-bold">🎉 All steps completed successfully!</p>
                  <p className="text-xs mt-1">You have claimed {challenge.pointsAwarded} EcoXP coins.</p>
                </div>
                <Button onClick={() => setChallenge(null)} variant="outline" className="w-full">
                  Create Another Challenge
                </Button>
              </div>
            ) : (
              <div className="flex gap-3">
                <Button
                  onClick={() => setChallengeStarted(false)}
                  variant="outline"
                  className="flex-1"
                >
                  Give Up
                </Button>
                <Button
                  disabled={true}
                  className="flex-1 bg-emerald-600/30 text-emerald-950 font-bold opacity-60 cursor-not-allowed"
                >
                  In Progress...
                </Button>
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  )
}
