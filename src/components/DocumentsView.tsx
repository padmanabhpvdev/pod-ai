import { useState } from 'react'
import { useApp } from '../context/AppContext'
import { extractJson, generateText } from '../lib/api'
import {
  deckToMarkdown,
  downloadText,
  fileBase,
  prettyJson,
  rowsToCsv,
  rowsToMarkdown,
  rowsToXml,
  rowsToXlsx,
} from '../lib/exports'
import type { Row, SlideDeck } from '../types'
import { Button, Field, inputClass } from './ui'
import { copyText } from '../lib/clipboard'
import { CopyIcon, DownloadIcon, SparkIcon, TableIcon } from './icons'

type FormatId = 'xlsx' | 'csv' | 'markdown' | 'json' | 'xml' | 'slides-md' | 'slides-json'

const FORMATS: {
  id: FormatId
  label: string
  kind: 'table' | 'deck'
  hint: string
}[] = [
  { id: 'xlsx', label: 'Excel (.xlsx)', kind: 'table', hint: 'Spreadsheet workbook, opens in Excel / Sheets' },
  { id: 'csv', label: 'CSV', kind: 'table', hint: 'Comma-separated, universal import' },
  { id: 'markdown', label: 'Markdown table', kind: 'table', hint: 'For docs, READMEs, Notion' },
  { id: 'json', label: 'JSON', kind: 'table', hint: 'Structured array of records' },
  { id: 'xml', label: 'XML', kind: 'table', hint: 'Tagged records for systems that need XML' },
  { id: 'slides-md', label: 'PowerPoint outline (.md)', kind: 'deck', hint: 'Slide-by-slide outline ready for PPT' },
  { id: 'slides-json', label: 'PPTX schema (.json)', kind: 'deck', hint: 'Structured deck schema for importers' },
]

const EXAMPLES = [
  'A 12-month sales forecast for a coffee shop',
  'Employee onboarding checklist for a remote startup',
  'Comparative feature matrix of 5 note-taking apps',
  'Meal plan for one week with calories and cost',
]

