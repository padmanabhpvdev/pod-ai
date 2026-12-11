import { useEffect, useMemo, useRef, useState } from 'react'
import hljs from 'highlight.js/lib/common'
import { downloadText, fileBase } from '../lib/exports'
import { copyText } from '../lib/clipboard'
import { Button, inputClass } from './ui'
import { CopyIcon, DownloadIcon } from './icons'

const LANGUAGES: { id: string; label: string; ext: string }[] = [
  { id: 'javascript', label: 'JavaScript', ext: 'js' },
  { id: 'typescript', label: 'TypeScript', ext: 'ts' },
  { id: 'python', label: 'Python', ext: 'py' },
  { id: 'html', label: 'HTML', ext: 'html' },
  { id: 'css', label: 'CSS', ext: 'css' },
  { id: 'json', label: 'JSON', ext: 'json' },
  { id: 'xml', label: 'XML', ext: 'xml' },
  { id: 'sql', label: 'SQL', ext: 'sql' },
  { id: 'bash', label: 'Bash', ext: 'sh' },
  { id: 'markdown', label: 'Markdown', ext: 'md' },
  { id: 'java', label: 'Java', ext: 'java' },
  { id: 'go', label: 'Go', ext: 'go' },
  { id: 'rust', label: 'Rust', ext: 'rs' },
  { id: 'csharp', label: 'C#', ext: 'cs' },
  { id: 'php', label: 'PHP', ext: 'php' },
  { id: 'ruby', label: 'Ruby', ext: 'rb' },
  { id: 'yaml', label: 'YAML', ext: 'yaml' },
  { id: 'plaintext', label: 'Plain text', ext: 'txt' },
]

function highlight(code: string, language: string): string {
  const escape = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  if (language !== 'plaintext' && hljs.getLanguage(language)) {
    try {
      return hljs.highlight(code, { language, ignoreIllegals: true }).value
    } catch {
      return escape(code)
    }
  }
  return escape(code)
}

/**
 * Lightweight editor: a transparent textarea layered over a highlighted
 * <pre> — real syntax highlighting with zero editor dependencies.
 */
export function EditorView() {
  const [code, setCode] = useState(
    '// PodAI editor — everything here stays on your device.\nfunction greet(name) {\n  return `Hello, ${name}!`\n}\n\nconsole.log(greet("world"))\n',
  )
  const [lang, setLang] = useState('javascript')
  const [filename, setFilename] = useState('script')
  const [copied, setCopied] = useState(false)

  const taRef = useRef<HTMLTextAreaElement>(null)
  const preRef = useRef<HTMLPreElement>(null)

  const language = useMemo(
    () => LANGUAGES.find((l) => l.id === lang)?.label ?? 'Plain text',
    [lang],
  )
  const html = useMemo(() => highlight(code, lang), [code, lang])
  const lineCount = useMemo(() => code.split('\n').length, [code])

  useEffect(() => {
    const ta = taRef.current
    const pre = preRef.current
    if (!ta || !pre) return
    const sync = () => {
      pre.scrollTop = ta.scrollTop
      pre.scrollLeft = ta.scrollLeft
    }
    ta.addEventListener('scroll', sync)
    return () => ta.removeEventListener('scroll', sync)
  }, [])

  const doCopy = async () => {
    if (await copyText(code)) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1300)
    }
  }

  const doDownload = () => {
    const ext = LANGUAGES.find((l) => l.id === lang)?.ext ?? 'txt'
    downloadText(`${fileBase(filename)}.${ext}`, code, 'text/plain;charset=utf-8')
  }

  const editorFont =
    "font-mono text-[13px] leading-[1.6] p-4 whitespace-pre-wrap break-words"

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-edge bg-panel px-4 py-2.5">
        <input
          value={filename}
          onChange={(e) => setFilename(e.target.value)}
          aria-label="File name"
          className={`${inputClass} w-36 !py-1.5`}
          spellCheck={false}
        />
        <span className="text-faint">.</span>
        <select
          value={lang}
          onChange={(e) => setLang(e.target.value)}
          aria-label="Language"
          className={`${inputClass} w-40 !py-1.5`}
        >
          {LANGUAGES.map((l) => (
            <option key={l.id} value={l.id}>
              {l.label}
            </option>
          ))}
        </select>
        <div className="flex-1" />
        <span className="hidden text-[11.5px] text-faint sm:inline">
          {lineCount} lines · {code.length} chars
        </span>
        <Button variant="outline" onClick={doCopy}>
          <CopyIcon width={14} height={14} />
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <Button variant="outline" onClick={doDownload}>
          <DownloadIcon width={14} height={14} />
          Download
        </Button>
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden bg-surface">
        <pre
          ref={preRef}
          aria-hidden="true"
          className={`hljs ${editorFont} pointer-events-none absolute inset-0 m-0 overflow-auto text-ink`}
          dangerouslySetInnerHTML={{ __html: html + '\n' }}
        />
        <textarea
          ref={taRef}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          aria-label="Editor"
          className={`${editorFont} absolute inset-0 m-0 h-full w-full resize-none overflow-auto border-0 bg-transparent text-transparent caret-[var(--c-accent)] outline-none`}
        />
      </div>

      <div className="shrink-0 border-t border-edge bg-panel px-4 py-1.5 text-[11.5px] text-faint">
        Syntax highlighting for <span className="text-muted">{language}</span> ·
        download as{' '}
        <span className="text-muted">
          .{LANGUAGES.find((l) => l.id === lang)?.ext}
        </span>{' '}
        · nothing is uploaded anywhere
      </div>
    </div>
  )
}
