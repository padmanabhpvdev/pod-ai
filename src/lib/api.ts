import type { ApiMessage, ProviderId, Settings } from '../types'
import { getProvider } from './models'

export interface StreamHandlers {
  onToken: (token: string) => void
  onError: (error: string) => void
}

interface StreamArgs {
  provider: ProviderId
  model: string
  messages: ApiMessage[]
  settings: Settings
  signal: AbortSignal
  handlers: StreamHandlers
}

interface RequestSpec {
  url: string
  headers: Record<string, string>
  body: string
}

const MAX_HISTORY_MESSAGES = 24
const MAX_MESSAGE_CHARS = 8000

/** Trim history so free-tier context windows stay happy. */
export function trimHistory(messages: ApiMessage[]): ApiMessage[] {
  const kept = messages.slice(-MAX_HISTORY_MESSAGES)
  return kept.map((m) => ({
    ...m,
    content:
      m.content.length > MAX_MESSAGE_CHARS
        ? m.content.slice(0, MAX_MESSAGE_CHARS) + '\n…[truncated]'
        : m.content,
  }))
}

// Kimi keys are region-specific: platform.kimi.ai (international) issues
// keys for api.moonshot.ai, platform.moonshot.cn (China) for api.moonshot.cn.
// We try international first and automatically retry China on a 401.
const MOONSHOT_HOSTS = [
  'https://api.moonshot.ai/v1',
  'https://api.moonshot.cn/v1',
]

function moonshotSpec(
  host: string,
  model: string,
  messages: ApiMessage[],
  settings: Settings,
): RequestSpec {
  return {
    url: `${host}/chat/completions`,
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${settings.keys.moonshot ?? ''}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: settings.temperature,
      stream: true,
    }),
  }
}

function buildRequest(
  provider: ProviderId,
  model: string,
  messages: ApiMessage[],
  settings: Settings,
): RequestSpec {
  const key = settings.keys[provider] ?? ''
  const temperature = settings.temperature

  if (provider === 'opencode') {
    // OpenCode free-tier gateway — keyless ("public" access), OpenAI-compatible.
    return {
      url: 'https://opencode.ai/inference/openai/v1/chat/completions',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${key || 'public'}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        stream: true,
      }),
    }
  }

  if (provider === 'pollinations') {
    // Pollinations classic text API — anonymous, no key, browser-direct.
    // POST / with messages reflects any Origin and streams OpenAI-style SSE.
    // They bot-check `localhost:` origins only (their Turnstile check in
    // shared/turnstile.js), so deployed sites work with no proxy; for local
    // dev, streamChat falls back to the local proxy automatically.
    return {
      url: 'https://text.pollinations.ai/',
      headers: {
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        stream: true,
      }),
    }
  }

  if (provider === 'openrouter') {
    // OpenRouter — OpenAI-compatible. The `:free` models cost $0 but still
    // require a free account key (there is no anonymous API tier).
    return {
      url: 'https://openrouter.ai/api/v1/chat/completions',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${key}`,
        'x-title': 'PodAI',
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        stream: true,
      }),
    }
  }

  if (provider === 'openai') {
    return {
      url: 'https://api.openai.com/v1/chat/completions',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        stream: true,
      }),
    }
  }

  if (provider === 'moonshot') {
    return moonshotSpec(MOONSHOT_HOSTS[0], model, messages, settings)
  }

  if (provider === 'anthropic') {
    const system = messages
      .filter((m) => m.role === 'system')
      .map((m) => m.content)
      .join('\n\n')
    return {
      url: 'https://api.anthropic.com/v1/messages',
      headers: {
        'content-type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
        // Required for direct browser calls (keys stay on-device).
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model,
        max_tokens: 4096,
        temperature,
        stream: true,
        ...(system ? { system } : {}),
        messages: messages.filter((m) => m.role !== 'system'),
      }),
    }
  }

  // Gemini
  const system = messages
    .filter((m) => m.role === 'system')
    .map((m) => m.content)
    .join('\n\n')
  return {
    url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`,
    headers: {
      'content-type': 'application/json',
      'x-goog-api-key': key,
    },
    body: JSON.stringify({
      ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
      contents: messages
        .filter((m) => m.role !== 'system')
        .map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        })),
      generationConfig: { temperature },
    }),
  }
}

