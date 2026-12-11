import { saveAs } from 'file-saver'
import * as XLSX from 'xlsx'
import type { Row, SlideDeck } from '../types'

export function downloadText(
  filename: string,
  content: string,
  mime = 'text/plain;charset=utf-8',
): void {
  saveAs(new Blob([content], { type: mime }), filename)
}

export function rowsToCsv(rows: Row[]): string {
  const sheet = XLSX.utils.json_to_sheet(rows)
  return XLSX.utils.sheet_to_csv(sheet)
}

export function rowsToXlsx(rows: Row[], filename: string, sheetName = 'Data'): void {
  const sheet = XLSX.utils.json_to_sheet(rows)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, sheet, sheetName.slice(0, 31))
  const out = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' })
  saveAs(
    new Blob([out], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    filename,
  )
}

function xmlEscape(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export function rowsToXml(rows: Row[], rootName = 'rows'): string {
  const cols = rows.length > 0 ? Object.keys(rows[0]) : []
  const body = rows
    .map((row) => {
      const inner = cols
        .map((c) => `<${c}>${xmlEscape(row[c] ?? '')}</${c}>`)
        .join('')
      return `<row>${inner}</row>`
    })
    .join('\n  ')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<${rootName}>\n  ${body}\n</${rootName}>`
}

export function rowsToMarkdown(rows: Row[]): string {
  if (rows.length === 0) return ''
  const cols = Object.keys(rows[0])
  const head = `| ${cols.join(' | ')} |`
  const sep = `| ${cols.map(() => '---').join(' | ')} |`
  const body = rows
    .map((r) => `| ${cols.map((c) => String(r[c] ?? '')).join(' | ')} |`)
    .join('\n')
  return `${head}\n${sep}\n${body}`
}

export function deckToMarkdown(deck: SlideDeck): string {
  const lines = [`# ${deck.title}`]
  if (deck.subtitle) lines.push(`\n*${deck.subtitle}*`)
  for (const [i, slide] of deck.slides.entries()) {
    lines.push('', `---`, '', `## ${i + 1}. ${slide.title}`, '')
    for (const bullet of slide.bullets) lines.push(`- ${bullet}`)
    if (slide.notes) lines.push('', `> ${slide.notes}`)
  }
  return lines.join('\n')
}

export function prettyJson(value: unknown): string {
  return JSON.stringify(value, null, 2)
}

export function fileBase(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return slug || 'podai-export'
}
