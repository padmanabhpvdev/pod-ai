import type { ProviderDef, ProviderId } from '../types'

/**
 * Free-tier friendly model catalogue. Providers and models can be swapped
 * freely in code — the Model Selector in the header reads from this list.
 */
export const PROVIDERS: ProviderDef[] = [
  {
    id: 'opencode',
    label: 'Free Models',
    company: 'OpenCode',
    color: '#16a34a',
    keyUrl: 'https://opencode.ai',
    keyHint: 'No account needed — free tier built in',
    requiresKey: false,
    badge: 'NO KEY',
    models: [
      { id: 'deepseek-v4.1-flash-free', label: 'DeepSeek V4.1 Flash' },
      { id: 'mimo-v2.6-flash-free', label: 'MiMo V2.6 Flash' },
      { id: 'big-pickle', label: 'Big Pickle' },
      { id: 'hy4-flash-free', label: 'Hy4 Flash (Tencent)' },
      { id: 'muse-ember-1.1-free', label: 'Muse Ember 1.1 (Meta)' },
      { id: 'flint-v1.1-free', label: 'Flint 1.1 (coding)' },
      { id: 'subq-savant-1.4-free', label: 'SubQ Savant · 4M ctx' },
      { id: 'nemotron-3.5-lightning-free', label: 'Nemotron 3.5 Lightning' },
      { id: 'nemotron-3.5-super-vl-free', label: 'Nemotron 3.5 Super VL' },
      { id: 'seaglass-alpha-free', label: 'Seaglass Alpha (stealth)' },
      { id: 'iceman-free', label: 'Iceman (stealth)' },
    ],
  },
  {
    id: 'pollinations',
    label: 'Pollinations',
    company: 'Pollinations.ai',
    color: '#10b981',
    keyUrl: 'https://pollinations.ai',
    keyHint: 'No account needed — anonymous free tier',
    requiresKey: false,
    badge: 'NO KEY',
    models: [
      { id: 'openai-fast', label: 'GPT-6 Luna' },
    ],
  },
  {
    id: 'openrouter',
    label: 'Free Models',
    company: 'OpenRouter',
    color: '#4ade80',
    keyUrl: 'https://openrouter.ai/keys',
    keyHint: 'openrouter.ai/keys → free key, no credit card',
    badge: 'FREE MODELS',
    models: [
      { id: 'openrouter/free', label: 'Auto Router · any free model' },
      { id: 'meta/muse-ember-1.1:free', label: 'Muse Ember 1.1 (Meta) · 1M' },
      { id: 'nvidia/nemotron-3-ultra-550b-a55b:free', label: 'Nemotron 3 Ultra · 1M' },
      { id: 'nvidia/nemotron-3.5-super-vl:free', label: 'Nemotron 3.5 Super VL · 1M' },
      { id: 'nvidia/nemotron-3.5-lightning:free', label: 'Nemotron 3.5 Lightning · 1M' },
      { id: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free', label: 'Nemotron 3 Nano Omni' },
      { id: 'google/gemma-4-31b-it:free', label: 'Gemma 4 31B (Google)' },
      { id: 'google/gemma-4-26b-a4b-it:free', label: 'Gemma 4 26B (Google)' },
      { id: 'recursive/flint-v1.1:free', label: 'Flint 1.1 (coding)' },
      { id: '~recursive/flint-latest:free', label: 'Flint Latest (coding)' },
      { id: 'liquid/lfm-3-1.7b:free', label: 'LFM3 1.7B (ultra-light)' },
    ],
  },
  {
    id: 'gemini',
    label: 'Gemini',
    company: 'Google AI Studio',
    color: '#4285f4',
    keyUrl: 'https://aistudio.google.com/apikey',
    keyHint: 'aistudio.google.com → Get API key',
    models: [
      { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
      { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
      { id: 'gemini-2.0-flash-lite', label: 'Gemini 2.0 Flash-Lite' },
    ],
  },
  {
    id: 'openai',
    label: 'ChatGPT',
    company: 'OpenAI',
    color: '#10a37f',
    keyUrl: 'https://platform.openai.com/api-keys',
    keyHint: 'platform.openai.com → API keys',
    models: [
      { id: 'gpt-4o-mini', label: 'GPT-4o mini' },
      { id: 'gpt-4.1-mini', label: 'GPT-4.1 mini' },
      { id: 'gpt-4o', label: 'GPT-4o' },
    ],
  },
  {
    id: 'anthropic',
    label: 'Claude',
    company: 'Anthropic',
    color: '#d97757',
    keyUrl: 'https://console.anthropic.com/settings/keys',
    keyHint: 'console.anthropic.com → API keys',
    models: [
      { id: 'claude-3-5-haiku-latest', label: 'Claude 3.5 Haiku' },
      { id: 'claude-3-5-sonnet-latest', label: 'Claude 3.5 Sonnet' },
      { id: 'claude-sonnet-4-5', label: 'Claude Sonnet 4.5' },
    ],
  },
  {
    id: 'moonshot',
    label: 'Kimi',
    company: 'Moonshot AI',
    color: '#12b5a5',
    keyUrl: 'https://platform.kimi.ai/console/api-keys',
    keyHint: 'platform.kimi.ai → API keys (China platform: platform.moonshot.cn)',
    models: [
      { id: 'kimi-k3.1-pro', label: 'Kimi K3.1 Pro · 1M' },
      { id: 'kimi-k3.1-pro-highspeed', label: 'Kimi K3.1 Pro Highspeed' },
      { id: 'kimi-k3', label: 'Kimi K3 · 1M (open)' },
    ],
  },
]

export const DEFAULT_PROVIDER: ProviderId = 'pollinations'
export const DEFAULT_MODEL = 'openai-fast'

export function getProvider(id: ProviderId): ProviderDef {
  return PROVIDERS.find((p) => p.id === id) ?? PROVIDERS[0]
}

export function providerOfModel(modelId: string): ProviderDef | undefined {
  return PROVIDERS.find((p) => p.models.some((m) => m.id === modelId))
}
