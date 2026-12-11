import { useEffect, useRef, useState } from 'react'
import { useApp } from '../context/AppContext'
import { Button, Field, inputClass } from './ui'
import {
  AudioIcon,
  MicIcon,
  PauseIcon,
  PlayIcon,
  SpeakerIcon,
  StopIcon,
} from './icons'
import {
  createRecognition,
  onVoicesReady,
  pauseSpeech,
  recognitionSupported,
  resumeSpeech,
  speak,
  stopSpeech,
  ttsSupported,
} from '../lib/speech'

export function AudioView() {
  const { lastAssistantText, send } = useApp()
  const [text, setText] = useState(
    'Welcome to PodAI — this audio is generated right here in your browser. Nothing you say or type is recorded anywhere.',
  )
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [voiceURI, setVoiceURI] = useState('')
  const [rate, setRate] = useState(1)
  const [pitch, setPitch] = useState(1)
  const [speaking, setSpeaking] = useState(false)
  const [paused, setPaused] = useState(false)

  const [audioSrc, setAudioSrc] = useState('')
  const [audioName, setAudioName] = useState('')

  const [listening, setListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const recRef = useRef<ReturnType<typeof createRecognition>>(null)

  useEffect(() => {
    const stop = onVoicesReady((v) => {
      setVoices(v)
      setVoiceURI((prev) => prev || v[0]?.voiceURI || '')
    })
    return () => {
      stop()
      stopSpeech()
    }
  }, [])

  const play = () => {
    const ok = speak(text, {
      voiceURI,
      rate,
      pitch,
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

  const togglePause = () => {
    if (paused) {
      resumeSpeech()
      setPaused(false)
    } else {
      pauseSpeech()
      setPaused(true)
    }
  }

  const stopAll = () => {
    stopSpeech()
    setSpeaking(false)
    setPaused(false)
  }

  const toggleMic = () => {
    if (listening) {
      recRef.current?.stop()
      setListening(false)
      return
    }
    const rec = createRecognition(
      (value, final) => {
        setTranscript((prev) =>
          final ? value : prev ? prev.replace(/\s*\S*$/, ' ' + value) : value,
        )
        if (final) setListening(false)
      },
      () => setListening(false),
    )
    if (!rec) return
    recRef.current = rec
    setTranscript('')
    rec.start()
    setListening(true)
  }

  const onFile = (file: File | undefined) => {
    if (!file) return
    if (audioSrc.startsWith('blob:')) URL.revokeObjectURL(audioSrc)
    setAudioSrc(URL.createObjectURL(file))
    setAudioName(file.name)
  }

  const speakLastReply = () => {
    if (!lastAssistantText.trim()) return
    setText(lastAssistantText)
    speak(lastAssistantText, {
      voiceURI,
      rate,
      pitch,
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    })
    setSpeaking(true)
    setPaused(false)
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
        <div className="mb-5 flex items-start gap-3">
          <div className="rounded-xl bg-accent-soft p-2.5">
            <AudioIcon width={22} height={22} className="text-accent" />
          </div>
          <div>
            <h1 className="text-[20px] font-semibold tracking-tight text-ink">
              Audio
            </h1>
            <p className="text-[13px] text-muted">
              Text-to-speech, playback and voice input — rendered on-device by
              your browser.
            </p>
          </div>
        </div>

        {/* Text to speech */}
        <section className="mb-5 rounded-2xl border border-edge bg-panel p-4">
          <h2 className="mb-2 flex items-center gap-1.5 text-[13.5px] font-semibold text-ink">
            <SpeakerIcon width={16} height={16} className="text-accent" />
            Text to speech
          </h2>

          {!ttsSupported() && (
            <p className="mb-3 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-[12.5px] text-danger">
              Your browser does not support the Web Speech API.
            </p>
          )}

          <textarea
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type or paste text to hear it spoken…"
            className={`${inputClass} resize-none`}
          />

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="Voice">
              <select
                value={voiceURI}
                onChange={(e) => setVoiceURI(e.target.value)}
                className={inputClass}
                disabled={voices.length === 0}
              >
                {voices.length === 0 && <option>Loading voices…</option>}
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={`Rate ${rate.toFixed(1)}×`}>
                <input
                  type="range"
                  min={0.5}
                  max={2}
                  step={0.1}
                  value={rate}
                  onChange={(e) => setRate(Number(e.target.value))}
                  className="mt-2 w-full accent-[var(--c-accent)]"
                />
              </Field>
              <Field label={`Pitch ${pitch.toFixed(1)}`}>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.1}
                  value={pitch}
                  onChange={(e) => setPitch(Number(e.target.value))}
                  className="mt-2 w-full accent-[var(--c-accent)]"
                />
              </Field>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {!speaking ? (
              <Button onClick={play} disabled={!ttsSupported() || !text.trim()}>
                <PlayIcon width={14} height={14} />
                Play
              </Button>
            ) : (
              <>
                <Button variant="outline" onClick={togglePause}>
                  <PauseIcon width={14} height={14} />
                  {paused ? 'Resume' : 'Pause'}
                </Button>
                <Button variant="outline" onClick={stopAll}>
                  <StopIcon width={13} height={13} />
                  Stop
                </Button>
              </>
            )}
            <Button
              variant="ghost"
              onClick={speakLastReply}
              disabled={!lastAssistantText.trim()}
              title="Read the latest assistant reply in Chat"
            >
              🔊 Read last chat reply
            </Button>
            <span className="text-[11.5px] text-faint">
              processed locally — no cloud TTS
            </span>
          </div>
        </section>

        {/* Audio player */}
        <section className="mb-5 rounded-2xl border border-edge bg-panel p-4">
          <h2 className="mb-2 text-[13.5px] font-semibold text-ink">
            Audio player
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <label className="cursor-pointer rounded-lg border border-edge bg-raised px-3 py-2 text-[13px] text-ink transition hover:border-accent">
              Choose audio file
              <input
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => onFile(e.target.files?.[0])}
              />
            </label>
            <span className="truncate text-[12.5px] text-faint">
              {audioName || 'No file loaded — nothing is uploaded, it plays straight from disk'}
            </span>
          </div>
          {audioSrc && (
            <audio
              key={audioSrc}
              controls
              src={audioSrc}
              className="mt-3 w-full"
            />
          )}
        </section>

        {/* Voice input */}
        <section className="rounded-2xl border border-edge bg-panel p-4">
          <h2 className="mb-2 flex items-center gap-1.5 text-[13.5px] font-semibold text-ink">
            <MicIcon width={16} height={16} className="text-accent" />
            Voice input
          </h2>
          {!recognitionSupported() ? (
            <p className="text-[12.5px] text-faint">
              Speech recognition isn't available in this browser. Chrome and
              Edge support it.
            </p>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={toggleMic}
                  aria-label={listening ? 'Stop listening' : 'Start listening'}
                  className={`flex h-11 w-11 items-center justify-center rounded-full transition ${
                    listening
                      ? 'bg-danger/20 text-danger'
                      : 'bg-accent-soft text-accent hover:bg-accent hover:text-white'
                  }`}
                >
                  {listening ? (
                    <span className="streaming-dot h-3 w-3 rounded-full bg-danger" />
                  ) : (
                    <MicIcon width={20} height={20} />
                  )}
                </button>
                <span className="text-[12.5px] text-muted">
                  {listening
                    ? 'Listening… speak now'
                    : 'Tap to dictate into the box below'}
                </span>
              </div>
              <textarea
                rows={3}
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Your words appear here…"
                className={`${inputClass} mt-3 resize-none`}
              />
              <div className="mt-3 flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => void send(transcript)}
                  disabled={!transcript.trim()}
                >
                  Send to Chat
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setTranscript('')}
                  disabled={!transcript}
                >
                  Clear
                </Button>
              </div>
              <p className="mt-2 text-[11.5px] leading-relaxed text-faint">
                Note: voice recognition uses your browser's built-in speech
                service (e.g. Google on Chrome). PodAI never sees the audio.
              </p>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
