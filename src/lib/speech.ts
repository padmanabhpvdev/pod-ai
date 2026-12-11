/**
 * On-device speech helpers built on the Web Speech API.
 * Text-to-speech and voice input run through the browser's own speech
 * engine — no PodAI server, no extra API key.
 */

export function ttsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function getVoices(): SpeechSynthesisVoice[] {
  if (!ttsSupported()) return []
  return window.speechSynthesis.getVoices()
}

/** Voices load asynchronously in most browsers. */
export function onVoicesReady(cb: (voices: SpeechSynthesisVoice[]) => void): () => void {
  if (!ttsSupported()) return () => {}
  const handler = () => cb(getVoices())
  handler()
  window.speechSynthesis.addEventListener('voiceschanged', handler)
  return () => window.speechSynthesis.removeEventListener('voiceschanged', handler)
}

export function speak(
  text: string,
  opts: {
    voiceURI?: string
    rate?: number
    pitch?: number
    onEnd?: () => void
    onError?: () => void
  } = {},
): boolean {
  if (!ttsSupported() || !text.trim()) return false
  window.speechSynthesis.cancel()

  // Auto-detect language and pick a matching voice if no explicit voiceURI given
  let voiceURI: string | undefined
  if (!opts.voiceURI) {
    const detected = detectLanguage(text)
    if (detected) {
      const voices = getVoices()
      const matched = voices.find((v) => v.lang === detected)
      if (matched) voiceURI = matched.voiceURI
    }
    // Fall back to first available voice if no match detected
    if (!voiceURI) {
      const voices = getVoices()
      if (voices.length) voiceURI = voices[0].voiceURI
    }
  }

  const utter = new SpeechSynthesisUtterance(text)
  const voice = voiceURI ? getVoices().find((v) => v.voiceURI === voiceURI) : undefined
  if (voice) utter.voice = voice
  utter.rate = opts.rate ?? 1
  utter.pitch = opts.pitch ?? 1
  utter.onend = () => opts.onEnd?.()
  utter.onerror = () => opts.onError?.()
  window.speechSynthesis.speak(utter)
  return true
}

export function pauseSpeech(): void {
  if (ttsSupported()) window.speechSynthesis.pause()
}

export function resumeSpeech(): void {
  if (ttsSupported()) window.speechSynthesis.resume()
}

export function stopSpeech(): void {
  if (ttsSupported()) window.speechSynthesis.cancel()
}

export function isSpeaking(): boolean {
  return ttsSupported() && window.speechSynthesis.speaking
}


export function detectLanguage(text: string): string {
  if (!text?.trim()) return ''
  const upper = text.trim().toLowerCase()
  // 1) Check for explicit language markers / code switches
  // English-like
  if (/\b(the|a|an|is|are|was|were|be\b|been\b|being\b)/i.test(upper)) return 'en-US'
  // Spanish markers
  if (/\b(el|la|los|las|un|una|y|o|pero|que|para|por|con|sin|sobre|durante|antes|después)/i.test(upper)) return 'es-ES'
  // French markers
  if (/\b(le|la|les|un|une|et|ou|mais|que|pour|par|dans|sur|avec|sans|pendant|avant|après)/i.test(upper)) return 'fr-FR'
  // German markers
  if (/\b(der|die|das|ein|eine|und|oder|aber|das|daß|daß| ð)/i.test(upper)) return 'de-DE'
  // Chinese characters
  if (/[\u4e00-\u9fa5]/.test(upper) && /[\ua000-\ud7ff\u0800-\u4e00]/.test(upper)) return 'zh-CN'
  // Japanese kana/kanji
  if (/[\u3040-\u309f\u30a0-\u30ff]/.test(upper)) return 'ja-JP'
  // Korean hangul
  if (/[\uac00-\ud7af]/.test(upper)) return 'ko-KR'
  // Arabic
  if (/[\u0600-\u065f]/.test(upper)) return 'ar-SA'
  // Russian
  if (/[\u0400-\u04ff]/.test(upper)) return 'ru-RU'
  // Portuguese (Brazil vs Portugal heuristic)
  if (/\b(obrigado|obrigada)\b/i.test(upper)) return 'pt-BR'
  if (/\b(obrigado|obrigada)\b/i.test(upper) && /[^.!?]+\br\b/.test(upper)) return 'pt-PT'
  // Italian
  if (/\b(è|é|à|io|tu|lui|lei|noi|voi|loro|che|con|per|da)/i.test(upper)) return 'it-IT'
  // Hindi (Devanagari)
  if (/[\u0900-\u097f]/.test(upper)) return 'hi-IN'
  // Thai
  if (/[\u0e00-\u0e7f]/.test(upper)) return 'th-TH'
  // 2) Very rough fallback
  return 'en-US'
}

/* ---------- Voice input (SpeechRecognition) ---------- */

type RecognitionCtor = new () => SpeechRecognition

interface SpeechRecognition {
  lang: string
  interimResults: boolean
  continuous: boolean
  start(): void
  stop(): void
  abort(): void
  onresult: ((event: SpeechRecognitionEvent) => void) | null
  onerror: ((event: { error?: string }) => void) | null
  onend: (() => void) | null
}

interface SpeechRecognitionEvent {
  resultIndex: number
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>
}

export function recognitionSupported(): boolean {
  const w = window as unknown as Record<string, unknown>
  return Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition)
}

export function createRecognition(onText: (text: string, final: boolean) => void, onEnd?: () => void): SpeechRecognition | null {
  if (!recognitionSupported()) return null
  const w = window as unknown as Record<string, unknown>
  const Ctor = (w.SpeechRecognition ?? w.webkitSpeechRecognition) as RecognitionCtor
  const rec = new Ctor()
  rec.lang = navigator.language || 'en-US'
  rec.interimResults = true
  rec.continuous = false
  rec.onresult = (event) => {
    let text = ''
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const r = event.results[i]
      text += r[0].transcript
      if (r.isFinal) onText(text, true)
    }
    if (text) onText(text, false)
  }
  rec.onend = () => onEnd?.()
  rec.onerror = () => onEnd?.()
  return rec
}
