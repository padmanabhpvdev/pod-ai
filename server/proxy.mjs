#!/usr/bin/env node
/**
 * PodAI local CORS proxy (optional).
 *
 * Some AI providers block direct browser → API calls. Run:
 *
 *     npm run proxy
 *
 * then set the proxy URL (http://localhost:8787) in PodAI's Settings.
 *
 * Privacy: this proxy is a dumb pipe running on YOUR machine. It forwards
 * requests to the official provider hosts below, streams the response back,
 * and keeps no logs, no state and no data. Requests from anywhere other than
 * this machine are refused.
 */
import http from 'node:http'

const PORT = Number(process.env.PORT || 8787)

const ALLOWED_HOSTS = new Set([
  'api.openai.com',
  'api.anthropic.com',
  'generativelanguage.googleapis.com',
  'api.moonshot.cn',
  'api.moonshot.ai',
  'opencode.ai',
  'text.pollinations.ai',
  'gen.pollinations.ai',
])

/**
 * Headers never forwarded upstream:
 * - hop-by-hop protocol headers
 * - x-podai-target (the proxy's own routing header)
 * - browser fingerprint headers (Origin/Referer/Sec-Fetch-*) — some free
 *   gateways challenge browser-identifying requests with CAPTCHAs; the
 *   upstream rate limits still apply and are always respected.
 */
const HOP_BY_HOP = new Set([
  'host',
  'connection',
  'keep-alive',
  'transfer-encoding',
  'upgrade',
  'proxy-authorization',
  'te',
  'trailer',
  'content-length',
  'x-podai-target',
  'origin',
  'referer',
  'sec-fetch-mode',
  'sec-fetch-site',
  'sec-fetch-dest',
  'sec-fetch-user',
  'upgrade-insecure-requests',
])

function corsHeaders(req) {
  return {
    'access-control-allow-origin': req.headers.origin ?? '*',
    'access-control-allow-methods': 'GET,POST,OPTIONS',
    'access-control-allow-headers': '*',
    'access-control-expose-headers': '*',
    vary: 'origin',
  }
}

const server = http.createServer(async (req, res) => {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, corsHeaders(req))
    res.end()
    return
  }

  // Only accept requests from this machine.
  const remote = req.socket.remoteAddress ?? ''
  if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(remote)) {
    res.writeHead(403, { 'content-type': 'text/plain' })
    res.end('PodAI proxy only accepts local requests')
    return
  }

  const target = req.headers['x-podai-target']
  let url
  try {
    url = new URL(String(target))
  } catch {
    res.writeHead(400, { 'content-type': 'text/plain' })
    res.end('Missing or invalid x-podai-target header')
    return
  }

  if (url.protocol !== 'https:' || !ALLOWED_HOSTS.has(url.hostname)) {
    res.writeHead(403, { 'content-type': 'text/plain' })
    res.end(`Host not allowed: ${url.hostname}`)
    return
  }

  const headers = {}
  for (const [key, value] of Object.entries(req.headers)) {
    if (!HOP_BY_HOP.has(key.toLowerCase()) && value !== undefined) {
      headers[key] = Array.isArray(value) ? value.join(', ') : value
    }
  }

  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const body = Buffer.concat(chunks)

  try {
    const upstream = await fetch(url, {
      method: req.method === 'GET' ? 'GET' : 'POST',
      headers,
      body: req.method === 'GET' || body.length === 0 ? undefined : body,
    })

    res.writeHead(upstream.status, {
      ...corsHeaders(req),
      'content-type':
        upstream.headers.get('content-type') ?? 'text/plain; charset=utf-8',
      'cache-control': 'no-cache, no-transform',
    })

    if (!upstream.body) {
      res.end()
      return
    }
    const reader = upstream.body.getReader()
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      res.write(Buffer.from(value))
    }
    res.end()
  } catch (err) {
    if (!res.headersSent) {
      res.writeHead(502, { 'content-type': 'text/plain' })
    }
    res.end(`Upstream request failed: ${err?.message ?? err}`)
  }
})

server.listen(PORT, '127.0.0.1', () => {
  console.log(`PodAI proxy listening on http://localhost:${PORT}`)
  console.log('Set this URL in PodAI → Settings → Local CORS proxy')
})