function describeError(
  status: number,
  retryAfter: string | null,
  body: string,
): string {
  let detail = body
  let code = ''
  try {
    const json = JSON.parse(body) as {
      error?: { message?: string; type?: string } | string
      message?: string
      type?: string
    }
    const err = json.error
    detail =
      (typeof err === 'string' ? err : err?.message) ?? json.message ?? body
    const errType =
      typeof err === 'object' && err !== null ? err.type ?? '' : ''
    code = errType || (typeof json.type === 'string' ? json.type : '')
  } catch {
    /* plain-text error body */
  }

  if (/FreeUsageLimitError/i.test(code) || /free usage limit/i.test(detail)) {
    return `OpenCode's free quota for this network is used up — it resets after a few hours. Meanwhile, switch to Pollinations (GPT-6 Luna) in the Model Selector — free, no key needed — or add your own free key in Settings. (${detail})`
  }
  if (/turnstile/i.test(detail)) {
    return `Pollinations blocked the request as automation. Open the app at http://127.0.0.1:5173 instead of localhost (the "localhost" origin is bot-checked; 127.0.0.1 is never challenged), then retry. (${detail})`
  }
  if (status === 401 || status === 403) {
    return `Authentication failed (${status}). Check your API key in Settings. ${detail}`.trim()
  }
  if (status === 402) {
    const mins = retryAfter ? Math.ceil(Number(retryAfter) / 60) : null
    return `Free tier limit hit (402)${mins ? ` — next free slot in ~${mins} min` : ''}. ${detail}`.trim()
  }
  if (status === 429) {
    const mins = retryAfter ? Math.ceil(Number(retryAfter) / 60) : null
    return `Rate limited (429) by the provider${mins ? ` — retry in ~${mins} min` : ' — free tiers throttle quickly'}. ${detail}`.trim()
  }
  return `Request failed (${status}). ${detail}`.trim()
}

/** Read an SSE body and invoke onEvent for each `data:` payload. */
async function readSse(res: Response, onEvent: (data: string) => void) {
  if (!res.body) throw new Error('Empty response stream')
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  const dispatch = (chunk: string) => {
    const events = chunk.split(/\r?\n\r?\n/)
    for (const event of events) {
      const data = event
        .split(/\r?\n/)
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).trimStart())
        .join('\n')
      if (data) onEvent(data)
    }
  }

  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const parts = buffer.split(/\r?\n\r?\n/)
    buffer = parts.pop() ?? ''
    dispatch(parts.join('\n\n'))
  }
  if (buffer.trim()) dispatch(buffer)
}

function isAbort(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError'
}

/**
 * Error shown when a direct call could not complete. Pollinations bot-checks
 * only the literal "localhost" origin — deployed sites and 127.0.0.1 are
 * never challenged — so that case gets a specific local-dev hint instead of
 * a generic network message.
 */
function finalRouteError(provider: ProviderId, label: string): string {
  if (provider === 'pollinations' && typeof window !== 'undefined') {
    const { origin } = window.location
    if (/^https?:\/\/localhost(:\d+)?$/.test(origin)) {
      return `Pollinations bot-checks the "localhost" origin — your deployed site is never affected. Open the app at ${origin.replace('localhost', '127.0.0.1')} instead (the dev server prints this URL), then press retry. No proxy needed.`
    }
    if (/^https?:\/\/127\.0\.0\.1(:\d+)?$/.test(origin)) {
      return `Pollinations is blocking or rate-limiting this browser right now — wait a minute and retry, or pick another free model in the Model Selector.`
    }
  }
  return `Couldn't reach ${label} — check your internet connection and press retry. If it keeps happening, pick another free model in the Model Selector.`
}

/**
 * Stream a chat completion from the selected provider straight from the
 * browser — direct API calls only, no app server and no local proxy needed.
 * (An explicitly configured proxy URL in Settings is still honoured for
 * advanced setups, but nothing ever falls back to a proxy automatically.)
 *
 * Keyless providers are chained automatically: if a free model can't answer
 * because it hit a rate limit or a transient error, the request is retried
 * on other keyless models instead of erroring out. Only when every keyless
 * model has failed is an honest summary shown.
 */
