import type { ProviderId, Session, Settings } from '../types'
import { ACCENT_IDS, DEFAULT_ACCENT } from './accents'
import { DEFAULT_MODEL, DEFAULT_PROVIDER, PROVIDERS } from './models'

const SESSIONS_KEY = 'podai.sessions.v1'
const SETTINGS_KEY = 'podai.settings.v1'

export const defaultSettings = (): Settings => ({
  keys: {
    opencode: '',
    pollinations: '',
    openrouter: '',
    openai: '',
    anthropic: '',
    gemini: '',
    moonshot: '',
  },
  provider: DEFAULT_PROVIDER,
  model: DEFAULT_MODEL,
  proxyUrl: '',
  temperature: 0.7,
  theme: 'dark',
  accent: 'green',
})

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return { ...fallback, ...(JSON.parse(raw) as T) }
  } catch {
    return fallback
  }
}

export function loadSettings(): Settings {
  const base = defaultSettings()
  const stored = read<Partial<Settings>>(SETTINGS_KEY, {})
  const merged: Settings = {
    ...base,
    ...stored,
    keys: { ...base.keys, ...(stored.keys ?? {}) },
  }

  // Direct-only by default: drop the old built-in proxy URL if it was set
  // (direct API calls replace it; only deliberate custom proxies remain).
  if (/^https?:\/\/localhost:8787\/?$/.test(merged.proxyUrl.trim())) {
    merged.proxyUrl = ''
  }

  // Unknown accent scheme → default
  if (!ACCENT_IDS.includes(merged.accent)) merged.accent = DEFAULT_ACCENT

  // Migrate stale selections (e.g. models the provider removed or renamed):
  // keep provider+model consistent so the Model Selector and API always agree.
  const provider = PROVIDERS.find((p) => p.id === merged.provider)
  if (!provider) {
    merged.provider = DEFAULT_PROVIDER
    merged.model = DEFAULT_MODEL
  } else if (!provider.models.some((m) => m.id === merged.model)) {
    const owner = PROVIDERS.find((p) =>
      p.models.some((m) => m.id === merged.model),
    )
    if (owner) merged.provider = owner.id
    else merged.model = provider.models[0]?.id ?? DEFAULT_MODEL
  }
  return merged
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    /* storage full or unavailable — app still works for this session */
  }
}

export function loadSessions(): Session[] {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Session[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveSessions(sessions: Session[]): void {
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions))
  } catch {
    /* ignore quota errors */
  }
}

export function clearAllData(): void {
  try {
    localStorage.removeItem(SESSIONS_KEY)
    localStorage.removeItem(SETTINGS_KEY)
  } catch {
    /* ignore */
  }
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function titleFrom(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  return clean.length > 46 ? clean.slice(0, 46) + '…' : clean || 'New chat'
}

export function relativeTime(ts: number): string {
  const diff = Date.now() - ts
  const min = Math.floor(diff / 60000)
  if (min < 1) return 'just now'
  if (min < 60) return `${min}m ago`
  const hrs = Math.floor(min / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 7) return `${days}d ago`
  return new Date(ts).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}

export const PROVIDER_IDS: ProviderId[] = [
  'opencode',
  'pollinations',
  'openrouter',
  'gemini',
  'openai',
  'anthropic',
  'moonshot',
]
