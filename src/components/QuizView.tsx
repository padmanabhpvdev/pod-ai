import { useState } from 'react'
import { useApp } from '../context/AppContext'
import { extractJson, generateText } from '../lib/api'
import type { QuizQuestion } from '../types'
import { Button, Field, inputClass } from './ui'
import { QuizIcon, RefreshIcon, SparkIcon } from './icons'

type Phase = 'setup' | 'loading' | 'playing' | 'done'

const TOPICS = [
  'World capitals',
  'JavaScript basics',
  'Human anatomy',
  'Indian history',
  'Space & astronomy',
  'Machine learning fundamentals',
]

function validate(raw: unknown): QuizQuestion[] | null {
  if (!Array.isArray(raw)) return null
  const out: QuizQuestion[] = []
  for (const item of raw) {
    const q = item as Partial<QuizQuestion>
    if (
      !q ||
      typeof q.question !== 'string' ||
      !Array.isArray(q.options) ||
      q.options.length < 2 ||
      q.options.length > 6 ||
      typeof q.answer !== 'number' ||
      q.answer < 0 ||
      q.answer >= q.options.length
    ) {
      continue
    }
    out.push({
      question: q.question,
      options: q.options.map(String),
      answer: q.answer,
      explanation: typeof q.explanation === 'string' ? q.explanation : undefined,
    })
  }
  return out.length >= 3 ? out : null
}