export async function streamChat(args: StreamArgs): Promise<void> {
  const providerDef = getProvider(args.provider)

  // Keyed providers: no cascade (a missing key can't invent itself).
  if (providerDef.requiresKey !== false) {
    return streamChatOnce(args)
  }

  if (args.signal.aborted) return

  const routes = keylessRoutes(args.provider, args.model)
  const failures: { provider: ProviderId; error: string }[] = []

  for (const route of routes) {
    if (args.signal.aborted) return

    let gotToken = false
    let errMsg = ''

    await streamChatOnce({
      ...args,
      provider: route.provider,
      model: route.model,
      handlers: {
        onToken: (t) => {
          gotToken = true
          args.handlers.onToken(t)
        },
        onError: (e) => {
          errMsg = e
        },
      },
    })

    if (args.signal.aborted) return
    if (!errMsg && gotToken) return // a keyless model answered

    if (gotToken) {
      // Partial output was already streamed; can't cleanly retry — report.
      args.handlers.onError(errMsg || 'Reply cut short.')
      return
    }

    failures.push({
      provider: route.provider,
      error: errMsg || 'No content returned.',
    })
  }

  const lines = failures
    .map((f) => `• ${getProvider(f.provider).label}: ${f.error}`)
    .join('\n')
  args.handlers.onError(
    `No keyless model can answer right now — every free option hit a limit or error:\n${lines}\n\nPractical next steps: retry in a few minutes, or add any provider's key in Settings (most have a free tier) to use a keyed model.`,
  )
}

/* ---------- keyless fallback chain ---------- */

type KeylessRoute = { provider: ProviderId; model: string }

/** Keyless models to try, best first. Each needs no key or account. */
const KEYLESS_POOL: KeylessRoute[] = [
  { provider: 'pollinations', model: 'openai-fast' },
  { provider: 'opencode', model: 'deepseek-v4.1-flash-free' },
  { provider: 'opencode', model: 'mimo-v2.6-flash-free' },
  { provider: 'opencode', model: 'big-pickle' },
]

function keylessRoutes(provider: ProviderId, model: string): KeylessRoute[] {
  const routes: KeylessRoute[] = [{ provider, model }]
  const seen = new Set([`${provider}:${model}`])
  const push = (p: ProviderId, m: string) => {
    const k = `${p}:${m}`
    if (!seen.has(k)) {
      seen.add(k)
      routes.push({ provider: p, model: m })
    }
  }
  for (const r of KEYLESS_POOL) push(r.provider, r.model)
  return routes
}