export function DocumentsView() {
  const { settings } = useApp()
  const [brief, setBrief] = useState('')
  const [format, setFormat] = useState<FormatId>('xlsx')
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [rows, setRows] = useState<Row[] | null>(null)
  const [deck, setDeck] = useState<SlideDeck | null>(null)
  const [copied, setCopied] = useState(false)

  const spec = FORMATS.find((f) => f.id === format)!
  const isDeck = spec.kind === 'deck'

  const generate = async () => {
    if (!brief.trim() || loading) return
    setLoading(true)
    setError('')
    setRows(null)
    setDeck(null)
    setProgress('Thinking…')

    const schema = isDeck
      ? `Respond with ONLY a JSON object (no markdown fences, no commentary) in exactly this shape:
{"title": "Deck title", "subtitle": "Optional subtitle", "slides": [{"title": "Slide title", "bullets": ["point one", "point two"], "notes": "optional speaker notes"}]}
Create 6-10 slides with concise, punchy bullets.`
      : `Respond with ONLY a JSON array of objects (no markdown fences, no commentary). Every object must have the SAME keys — these become spreadsheet columns. Use 8-20 rows of realistic, concrete data. Values must be strings or numbers.`

    const { text, error: err } = await generateText({
      provider: settings.provider,
      model: settings.model,
      settings,
      messages: [
        {
          role: 'system',
          content:
            'You are a structured-data generator. You output pure, valid JSON only — never markdown, never explanations.',
        },
        {
          role: 'user',
          content: `Create ${isDeck ? 'a presentation outline' : 'a dataset'} about: ${brief.trim()}\n\nFormat requested: ${spec.label}.\n\n${schema}`,
        },
      ],
      onToken: (t) => setProgress(`Generating… ${t.length} chars`),
    })

    if (err) {
      setError(err)
      setLoading(false)
      return
    }

    if (isDeck) {
      const parsed = extractJson<SlideDeck>(text)
      if (!parsed || !Array.isArray(parsed.slides) || parsed.slides.length === 0) {
        setError(
          'The model did not return a valid slide deck. Try rephrasing your brief.',
        )
      } else {
        setDeck({
          title: parsed.title || brief.slice(0, 60),
          subtitle: parsed.subtitle,
          slides: parsed.slides.map((s) => ({
            title: s.title || 'Untitled slide',
            bullets: Array.isArray(s.bullets) ? s.bullets : [],
            notes: s.notes,
          })),
        })
      }
    } else {
      const parsed = extractJson<Row[]>(text)
      if (!Array.isArray(parsed) || parsed.length === 0) {
        setError('The model did not return a valid table. Try again.')
      } else {
        setRows(
          parsed
            .filter((r) => r && typeof r === 'object')
            .map((r) => {
              const clean: Row = {}
              for (const [k, v] of Object.entries(r)) {
                clean[k] =
                  typeof v === 'object' && v !== null
                    ? JSON.stringify(v)
                    : (v as Row[string])
              }
              return clean
            }),
        )
      }
    }
    setLoading(false)
    setProgress('')
  }

  const base = fileBase(isDeck ? deck?.title ?? brief : brief)

  const download = () => {
    if (isDeck && deck) {
      if (format === 'slides-md') {
        downloadText(`${base}.md`, deckToMarkdown(deck), 'text/markdown;charset=utf-8')
      } else {
        downloadText(`${base}.deck.json`, prettyJson(deck), 'application/json')
      }
      return
    }
    if (!rows) return
    switch (format) {
      case 'xlsx':
        rowsToXlsx(rows, `${base}.xlsx`)
        break
      case 'csv':
        downloadText(`${base}.csv`, rowsToCsv(rows), 'text/csv;charset=utf-8')
        break
      case 'markdown':
        downloadText(`${base}.md`, rowsToMarkdown(rows), 'text/markdown;charset=utf-8')
        break
      case 'json':
        downloadText(`${base}.json`, prettyJson(rows), 'application/json')
        break
      case 'xml':
        downloadText(`${base}.xml`, rowsToXml(rows), 'application/xml;charset=utf-8')
        break
      default:
        break
    }
  }

  const copyResult = async () => {
    const payload = isDeck && deck
      ? format === 'slides-md'
        ? deckToMarkdown(deck)
        : prettyJson(deck)
      : rows
        ? format === 'csv'
          ? rowsToCsv(rows)
          : format === 'markdown'
            ? rowsToMarkdown(rows)
            : format === 'xml'
              ? rowsToXml(rows)
              : prettyJson(rows)
        : ''
    if (payload && (await copyText(payload))) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1300)
    }
  }

  const hasResult = Boolean(deck ?? rows)

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
        <div className="mb-5 flex items-start gap-3">
          <div className="rounded-xl bg-accent-soft p-2.5">
            <TableIcon width={22} height={22} className="text-accent" />
          </div>
          <div>
            <h1 className="text-[20px] font-semibold tracking-tight text-ink">
              Data & Slides
            </h1>
            <p className="text-[13px] text-muted">
              Generate spreadsheets, structured files and presentation outlines
              — processed entirely in your browser.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-edge bg-panel p-4">
          <Field label="What should we create?">
            <textarea
              rows={3}
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder="e.g. A weekly training schedule for a beginner 5K runner"
              className={`${inputClass} resize-none`}
            />
          </Field>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setBrief(ex)}
                className="rounded-full border border-edge px-2.5 py-1 text-[11.5px] text-muted transition hover:border-accent hover:text-ink"
              >
                {ex}
              </button>
            ))}
          </div>

          <div className="mt-4">
            <span className="mb-1.5 block text-[12.5px] font-medium text-ink">
              Output format
            </span>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {FORMATS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  title={f.hint}
                  onClick={() => {
                    setFormat(f.id)
                    setRows(null)
                    setDeck(null)
                  }}
                  className={`rounded-lg border px-2.5 py-2 text-left text-[12.5px] transition ${
                    format === f.id
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-edge text-muted hover:bg-raised'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <Button onClick={() => void generate()} disabled={loading || !brief.trim()}>
              <SparkIcon width={15} height={15} />
              {loading ? 'Generating…' : 'Generate'}
            </Button>
            {loading && (
              <span className="text-[12px] text-faint">{progress}</span>
            )}
            {!loading && (
              <span className="text-[11.5px] text-faint">
                via {settings.model}
              </span>
            )}
          </div>

          {error && (
            <p className="mt-3 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-[12.5px] text-danger">
              {error}
            </p>
          )}
        </div>

        {hasResult && (
          <div className="animate-in mt-5 rounded-2xl border border-edge bg-panel">
            <div className="flex flex-wrap items-center gap-2 border-b border-edge px-4 py-2.5">
              <span className="text-[13px] font-medium text-ink">
                {isDeck
                  ? `${deck!.slides.length} slides`
                  : `${rows!.length} rows × ${Object.keys(rows![0]).length} columns`}
              </span>
              <div className="flex-1" />
              <Button variant="outline" onClick={copyResult}>
                <CopyIcon width={14} height={14} />
                {copied ? 'Copied' : 'Copy'}
              </Button>
              <Button onClick={download}>
                <DownloadIcon width={14} height={14} />
                Download {spec.label.split(' ')[0]}
              </Button>
            </div>

            <div className="max-h-[26rem] overflow-auto p-4">
              {isDeck && deck ? (
                <div className="space-y-3">
                  <div className="text-center">
                    <div className="text-[15px] font-semibold text-ink">
                      {deck.title}
                    </div>
                    {deck.subtitle && (
                      <div className="text-[12.5px] text-muted">
                        {deck.subtitle}
                      </div>
                    )}
                  </div>
                  {deck.slides.map((s, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-edge bg-surface p-3.5"
                    >
                      <div className="mb-1.5 flex items-baseline gap-2">
                        <span className="text-[11px] font-medium text-faint">
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <span className="text-[13.5px] font-semibold text-ink">
                          {s.title}
                        </span>
                      </div>
                      <ul className="ml-6 list-disc space-y-0.5 text-[12.5px] text-muted">
                        {s.bullets.map((b, j) => (
                          <li key={j}>{b}</li>
                        ))}
                      </ul>
                      {s.notes && (
                        <p className="mt-2 border-t border-edge pt-1.5 text-[11.5px] italic text-faint">
                          🎤 {s.notes}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                rows && (
                  <table className="w-full border-collapse text-[12.5px]">
                    <thead>
                      <tr>
                        {Object.keys(rows[0]).map((col) => (
                          <th
                            key={col}
                            className="sticky top-0 border-b border-edge bg-panel px-2.5 py-1.5 text-left font-semibold text-ink"
                          >
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row, i) => (
                        <tr key={i} className="border-b border-edge/60">
                          {Object.keys(rows[0]).map((col) => (
                            <td
                              key={col}
                              className="px-2.5 py-1.5 text-muted"
                            >
                              {row[col] === null || row[col] === undefined
                                ? '—'
                                : String(row[col])}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
