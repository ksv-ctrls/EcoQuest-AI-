import { useState } from 'react'
import { Sparkles, ArrowRight, CheckCircle2, XCircle, AlertCircle, HelpCircle, Loader2 } from 'lucide-react'
import { generateQuiz, type GenerateQuizResponse } from '@/api/aiApi'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'

export function AIQuizGenerator() {
  const [topic, setTopic] = useState('')
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium')
  const [numQuestions, setNumQuestions] = useState(3)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // State for the generated quiz session
  const [quiz, setQuiz] = useState<GenerateQuizResponse | null>(null)
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [selectedOption, setSelectedOption] = useState<number | null>(null)
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState(false)
  const [score, setScore] = useState(0)
  const [quizCompleted, setQuizCompleted] = useState(false)

  const suggestedTopics = [
    'Plastic Waste & Ocean Ecosystems',
    'Greenhouse Gas Effect & Climate Change',
    'Renewable Energy Sources',
    'Water Conservation at Home',
    'Urban Green Spaces',
  ]

  async function handleGenerate(e?: React.FormEvent) {
    if (e) e.preventDefault()
    if (!topic.trim()) return

    setLoading(true)
    setError(null)
    setQuiz(null)
    setCurrentQuestionIndex(0)
    setSelectedOption(null)
    setIsAnswerSubmitted(false)
    setScore(0)
    setQuizCompleted(false)

    try {
      const response = await generateQuiz({
        topic: topic.trim(),
        difficulty,
        numQuestions,
      })
      setQuiz(response)
    } catch (err: any) {
      setError(err.message || 'Failed to generate quiz. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function handleOptionSelect(idx: number) {
    if (isAnswerSubmitted) return
    setSelectedOption(idx)
  }

  function handleAnswerSubmit() {
    if (selectedOption === null || isAnswerSubmitted || !quiz) return
    
    const correctIdx = quiz.questions[currentQuestionIndex].correctAnswerIndex
    if (selectedOption === correctIdx) {
      setScore((prev) => prev + 1)
    }
    setIsAnswerSubmitted(true)
  }

  function handleNextQuestion() {
    if (!quiz) return
    setSelectedOption(null)
    setIsAnswerSubmitted(false)

    if (currentQuestionIndex + 1 < quiz.questions.length) {
      setCurrentQuestionIndex((prev) => prev + 1)
    } else {
      setQuizCompleted(true)
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 shadow-inner">
          <Sparkles className="h-6 w-6 animate-pulse" />
        </div>
        <h1 className="bg-gradient-to-r from-emerald-600 to-teal-700 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent sm:text-4xl">
          AI Quiz Generator
        </h1>
        <p className="mt-2 text-lg text-sage">
          Leverage Google Gemini to generate custom quizzes on any environmental topic instantly.
        </p>
      </div>

      {!quiz ? (
        <Card className="border-border/40 bg-white shadow-xl shadow-sage/5 transition-all hover:shadow-sage/10">
          <CardHeader>
            <CardTitle className="text-xl font-bold text-primary-dark">Configure Your Quiz</CardTitle>
            <CardDescription className="text-sage">
              Choose an environment topic, select the challenge level, and build your custom evaluation.
            </CardDescription>
          </CardHeader>
          <div className="p-5 space-y-6">
            <form onSubmit={handleGenerate} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-primary-dark">Quiz Topic</label>
                <input
                  type="text"
                  placeholder="e.g. Deforestation, Biodegradable Plastics, Solar Energy..."
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-border bg-white px-4 py-2.5 text-sm text-primary-dark outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15"
                  disabled={loading}
                />
              </div>

              {/* Topics Grid */}
              <div className="space-y-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-sage">Suggested Topics</span>
                <div className="flex flex-wrap gap-2">
                  {suggestedTopics.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setTopic(item)}
                      className="rounded-full border border-border bg-emerald-50/20 px-3.5 py-1 text-xs text-emerald-800 transition hover:bg-emerald-50 hover:text-emerald-900 focus:outline-none"
                      disabled={loading}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              {/* Difficulty and Question Count */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-primary-dark">Difficulty Level</label>
                  <div className="mt-1.5 flex gap-2">
                    {(['easy', 'medium', 'hard'] as const).map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setDifficulty(level)}
                        className={`flex-1 rounded-lg border py-2 text-xs font-semibold uppercase tracking-wider transition ${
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

                <div>
                  <label className="block text-sm font-semibold text-primary-dark">Number of Questions</label>
                  <div className="mt-1.5 flex items-center gap-2">
                    {[3, 5, 10].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setNumQuestions(num)}
                        className={`flex-1 rounded-lg border py-2 text-xs font-semibold transition ${
                          numQuestions === num
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/10'
                            : 'border-border bg-white text-sage hover:bg-emerald-50/10'
                        }`}
                        disabled={loading}
                      >
                        {num} Questions
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 rounded-lg bg-red-50 p-3.5 text-sm text-red-800">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <Button
                type="submit"
                disabled={loading || !topic.trim()}
                className="w-full bg-emerald-600 hover:bg-emerald-700 h-11 text-white shadow-md shadow-emerald-600/10"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating Quiz with Gemini...
                  </>
                ) : (
                  <>
                    Create AI Quiz
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </form>
          </div>
        </Card>
      ) : (
        <Card className="border-border/40 bg-white shadow-xl">
          {!quizCompleted ? (
            <div>
              {/* Quiz progress header */}
              <div className="border-b border-border bg-emerald-50/30 px-6 py-4 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                    {quiz.sdgId ? quiz.sdgId.toUpperCase() : 'ENV SCIENCE'} QUIZ
                  </span>
                  <h2 className="text-lg font-bold text-primary-dark leading-tight">{quiz.title}</h2>
                </div>
                <div className="text-sm font-semibold text-emerald-800 bg-emerald-100/60 px-3 py-1 rounded-full">
                  Question {currentQuestionIndex + 1} of {quiz.questions.length}
                </div>
              </div>

              {/* Question body */}
              <div className="p-6">
                <div className="mb-6">
                  <div className="flex items-start gap-3">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white mt-0.5">
                      Q
                    </div>
                    <p className="text-lg font-semibold text-primary-dark">
                      {quiz.questions[currentQuestionIndex].questionText}
                    </p>
                  </div>
                </div>

                {/* Options list */}
                <div className="space-y-3">
                  {quiz.questions[currentQuestionIndex].options.map((option, idx) => {
                    const isSelected = selectedOption === idx
                    const isCorrect = idx === quiz.questions[currentQuestionIndex].correctAnswerIndex

                    let optionStyle = 'border-border hover:bg-emerald-50/20'
                    if (isSelected) {
                      optionStyle = 'border-emerald-600 bg-emerald-50/50 text-emerald-950 font-medium'
                    }
                    if (isAnswerSubmitted) {
                      if (isCorrect) {
                        optionStyle = 'border-emerald-600 bg-emerald-100/60 text-emerald-950 font-semibold shadow-inner'
                      } else if (isSelected) {
                        optionStyle = 'border-red-500 bg-red-50 text-red-950 font-medium'
                      } else {
                        optionStyle = 'border-border opacity-60'
                      }
                    }

                    return (
                      <button
                        key={idx}
                        onClick={() => handleOptionSelect(idx)}
                        disabled={isAnswerSubmitted}
                        className={`w-full flex items-center justify-between text-left p-4 rounded-xl border text-sm transition focus:outline-none ${optionStyle}`}
                      >
                        <span>{option}</span>
                        {isAnswerSubmitted && isCorrect && (
                          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 ml-2" />
                        )}
                        {isAnswerSubmitted && isSelected && !isCorrect && (
                          <XCircle className="h-5 w-5 text-red-600 shrink-0 ml-2" />
                        )}
                      </button>
                    )
                  })}
                </div>

                {/* Submit / Explanation card */}
                {isAnswerSubmitted && (
                  <div className="mt-6 p-4 rounded-xl bg-sage/5 border border-border/60 animate-fadeIn">
                    <div className="flex gap-2.5 items-start">
                      <HelpCircle className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-sm font-bold text-primary-dark">AI Explanation</h4>
                        <p className="mt-1 text-sm text-sage leading-relaxed">
                          {quiz.questions[currentQuestionIndex].explanation}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Quiz Footer */}
              <div className="border-t border-border px-6 py-4 flex justify-between bg-cream/30">
                <Button
                  variant="outline"
                  onClick={() => setQuiz(null)}
                  disabled={loading}
                >
                  Cancel Quiz
                </Button>

                {!isAnswerSubmitted ? (
                  <Button
                    onClick={handleAnswerSubmit}
                    disabled={selectedOption === null}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    Check Answer
                  </Button>
                ) : (
                  <Button
                    onClick={handleNextQuestion}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    {currentQuestionIndex + 1 < quiz.questions.length ? 'Next Question' : 'Complete Quiz'}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          ) : (
            /* Quiz Completed screen */
            <div className="p-8 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-10 w-10" />
              </div>
              <h2 className="text-2xl font-bold text-primary-dark">Quiz Completed!</h2>
              <p className="mt-2 text-sage">Excellent job finishing the quiz on "{topic}"</p>
              
              <div className="mx-auto my-6 max-w-xs rounded-xl bg-emerald-50/50 border border-emerald-100 p-5">
                <span className="text-xs uppercase font-semibold text-sage">Your Score</span>
                <div className="text-4xl font-extrabold text-emerald-800 mt-1">
                  {score} / {quiz.questions.length}
                </div>
                <div className="mt-1 text-sm text-emerald-600 font-medium">
                  {Math.round((score / quiz.questions.length) * 100)}% Accuracy
                </div>
              </div>

              <div className="flex gap-3 justify-center">
                <Button variant="outline" onClick={() => setQuiz(null)}>
                  Generate New Quiz
                </Button>
                <Button onClick={() => handleGenerate()} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                  Retry Quiz
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  )
}
