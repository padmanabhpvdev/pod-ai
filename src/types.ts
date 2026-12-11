export type ProviderId =
  | 'opencode'
  | 'pollinations'
  | 'openrouter'
  | 'openai'
  | 'anthropic'
  | 'gemini'
  | 'moonshot'

export type Mode = 'chat' | 'editor' | 'documents' | 'quiz'

export type AccentId = 'green' | 'purple' | 'blue' | 'amber' | 'rose' | 'teal'

export interface ModelDef {
  id: string
  label: string
}

export interface ProviderDef {
  id: ProviderId
  label: string
  company: string
  color: string
  keyUrl: string
  keyHint: string
  /** Keyless providers work without any account or API key. */
  requiresKey?: boolean
  /** Shown in the model selector for keyless providers. */
  badge?: string
  models: ModelDef[]
}

export interface ApiMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  provider?: ProviderId
  model?: string
  createdAt: number
  error?: boolean
}

export interface Session {
  id: string
  title: string
  messages: ChatMessage[]
  createdAt: number
  updatedAt: number
}

export interface Settings {
  /** API keys — stored ONLY in this browser's localStorage, never sent anywhere but the provider. */
  keys: Record<ProviderId, string>
  provider: ProviderId
  model: string
  /** Optional advanced custom proxy URL. Not needed — PodAI calls providers directly. */
  proxyUrl: string
  temperature: number
  theme: 'dark' | 'light'
  /** User-selectable accent color scheme. */
  accent: AccentId
}

export interface QuizQuestion {
  question: string
  options: string[]
  /** index into options */
  answer: number
  explanation?: string
}

export interface SlideDeck {
  title: string
  subtitle?: string
  slides: { title: string; bullets: string[]; notes?: string }[]
}

export type Row = Record<string, string | number | boolean | null>