/** Single-provider attempt — the original direct streaming logic. */
async function streamChatOnce(args: StreamArgs): Promise<void> {
  const { provider, model, messages, settings, signal, handlers } = args
  const providerDef = getProvider(provider)
  const key = (settings.keys[provider] ?? '').trim()

  if (providerDef.requiresKey !== false && !key) {
    handlers.onError(
      `No API key configured for ${providerDef.label}. Open Settings (⚙) and paste your ${providerDef.company} key — it never leaves this browser. (${providerDef.keyHint})`,
    )
    return
  }

  const trimmed = trimHistory(messages)
  let spec = buildRequest(provider, model, trimmed, settings)
  // Kimi keys are region-bound: on a 401 we retry the other Moonshot region.
  const altSpec =
    provider === 'moonshot'
      ? moonshotSpec(MOONSHOT_HOSTS[1], model, trimmed, settings)
      : null
  const configuredProxy = settings.proxyUrl.trim().replace(/\/+$/, '')

  /**
   * Returns 'switch' on a 401 so the alternate Kimi region can be retried,
   * and 'retry' when the call never produced a response (network/CORS
   * failure or a bot check) — the caller then reports the final error.
   */
  const attempt = async (
    proxy: string,
    canSwitch: boolean,
  ): Promise<'retry' | 'switch' | 'done'> => {
    const url = proxy || spec.url
    const headers: Record<string, string> = { ...spec.headers }
    if (proxy) headers['x-podai-target'] = spec.url

    let res: Response
    try {
      res = await fetch(url, {
        method: 'POST',
        headers,
        body: spec.body,
        signal,
      })
    } catch (err) {
      if (isAbort(err)) return 'done' // user pressed Stop — not an error
      const message = err instanceof Error ? err.message : String(err)
      if (/failed to fetch|networkerror|load failed|fetch failed/i.test(message)) {
        return 'retry'
      }
      handlers.onError(message)
      return 'done'
    }

    if (!res.ok) {
      const body = await res.text()
      // Bot check (Pollinations challenges the literal "localhost" origin).
      // No proxy fallback — surface the final, origin-aware guidance.
      if (/turnstile/i.test(body)) return 'retry'
      // Wrong Kimi region — retry the other one before giving up.
      if (res.status === 401 && canSwitch) return 'switch'
      let message = describeError(
        res.status,
        res.headers.get('retry-after'),
        body,
      )
      if (provider === 'moonshot' && res.status === 401) {
        message +=
          ' Tried both Kimi regions (api.moonshot.ai and api.moonshot.cn) — the key may be expired or restricted.'
      }
      handlers.onError(message)
      return 'done'
    }

    const contentType = res.headers.get('content-type') ?? ''

    // Some gateways answer 200 with a plain JSON body instead of SSE.
    if (contentType.includes('application/json')) {
      const text = await res.text()
      try {
        const json = JSON.parse(text) as {
          error?: { message?: string } | string
          message?: string
          choices?: { message?: { content?: string } }[]
          candidates?: {
            content?: { parts?: { text?: string }[] }
          }[]
        }
        const err = json.error
        const message =
          (typeof err === 'string' ? err : err?.message) ??
          json.message ??
          ''
        const content =
          json.choices?.[0]?.message?.content ??
          json.candidates?.[0]?.content?.parts
            ?.map((p: { text?: string }) => p.text ?? '')
            .join('')
        if (content) {
          handlers.onToken(content)
          return 'done'
        }
        handlers.onError(
          message ||
            'The provider returned an unexpected response. Try another model.',
        )
      } catch {
        handlers.onError('The provider returned an unreadable response.')
      }
      return 'done'
    }

    let sawAny = false
    await readSse(res, (data) => {
      if (data === '[DONE]') return
      let parsed: unknown
      try {
        parsed = JSON.parse(data)
      } catch {
        return
      }
      const obj = parsed as Record<string, unknown>

      // Provider-level error event ({"error":{...}} or {"type":"error",...})
      const err = obj.error as { message?: string } | string | undefined
      if (err || obj.type === 'error') {
        const message =
          typeof err === 'string'
            ? err
            : err?.message ?? 'Provider returned an error.'
        handlers.onError(message)
        return
      }

      let token = ''
      if (provider === 'anthropic') {
        if (obj.type === 'content_block_delta') {
          const delta = obj.delta as { type?: string; text?: string }
          if (delta?.type === 'text_delta') token = delta.text ?? ''
        }
      } else if (provider === 'gemini') {
        const candidates = obj.candidates as
          | { content?: { parts?: { text?: string }[] } }[]
          | undefined
        token =
          candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ??
          ''
      } else {
        // OpenAI-compatible: openai, moonshot, opencode, pollinations
        const choices = obj.choices as
          | { delta?: { content?: string } }[]
          | undefined
        token = choices?.[0]?.delta?.content ?? ''
      }

      if (token) {
        sawAny = true
        handlers.onToken(token)
      }
    })

    if (!sawAny) {
      handlers.onError(
        'The provider returned no content. The model may be unavailable, the key invalid, or the free tier exhausted — try another model.',
      )
    }
    return 'done'
  }

  // Direct by default. An explicitly configured proxy URL (advanced) is the
  // only override — PodAI never probes or falls back to a local proxy.
  let result: 'retry' | 'switch' | 'done'
  try {
    result = await attempt(configuredProxy, altSpec !== null)
    if (result === 'switch' && altSpec) {
      // Wrong Kimi region — retry the other one immediately.
      spec = altSpec
      result = await attempt(configuredProxy, false)
    }
  } catch (err) {
    // Abort (user pressed Stop) or an unexpected transport failure.
    if (isAbort(err)) return
    handlers.onError(err instanceof Error ? err.message : String(err))
    return
  }
  if (result === 'done') return

  if (configuredProxy) {
    handlers.onError(
      `Cannot reach your proxy at ${configuredProxy} — check Settings, or clear it to call the provider directly.`,
    )
  } else {
    handlers.onError(finalRouteError(provider, providerDef.label))
  }
}

/**
 * One-shot text generation (accumulates a stream internally) — used by the
 * Documents and Quiz generators.
 */
export async function generateText(args: {
  provider: ProviderId
  model: string
  messages: ApiMessage[]
  settings: Settings
  signal?: AbortSignal
  onToken?: (token: string) => void
}): Promise<{ text: string; error?: string }> {
  const controller = new AbortController()
  const abort = args.signal ?? controller.signal
  let text = ''
  let error: string | undefined

  await streamChat({
    provider: args.provider,
    model: args.model,
    messages: args.messages,
    settings: args.settings,
    signal: abort,
    handlers: {
      onToken: (t) => {
        text += t
        args.onToken?.(t)
      },
      onError: (e) => {
        error = e
      },
    },
  })

  return { text, error }
}

/** Pull the first parsable JSON value out of a model response. */
export function extractJson<T>(raw: string): T | null {
  if (!raw) return null
  let text = raw.trim()
  text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  const start = text.search(/[[{]/)
  if (start === -1) return null
  const open = text[start]
  const close = open === '[' ? ']' : '}'
  const end = text.lastIndexOf(close)
  if (end <= start) return null
  try {
    return JSON.parse(text.slice(start, end + 1)) as T
  } catch {
    return null
  }
}