export function QuizView() {
  const { settings } = useApp()
  const [topic, setTopic] = useState('')
  const [count, setCount] = useState(8)
  const [difficulty, setDifficulty] = useState('medium')
  const [phase, setPhase] = useState<Phase>('setup')
  const [error, setError] = useState('')
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [progress, setProgress] = useState('')

  const start = async () => {
    if (!topic.trim() || phase === 'loading') return
    setPhase('loading')
    setError('')
    setProgress('Writing questions…')

    const { text, error: err } = await generateText({
      provider: settings.provider,
      model: settings.model,
      settings,
      messages: [
        {
          role: 'system',
          content:
            'You are a quiz engine. You output pure, valid JSON only — no markdown fences, no commentary.',
        },
        {
          role: 'user',
          content: `Create a multiple-choice quiz about: ${topic.trim()}
- Exactly ${count} questions
- Difficulty: ${difficulty}
- Exactly 4 answer options per question
- Exactly one correct answer (index of the correct option)
- Short, clear explanations for why the answer is correct

Respond with ONLY a JSON array:
[{"question":"...","options":["...","...","...","..."],"answer":0,"explanation":"..."}]`,
        },
      ],
      onToken: (t) => setProgress(`Writing… ${t.length} chars`),
    })

    if (err) {
      setError(err)
      setPhase('setup')
      setProgress('')
      return
    }

    const parsed = validate(extractJson<unknown>(text))
    if (!parsed) {
      setError('Could not build a valid quiz from that topic — try again.')
      setPhase('setup')
      setProgress('')
      return
    }
    setQuestions(parsed)
    setIndex(0)
    setPicked(null)
    setScore(0)
    setPhase('playing')
    setProgress('')
  }

  const pick = (i: number) => {
    if (picked !== null) return
    setPicked(i)
    if (i === questions[index].answer) setScore((s) => s + 1)
  }

  const next = () => {
    if (index + 1 >= questions.length) {
      setPhase('done')
    } else {
      setIndex((i) => i + 1)
      setPicked(null)
    }
  }

  const restart = () => {
    setPhase('setup')
    setQuestions([])
    setTopic('')
    setError('')
  }

  const q = questions[index]

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
        <div className="mb-5 flex items-start gap-3">
          <div className="rounded-xl bg-accent-soft p-2.5">
            <QuizIcon width={22} height={22} className="text-accent" />
          </div>
          <div>
            <h1 className="text-[20px] font-semibold tracking-tight text-ink">
              Quiz Mode
            </h1>
            <p className="text-[13px] text-muted">
              Turn any topic or dataset into an instant multiple-choice quiz.
            </p>
          </div>
        </div>

        {phase === 'setup' || phase === 'loading' ? (
          <div className="rounded-2xl border border-edge bg-panel p-4">
            <Field label="Topic or dataset">
              <textarea
                rows={3}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Photosynthesis, or paste your study notes here…"
                className={`${inputClass} resize-none`}
              />
            </Field>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {TOPICS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTopic(t)}
                  className="rounded-full border border-edge px-2.5 py-1 text-[11.5px] text-muted transition hover:border-accent hover:text-ink"
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <Field label="Questions">
                <select
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                  className={inputClass}
                >
                  {[5, 8, 10, 15, 20, 25, 30, 35, 40, 45, 50].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Difficulty">
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className={inputClass}
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </Field>
            </div>

            <div className="mt-4 flex items-center gap-3">
              <Button
                onClick={() => void start()}
                disabled={phase === 'loading' || !topic.trim()}
              >
                <SparkIcon width={15} height={15} />
                {phase === 'loading' ? 'Building…' : 'Start quiz'}
              </Button>
              {phase === 'loading' && (
                <span className="text-[12px] text-faint">{progress}</span>
              )}
            </div>

            {error && (
              <p className="mt-3 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-[12.5px] text-danger">
                {error}
              </p>
            )}
          </div>
        ) : null}

        {phase === 'playing' && q && (
          <div className="animate-in rounded-2xl border border-edge bg-panel p-5">
            <div className="mb-4 flex items-center gap-3">
              <span className="text-[12.5px] font-medium text-muted">
                {index + 1} / {questions.length}
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-raised">
                <div
                  className="h-full rounded-full bg-accent transition-all duration-300"
                  style={{
                    width: `${((index + (picked !== null ? 1 : 0)) / questions.length) * 100}%`,
                  }}
                />
              </div>
              <span className="text-[12.5px] font-medium text-success">
                {score} ✓
              </span>
            </div>

            <h2 className="mb-4 text-[16px] font-semibold leading-snug text-ink">
              {q.question}
            </h2>

            <div className="space-y-2">
              {q.options.map((opt, i) => {
                const isAnswer = i === q.answer
                const isPicked = picked === i
                const revealed = picked !== null
                let cls = 'border-edge text-ink hover:border-accent hover:bg-raised'
                if (revealed && isAnswer)
                  cls = 'border-success/60 bg-success/10 text-ink'
                else if (revealed && isPicked)
                  cls = 'border-danger/60 bg-danger/10 text-ink'
                else if (revealed) cls = 'border-edge text-faint'
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => pick(i)}
                    disabled={revealed}
                    className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left text-[14px] transition ${cls}`}
                  >
                    <span className="mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-[11px] font-semibold opacity-70">
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span className="flex-1">{opt}</span>
                    {revealed && isAnswer && (
                      <span className="text-success">✓</span>
                    )}
                    {revealed && isPicked && !isAnswer && (
                      <span className="text-danger">✗</span>
                    )}
                  </button>
                )
              })}
            </div>

            {picked !== null && (
              <div className="animate-in mt-4 flex flex-wrap items-start gap-3">
                <div className="flex-1 rounded-lg bg-raised px-3 py-2 text-[12.5px] leading-relaxed text-muted">
                  {picked === q.answer ? (
                    <span className="font-medium text-success">Correct! </span>
                  ) : (
                    <span className="font-medium text-danger">Not quite. </span>
                  )}
                  {q.explanation ?? 'No explanation for this one.'}
                </div>
                <Button onClick={next}>
                  {index + 1 >= questions.length ? 'See results' : 'Next →'}
                </Button>
              </div>
            )}
          </div>
        )}

        {phase === 'done' && (
          <div className="animate-in rounded-2xl border border-edge bg-panel p-6 text-center">
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-accent-soft text-[24px] font-bold text-accent">
              {Math.round((score / questions.length) * 100)}%
            </div>
            <h2 className="text-[18px] font-semibold text-ink">
              {score} of {questions.length} correct
            </h2>
            <p className="mt-1 text-[13px] text-muted">
              {score === questions.length
                ? 'Perfect score — മികച്ചത്!'
                : score / questions.length >= 0.7
                  ? 'Nice work!'
                  : 'Keep practicing — try again.'}
            </p>

            <div className="mx-auto mt-5 max-w-xl space-y-2 text-left">
              {questions.map((qq, i) => (
                <div
                  key={i}
                  className="rounded-lg border border-edge bg-surface px-3 py-2 text-[12.5px]"
                >
                  <span className="text-ink">{i + 1}. {qq.question}</span>
                  <span className="ml-1 text-success">
                    ✓ {qq.options[qq.answer]}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-5 flex justify-center gap-2">
              <Button onClick={restart}>
                <RefreshIcon width={14} height={14} />
                New quiz
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
