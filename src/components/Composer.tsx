import { useEffect, useRef, useState } from 'react'
import { useApp } from '../context/AppContext'
import { SendIcon, StopIcon } from './icons'

export function Composer() {
  const { send, streaming, stop, settings } = useApp()
  const [text, setText] = useState('')
  const taRef = useRef<HTMLTextAreaElement>(null)
  const canSend = text.trim().length > 0 && !streaming

  useEffect(() => {
    const ta = taRef.current
    if (!ta) return
    ta.style.height = 'auto'
    ta.style.height = `${Math.min(ta.scrollHeight, 220)}px`
  }, [text])

  const submit = () => {
    if (!canSend) return
    const value = text
    setText('')
    void send(value)
  }

  return (
    <div className="shrink-0 px-3 pb-3 sm:px-6 sm:pb-4">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-end gap-2 rounded-2xl border border-edge bg-panel px-3 py-2 shadow-lg transition focus-within:border-accent">
          <textarea
            ref={taRef}
            rows={1}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                submit()
              }
            }}
            placeholder="Ask anything - your prompt goes straight to the model…"
            aria-label="Message"
            className="max-h-[220px] min-h-[38px] flex-1 resize-none bg-transparent py-2 text-[14.5px] leading-relaxed text-ink placeholder:text-faint outline-none"
          />
          {streaming ? (
            <button
              type="button"
              onClick={stop}
              aria-label="Stop generating"
              className="mb-1 flex h-9 w-9 items-center justify-center rounded-xl bg-danger/15 text-danger transition hover:bg-danger/25"
            >
              <StopIcon width={16} height={16} />
            </button>
          ) : (
            <button
              type="button"
              onClick={submit}
              disabled={!canSend}
              aria-label="Send"
              className="mb-1 flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-white transition hover:opacity-90 disabled:opacity-30"
            >
              <SendIcon width={17} height={17} />
            </button>
          )}
        </div>
        <p className="mt-1.5 hidden text-center text-[11px] text-faint sm:block">
          <span className="text-success">●</span> Stays on your device · Enter
          to send · Shift+Enter for a new line · routed to{' '}
          <span className="font-medium text-muted">{settings.model}</span>
        </p>
      </div>
    </div>
  )
}
