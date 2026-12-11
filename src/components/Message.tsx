import { useMemo, useState } from 'react'
import type { ChatMessage } from '../types'
import { renderMarkdown } from '../lib/markdown'
import { copyText } from '../lib/clipboard'
import { getProvider } from '../lib/models'
import {
  CopyIcon,
  LogoMark,
  RefreshIcon,
  SparkIcon,
  SpeakerIcon,
  StopIcon,
} from './icons'
import { pauseSpeech, resumeSpeech, speak, stopSpeech } from '../lib/speech'

function stripForSpeech(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' Code block omitted. ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/[*_~>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function Message({
  message,
  isLast,
  streaming,
  onRegenerate,
}: {
  message: ChatMessage
  isLast: boolean
  streaming: boolean
  onRegenerate: () => void
}) {
  const [copied, setCopied] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [paused, setPaused] = useState(false)
  // While this message is still streaming, render markdown without syntax
  // highlighting (cheap); re-render fully highlighted once streaming ends.
  const isStreamingThis = streaming && !message.error
  const html = useMemo(
    () => renderMarkdown(message.content, { skipHighlight: isStreamingThis }),
    [message.content, isStreamingThis],
  )

  if (message.role === 'user') {
    return (
      <div className="animate-in flex justify-end px-1 py-2.5">
        <div className="max-w-[85%] rounded-2xl rounded-br-md bg-accent-soft px-4 py-2.5 text-[14.5px] leading-relaxed text-ink whitespace-pre-wrap">
          {message.content}
        </div>
      </div>
    )
  }

  const provider = message.provider ? getProvider(message.provider) : null
  const showTyping = streaming && !message.content && !message.error

  const toggleSpeak = () => {
    if (speaking) {
      stopSpeech()
      setSpeaking(false)
      setPaused(false)
      return
    }
    const ok = speak(stripForSpeech(message.content), {
      onEnd: () => {
        setSpeaking(false)
        setPaused(false)
      },
      onError: () => {
        setSpeaking(false)
        setPaused(false)
      },
    })
    setSpeaking(ok)
    setPaused(false)
  }

  const copyAll = async () => {
    const ok = await copyText(message.content)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1400)
    }
  }

  return (
    <div className="animate-in group flex gap-3 px-1 py-3">
      <div className="mt-0.5 shrink-0">
        <SparkIcon />
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center gap-2 text-[11.5px] text-faint">
          <span className="font-audiowide text-muted">PodAI</span>
          {provider && message.model && (
            <span
              className="rounded-full border border-edge px-1.5 py-px"
              style={{ color: provider.color }}
            >
              {message.model}
            </span>
          )}
          {message.error && (
            <span className="rounded-full bg-danger/15 px-1.5 py-px text-danger">
              error
            </span>
          )}
        </div>

        {showTyping ? (
          <div className="flex items-center gap-1.5 py-2" aria-label="Thinking">
            <span className="streaming-dot h-1.5 w-1.5 rounded-full bg-accent" />
            <span className="streaming-dot h-1.5 w-1.5 rounded-full bg-accent" />
            <span className="streaming-dot h-1.5 w-1.5 rounded-full bg-accent" />
          </div>
        ) : (
          <div
            className={`md text-[14.5px] leading-relaxed ${
              message.error ? 'text-danger' : 'text-ink'
            }`}
            onClick={(e) => {
              const btn = (e.target as HTMLElement).closest<HTMLElement>(
                '[data-copy-code]',
              )
              if (!btn) return
              const code = btn
                .closest('.code-block')
                ?.querySelector('code')
                ?.textContent
              if (code) {
                void copyText(code)
                btn.textContent = 'Copied!'
                setTimeout(() => {
                  btn.textContent = 'Copy'
                }, 1200)
              }
            }}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        )}

        {!showTyping && message.content && (
          <div className="mt-2 flex items-center gap-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
            <button
              type="button"
              onClick={copyAll}
              className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[11.5px] text-faint transition hover:bg-raised hover:text-ink"
            >
              <CopyIcon width={13} height={13} />
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={toggleSpeak}
              title={speaking ? 'Stop reading' : 'Read aloud'}
              className={`flex items-center gap-1 rounded-md px-1.5 py-1 text-[11.5px] transition hover:bg-raised hover:text-ink ${
                speaking ? 'text-accent' : 'text-faint'
              }`}
            >
              {speaking ? (
                <>
                  <StopIcon width={12} height={12} /> Stop
                </>
              ) : (
                <>
                  <SpeakerIcon width={13} height={13} /> Read aloud
                </>
              )}
            </button>
            {speaking && (
              <button
                type="button"
                onClick={() => {
                  if (paused) {
                    resumeSpeech()
                    setPaused(false)
                  } else {
                    pauseSpeech()
                    setPaused(true)
                  }
                }}
                className="rounded-md px-1.5 py-1 text-[11.5px] text-faint transition hover:bg-raised hover:text-ink"
              >
                {paused ? 'Resume' : 'Pause'}
              </button>
            )}
            {isLast && !streaming && (
              <button
                type="button"
                onClick={onRegenerate}
                className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[11.5px] text-faint transition hover:bg-raised hover:text-ink"
              >
                <RefreshIcon width={13} height={13} /> Regenerate
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
