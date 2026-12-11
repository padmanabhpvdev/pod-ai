import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type {
  ApiMessage,
  ChatMessage,
  Mode,
  ProviderId,
  Session,
  Settings,
} from '../types'
import { streamChat, trimHistory } from '../lib/api'
import { ACCENT_IDS, DEFAULT_ACCENT } from '../lib/accents'
import {
  clearAllData,
  loadSessions,
  loadSettings,
  newId,
  saveSessions,
  saveSettings,
  titleFrom,
} from '../lib/storage'

const SYSTEM_PROMPT =
  'You are PodAI, a concise and capable assistant running entirely inside the user\'s browser. ' +
  'Be direct and helpful. Use Markdown formatting when it improves clarity, and fence code blocks with the correct language tag. ' +
  'The user values privacy: never ask for or request personal data.'

interface AppContextValue {
  settings: Settings
  updateSettings: (patch: Partial<Settings>) => void
  mode: Mode
  setMode: (mode: Mode) => void
  sessions: Session[]
  activeId: string | null
  activeSession: Session | null
  streaming: boolean
  selectSession: (id: string) => void
  startNewChat: () => void
  deleteSession: (id: string) => void
  send: (text: string) => Promise<void>
  regenerate: () => Promise<void>
  stop: () => void
  wipeData: () => void
  lastAssistantText: string
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => loadSettings())
  const [sessions, setSessions] = useState<Session[]>(() => loadSessions())
  const [activeId, setActiveId] = useState<string | null>(null)
  const [mode, setMode] = useState<Mode>('chat')
  const [streaming, setStreaming] = useState(false)

  const abortRef = useRef<AbortController | null>(null)
  const streamingRef = useRef(false)
  const settingsRef = useRef(settings)

  // Persist (debounced — streaming updates state on every token)
  useEffect(() => {
    const t = setTimeout(() => saveSettings(settings), 250)
    return () => clearTimeout(t)
  }, [settings])
  useEffect(() => {
    // Re-writes all sessions to localStorage; slower while streaming.
    const t = setTimeout(
      () => saveSessions(sessions),
      streamingRef.current ? 500 : 300,
    )
    return () => clearTimeout(t)
  }, [sessions])
  useEffect(() => {
    settingsRef.current = settings
  }, [settings])

  // Apply theme
  useEffect(() => {
    document.documentElement.classList.toggle(
      'dark',
      settings.theme === 'dark',
    )
  }, [settings.theme])

  // Apply accent color scheme
  useEffect(() => {
    const el = document.documentElement
    for (const id of ACCENT_IDS) el.classList.remove(`accent-${id}`)
    el.classList.add(`accent-${settings.accent ?? DEFAULT_ACCENT}`)
  }, [settings.accent])

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...patch }))
  }, [])

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeId) ?? null,
    [sessions, activeId],
  )

  const startNewChat = useCallback(() => {
    setActiveId(null)
    setMode('chat')
  }, [])

  const selectSession = useCallback((id: string) => {
    setActiveId(id)
    setMode('chat')
  }, [])

  const deleteSession = useCallback(
    (id: string) => {
      setSessions((prev) => prev.filter((s) => s.id !== id))
      setActiveId((prev) => (prev === id ? null : prev))
    },
    [],
  )

  const patchSession = useCallback(
    (id: string, fn: (session: Session) => Session) => {
      setSessions((prev) => prev.map((s) => (s.id === id ? fn(s) : s)))
    },
    [],
  )

  const stop = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    streamingRef.current = false
    setStreaming(false)
  }, [])

  const runStream = useCallback(
    async (
      sessionId: string,
      history: ApiMessage[],
      provider: ProviderId,
      model: string,
      assistantId: string,
    ) => {
      const controller = new AbortController()
      abortRef.current = controller
      streamingRef.current = true
      setStreaming(true)

      let acc = ''
      let failed = false
      let flushTimer: ReturnType<typeof setTimeout> | null = null

      // Throttle per-token state updates (~50 ms): re-rendering + markdown
      // re-parsing + syntax highlighting per token would make replies slow.
      const FLUSH_MS = 50
      const flushAcc = () => {
        patchSession(sessionId, (s) => ({
          ...s,
          updatedAt: Date.now(),
          messages: s.messages.map((m) =>
            m.id === assistantId ? { ...m, content: acc } : m,
          ),
        }))
      }
      const cancelFlush = () => {
        if (flushTimer) {
          clearTimeout(flushTimer)
          flushTimer = null
        }
      }
      const scheduleFlush = () => {
        if (flushTimer) return
        flushTimer = setTimeout(() => {
          flushTimer = null
          flushAcc()
        }, FLUSH_MS)
      }

      await streamChat({
        provider,
        model,
        messages: history,
        settings: settingsRef.current,
        signal: controller.signal,
        handlers: {
          onToken: (token) => {
            acc += token
            scheduleFlush()
          },
          onError: (error) => {
            failed = true
            cancelFlush()
            patchSession(sessionId, (s) => ({
              ...s,
              messages: s.messages.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      content: acc
                        ? `${acc}\n\n---\n⚠️ ${error}`
                        : `⚠️ ${error}`,
                      error: true,
                    }
                  : m,
              ),
            }))
          },
        },
      })

      cancelFlush()

      if (!failed && acc) {
        flushAcc()
      } else if (!failed && !acc) {
        patchSession(sessionId, (s) => ({
          ...s,
          messages: s.messages.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: '⚠️ The model returned an empty response. Try again.',
                  error: true,
                }
              : m,
          ),
        }))
      }

      streamingRef.current = false
      abortRef.current = null
      setStreaming(false)
    },
    [patchSession],
  )

  const send = useCallback(
    async (text: string) => {
      const trimmed = text.trim()
      if (!trimmed || streamingRef.current) return

      const now = Date.now()
      const provider = settingsRef.current.provider
      const model = settingsRef.current.model

      const userMsg: ChatMessage = {
        id: newId(),
        role: 'user',
        content: trimmed,
        createdAt: now,
      }
      const assistantId = newId()
      const assistantMsg: ChatMessage = {
        id: assistantId,
        role: 'assistant',
        content: '',
        provider,
        model,
        createdAt: now + 1,
      }

      let sessionId = activeId
      if (!sessionId) {
        sessionId = newId()
        const session: Session = {
          id: sessionId,
          title: titleFrom(trimmed),
          messages: [userMsg, assistantMsg],
          createdAt: now,
          updatedAt: now,
        }
        setSessions((prev) => [session, ...prev])
        setActiveId(sessionId)
      } else {
        patchSession(sessionId, (s) => ({
          ...s,
          updatedAt: now,
          title:
            s.messages.length === 0 ? titleFrom(trimmed) : s.title,
          messages: [...s.messages, userMsg, assistantMsg],
        }))
      }

      const history: ApiMessage[] = [
        { role: 'system', content: SYSTEM_PROMPT },
        ...trimHistory(
          [...(sessions.find((s) => s.id === sessionId)?.messages ?? []), userMsg]
            .filter((m) => m.content && !m.error)
            .map((m) => ({ role: m.role, content: m.content })),
        ),
      ]

      await runStream(sessionId, history, provider, model, assistantId)
    },
    [activeId, patchSession, runStream, sessions],
  )

  const regenerate = useCallback(async () => {
    if (streamingRef.current || !activeSession) return
    const msgs = [...activeSession.messages]
    // Drop trailing assistant message(s), keep the last user prompt.
    while (msgs.length && msgs[msgs.length - 1].role === 'assistant') msgs.pop()
    const lastUser = [...msgs].reverse().find((m) => m.role === 'user')
    if (!lastUser) return

    const assistantId = newId()
    const assistantMsg: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      provider: settingsRef.current.provider,
      model: settingsRef.current.model,
      createdAt: Date.now(),
    }

    patchSession(activeSession.id, (s) => ({
      ...s,
      updatedAt: Date.now(),
      messages: [...msgs, assistantMsg],
    }))

    const history: ApiMessage[] = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...trimHistory(
        msgs.filter((m) => m.content && !m.error).map((m) => ({
          role: m.role,
          content: m.content,
        })),
      ),
    ]

    await runStream(
      activeSession.id,
      history,
      settingsRef.current.provider,
      settingsRef.current.model,
      assistantId,
    )
  }, [activeSession, patchSession, runStream])

  const wipeData = useCallback(() => {
    stop()
    clearAllData()
    setSessions([])
    setActiveId(null)
    setSettings(loadSettings())
  }, [stop])

  const lastAssistantText = useMemo(() => {
    const msgs = activeSession?.messages ?? []
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i].role === 'assistant' && msgs[i].content.trim()) {
        return msgs[i].content
      }
    }
    return ''
  }, [activeSession])

  const value: AppContextValue = {
    settings,
    updateSettings,
    mode,
    setMode,
    sessions,
    activeId,
    activeSession,
    streaming,
    selectSession,
    startNewChat,
    deleteSession,
    send,
    regenerate,
    stop,
    wipeData,
    lastAssistantText,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components -- context hook lives with its provider by design
export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>')
  return ctx
}
