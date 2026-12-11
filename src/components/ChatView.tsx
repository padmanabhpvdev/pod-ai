import { useEffect, useMemo, useRef } from 'react'
import { useApp } from '../context/AppContext'
import { Composer } from './Composer'
import { Message } from './Message'
import { SparkIcon } from './icons'

const SUGGESTIONS = [
  {
    title: 'Write code',
    text: 'Write a Python script that renames all files in a folder to lowercase, with error handling.',
  },
  {
    title: 'Build a spreadsheet',
    text: 'Create a monthly budget spreadsheet for a 3-person startup with categories and totals.',
  },
  {
    title: 'Make a quiz',
    text: 'Create a 10-question multiple-choice quiz about the solar system with explanations.',
  },
  {
    title: 'Draft slides',
    text: 'Outline a 8-slide pitch deck for a privacy-focused note-taking app.',
  },
]

export function ChatView() {
  const { activeSession, streaming, send, regenerate } = useApp()
  const bottomRef = useRef<HTMLDivElement>(null)
  const messages = useMemo(() => activeSession?.messages ?? [], [activeSession])
  const stickToBottom = useRef(true)

  useEffect(() => {
    if (stickToBottom.current) {
      // Instant scroll — smooth scrolling per token backlogs rendering.
      bottomRef.current?.scrollIntoView({ block: 'end' })
    }
  }, [messages])

  const lastAssistantIndex = (() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'assistant') return i
    }
    return -1
  })()

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        className="min-h-0 flex-1 overflow-y-auto"
        onScroll={(e) => {
          const el = e.currentTarget
          stickToBottom.current =
            el.scrollHeight - el.scrollTop - el.clientHeight < 80
        }}
      >
        <div className="mx-auto max-w-3xl px-4 py-4 sm:px-6">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-2 py-10 text-center sm:py-16">
              <div className="mb-4 rounded-2xl bg-accent-soft p-3">
                <SparkIcon width={26} height={26} className="text-accent" />
              </div>
              <h1 className="text-[24px] font-audiowide font-semibold tracking-tight text-ink sm:text-[28px]">
                podAI.
              </h1>
              <p className="mt-2 max-w-md text-[13.5px] leading-relaxed text-muted">
                <span className='text-accent'>P</span>rivacy-first <span className='text-accent'>O</span>n-device <span className='text-accent'>D</span>ecentralized <span className='text-accent'>AI</span> assistant
              </p>
              <div className="mt-7 grid w-full gap-2.5 sm:grid-cols-2">
                {SUGGESTIONS.map((s, i) => (
                  <button
                    key={s.title}
                    type="button"
                    onClick={() => void send(s.text)}
                    className={`group rounded-xl border border-edge bg-panel p-3.5 text-left transition hover:border-accent hover:bg-raised ${
                      i >= 2 ? 'hidden sm:block' : ''
                    }`}
                  >
                    <span className="block text-[13px] font-medium text-ink">
                      {s.title}
                    </span>
                    <span className="mt-1 block text-[12px] leading-snug text-muted">
                      {s.text}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map((m, i) => (
                <Message
                  key={m.id}
                  message={m}
                  isLast={i === lastAssistantIndex}
                  streaming={streaming && i === messages.length - 1}
                  onRegenerate={() => void regenerate()}
                />
              ))}
              <div ref={bottomRef} className="h-2" />
            </>
          )}
        </div>
      </div>
      <Composer />
    </div>
  )
}
