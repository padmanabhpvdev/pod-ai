import hljs from 'highlight.js/lib/common'
import { Marked } from 'marked'

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function safeUrl(href: string): string {
  const trimmed = href.trim()
  if (/^(https?:|mailto:|#|\/|\.\/|\.\.\/)/i.test(trimmed)) return trimmed
  return '#'
}

const marked = new Marked({ gfm: true, breaks: true })

marked.use({
  renderer: {
    // Raw HTML from models is shown as text, never executed (XSS-safe).
    html({ text }) {
      return escapeHtml(text)
    },
    code({ text, lang }) {
      const language = (lang ?? '').split(/\s+/)[0].toLowerCase()
      let body: string
      let cls = 'hljs'
      if (
        language &&
        !skipHighlight &&
        hljs.getLanguage(language)
      ) {
        body = hljs.highlight(text, { language, ignoreIllegals: true }).value
        cls += ` language-${language}`
      } else {
        body = escapeHtml(text)
      }
      const label = escapeHtml(language || 'text')
      return (
        `<div class="code-block">` +
        `<div class="code-head"><span>${label}</span>` +
        `<button type="button" class="copy-code" data-copy-code>Copy</button></div>` +
        `<pre class="${cls}"><code class="${cls}">${body}</code></pre>` +
        `</div>`
      )
    },
    link({ href, title, tokens }) {
      const url = escapeHtml(safeUrl(href))
      const inner = this.parser.parseInline(tokens)
      const t = title ? ` title="${escapeHtml(title)}"` : ''
      return `<a href="${url}"${t} target="_blank" rel="noreferrer noopener">${inner}</a>`
    },
    codespan({ text }) {
      return `<code>${escapeHtml(text)}</code>`
    },
  },
})

let skipHighlight = false

export function renderMarkdown(
  source: string,
  opts: { skipHighlight?: boolean } = {},
): string {
  skipHighlight = Boolean(opts.skipHighlight)
  try {
    return marked.parse(source) as string
  } catch {
    return escapeHtml(source)
  } finally {
    skipHighlight = false
  }
}
